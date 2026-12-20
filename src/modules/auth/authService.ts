import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { SupportedLocale } from '../../shared/types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  AVAILABLE_AVATARS,
  EMAIL_MAX_LENGTH,
  USERNAME_MAX,
  USERNAME_MIN,
  USERNAME_REGEX,
  type AuthErrorKey,
  type AvatarId,
  type PlayerProfile,
  type RegisterPayload,
} from './types';

function toDateOrNull(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function parseProfileDoc(uid: string, data: Record<string, unknown>): PlayerProfile {
  const avatarCandidate = String(data.avatarId ?? 'hero_lyra_crimson') as AvatarId;
  const avatarId: AvatarId = AVAILABLE_AVATARS.includes(avatarCandidate)
    ? avatarCandidate
    : 'hero_lyra_crimson';
  const langRaw = String(data.language ?? 'en');
  const language: SupportedLocale =
    langRaw === 'pt-BR' || langRaw === 'es' ? langRaw : 'en';

  return {
    uid: String(data.uid ?? uid),
    username: String(data.username ?? 'Nightwarden'),
    usernameLower: String(data.usernameLower ?? 'nightwarden'),
    email: String(data.email ?? ''),
    commanderLevel: Math.max(1, Number(data.commanderLevel ?? 1)),
    language,
    avatarId,
    stage: Math.max(1, Number(data.stage ?? 1)),
    wave: Math.max(1, Math.min(3, Number(data.wave ?? 1))),
    emailVerified: Boolean(data.emailVerified),
    createdAt: toDateOrNull(data.createdAt),
    updatedAt: toDateOrNull(data.updatedAt),
  };
}

export function validateUsernameFormat(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    trimmed.length >= USERNAME_MIN &&
    trimmed.length <= USERNAME_MAX &&
    USERNAME_REGEX.test(trimmed)
  );
}

export function mapAuthErrorKey(error: unknown): AuthErrorKey {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-email':
        return 'invalidEmail';
      case 'auth/email-already-in-use':
        return 'emailInUse';
      case 'auth/weak-password':
        return 'weakPassword';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'invalidCredentials';
      case 'auth/too-many-requests':
        return 'tooManyRequests';
      case 'auth/network-request-failed':
        return 'networkError';
      case 'auth/operation-not-allowed':
        return 'providerDisabled';
      case 'auth/user-disabled':
        return 'userDisabled';
      case 'auth/requires-recent-login':
        return 'requiresRecentLogin';
      case 'permission-denied':
        return 'permissionDenied';
      default:
        return 'generic';
    }
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('username_taken')) return 'usernameTaken';
    if (msg.includes('username_invalid')) return 'usernameInvalid';
    if (msg.includes('permission') || msg.includes('insufficient')) return 'permissionDenied';
  }
  return 'generic';
}

export async function checkUsernameAvailable(username: string): Promise<boolean> {
  const trimmed = username.trim();
  if (!validateUsernameFormat(trimmed)) return false;
  const lower = trimmed.toLowerCase();
  const path = `usernames/${lower}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', lower));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadPlayerProfile(uid: string): Promise<PlayerProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return parseProfileDoc(uid, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerWithEmail(payload: RegisterPayload): Promise<{
  user: User;
  profile: PlayerProfile;
}> {
  const cleanEmail = payload.email.trim().toLowerCase().slice(0, EMAIL_MAX_LENGTH);
  const cleanUsername = payload.username.trim();
  const usernameLower = cleanUsername.toLowerCase();

  if (!validateUsernameFormat(cleanUsername)) {
    throw new Error('USERNAME_INVALID');
  }

  // Check uniqueness before creating Auth user
  const available = await checkUsernameAvailable(cleanUsername);
  if (!available) {
    throw new Error('USERNAME_TAKEN');
  }

  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, payload.password);
  const user = cred.user;
  const authEmail = (user.email ?? cleanEmail).trim().toLowerCase().slice(0, EMAIL_MAX_LENGTH);

  try {
    await updateProfile(user, { displayName: cleanUsername });
  } catch {
    // Non-fatal: displayName mirrors username stored in Firestore
  }

  // Send verification email right after account creation
  try {
    await sendEmailVerification(user);
  } catch {
    // Non-fatal: user can also re-send verification email from Account screen
  }

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', user.uid);
  const usernameRef = doc(db, 'usernames', usernameLower);

  batch.set(usernameRef, {
    uid: user.uid,
    username: cleanUsername,
    createdAt: serverTimestamp(),
  });

  batch.set(userRef, {
    uid: user.uid,
    username: cleanUsername,
    usernameLower,
    email: authEmail,
    commanderLevel: 1,
    language: payload.language,
    avatarId: payload.avatarId,
    stage: 1,
    wave: 1,
    emailVerified: Boolean(user.emailVerified),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    // Note: if another user claimed this username at the exact same moment, surface friendly error
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }

  const profile = await loadPlayerProfile(user.uid);
  if (!profile) {
    return {
      user,
      profile: {
        uid: user.uid,
        username: cleanUsername,
        usernameLower,
        email: authEmail,
        commanderLevel: 1,
        language: payload.language,
        avatarId: payload.avatarId,
        stage: 1,
        wave: 1,
        emailVerified: Boolean(user.emailVerified),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
  }
  return { user, profile };
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cleanEmail = email.trim().toLowerCase().slice(0, EMAIL_MAX_LENGTH);
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return cred.user;
}

export async function logoutAccount(): Promise<void> {
  await signOut(auth);
}

export async function sendVerificationEmailToCurrentUser(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Not signed in');
  await sendEmailVerification(user);
}

export async function refreshEmailVerificationStatus(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  await reload(user);
  const verified = Boolean(auth.currentUser?.emailVerified);
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      emailVerified: verified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
  }
  return verified;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, EMAIL_MAX_LENGTH);
  await sendPasswordResetEmail(auth, cleanEmail);
}

export async function updatePlayerLanguage(uid: string, language: SupportedLocale): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      language,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePlayerAvatar(uid: string, avatarId: AvatarId): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      avatarId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function changePlayerUsername(
  uid: string,
  oldUsernameLower: string,
  newUsername: string,
): Promise<string> {
  const clean = newUsername.trim();
  const nextLower = clean.toLowerCase();
  if (!validateUsernameFormat(clean)) {
    throw new Error('USERNAME_INVALID');
  }
  if (nextLower === oldUsernameLower) return clean;

  const available = await checkUsernameAvailable(clean);
  if (!available) {
    throw new Error('USERNAME_TAKEN');
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'usernames', nextLower), {
    uid,
    username: clean,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid), {
    username: clean,
    usernameLower: nextLower,
    updatedAt: serverTimestamp(),
  });
  batch.delete(doc(db, 'usernames', oldUsernameLower));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  if (auth.currentUser) {
    try {
      await updateProfile(auth.currentUser, { displayName: clean });
    } catch {
      // Non-fatal
    }
  }
  return clean;
}

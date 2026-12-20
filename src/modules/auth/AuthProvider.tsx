import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type { SupportedLocale } from '../../shared/types';
import { auth } from './firebase';
import {
  changePlayerUsername,
  loadPlayerProfile,
  loginWithEmail,
  logoutAccount,
  refreshEmailVerificationStatus,
  registerWithEmail,
  sendPasswordReset,
  sendVerificationEmailToCurrentUser,
  updatePlayerAvatar,
  updatePlayerLanguage,
} from './authService';
import type { AvatarId, PlayerProfile, RegisterPayload } from './types';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: PlayerProfile | null;
  isGuest: boolean;
  loading: boolean;
  setGuestMode: (enabled: boolean) => void;
  register: (payload: RegisterPayload) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  refreshVerification: () => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<void>;
  saveLanguage: (language: SupportedLocale) => Promise<void>;
  saveAvatar: (avatarId: AvatarId) => Promise<void>;
  changeUsername: (newUsername: string) => Promise<void>;
  reloadProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  onAccountLanguageLoaded?: (locale: SupportedLocale) => void;
  children: ReactNode;
}

export function AuthProvider({ onAccountLanguageLoaded, children }: AuthProviderProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [isGuest, setIsGuest] = useState(true);
  const [loading, setLoading] = useState(false);

  const hydrateProfile = useCallback(
    async (firebaseUser: User | null) => {
      if (!firebaseUser) {
        setProfile(null);
        setIsGuest(true);
        return;
      }
      try {
        const loaded = await loadPlayerProfile(firebaseUser.uid);
        if (loaded) {
          setProfile(loaded);
          setIsGuest(false);
          if (onAccountLanguageLoaded) {
            onAccountLanguageLoaded(loaded.language);
          }
        }
      } catch (err) {
        console.error('Failed to load player profile:', err);
      }
    },
    [onAccountLanguageLoaded],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setIsGuest(false);
        void hydrateProfile(firebaseUser);
      } else {
        setProfile(null);
        setIsGuest(true);
      }
    });
    return unsubscribe;
  }, [hydrateProfile]);

  const register = useCallback(async (payload: RegisterPayload) => {
    setLoading(true);
    try {
      const { user: createdUser, profile: createdProfile } = await registerWithEmail(payload);
      setUser(createdUser);
      setProfile(createdProfile);
      setIsGuest(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setLoading(true);
      try {
        const signedUser = await loginWithEmail(email, password);
        setUser(signedUser);
        setIsGuest(false);
        await hydrateProfile(signedUser);
      } finally {
        setLoading(false);
      }
    },
    [hydrateProfile],
  );

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await logoutAccount();
      setUser(null);
      setProfile(null);
      setIsGuest(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const sendVerificationEmail = useCallback(async () => {
    await sendVerificationEmailToCurrentUser();
  }, []);

  const refreshVerification = useCallback(async () => {
    const verified = await refreshEmailVerificationStatus();
    setProfile((prev) => (prev ? { ...prev, emailVerified: verified, updatedAt: new Date() } : prev));
    if (auth.currentUser) {
      setUser(auth.currentUser);
    }
    return verified;
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordReset(email);
  }, []);

  const saveLanguage = useCallback(
    async (language: SupportedLocale) => {
      if (!user) return;
      await updatePlayerLanguage(user.uid, language);
      setProfile((prev) => (prev ? { ...prev, language, updatedAt: new Date() } : prev));
    },
    [user],
  );

  const saveAvatar = useCallback(
    async (avatarId: AvatarId) => {
      if (!user) return;
      await updatePlayerAvatar(user.uid, avatarId);
      setProfile((prev) => (prev ? { ...prev, avatarId, updatedAt: new Date() } : prev));
    },
    [user],
  );

  const changeUsername = useCallback(
    async (newUsername: string) => {
      if (!user || !profile) return;
      const savedName = await changePlayerUsername(user.uid, profile.usernameLower, newUsername);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              username: savedName,
              usernameLower: savedName.toLowerCase(),
              updatedAt: new Date(),
            }
          : prev,
      );
    },
    [user, profile],
  );

  const reloadProfile = useCallback(async () => {
    if (user) {
      await hydrateProfile(user);
    }
  }, [user, hydrateProfile]);

  const setGuestMode = useCallback((enabled: boolean) => {
    setIsGuest(enabled);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      authReady,
      user,
      profile,
      isGuest,
      loading,
      setGuestMode,
      register,
      login,
      logout,
      sendVerificationEmail,
      refreshVerification,
      requestPasswordReset,
      saveLanguage,
      saveAvatar,
      changeUsername,
      reloadProfile,
    }),
    [
      authReady,
      user,
      profile,
      isGuest,
      loading,
      setGuestMode,
      register,
      login,
      logout,
      sendVerificationEmail,
      refreshVerification,
      requestPasswordReset,
      saveLanguage,
      saveAvatar,
      changeUsername,
      reloadProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

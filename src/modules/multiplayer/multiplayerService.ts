import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
  addDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, auth } from '../auth/firebase';

export interface PublicProfile {
  readonly uid: string;
  readonly username: string;
  readonly avatarId: string | null;
  readonly commanderLevel: number;
  readonly squadPower: number;
  readonly activeStage: number;
  readonly guildId: string | null;
  readonly guildName: string | null;
  readonly updatedAt: string;
}

export interface FriendRequestRecord {
  readonly id: string;
  readonly senderUid: string;
  readonly senderUsername: string;
  readonly receiverUid: string;
  readonly status: 'pending' | 'accepted' | 'rejected';
  readonly createdAt: string;
}

export interface FriendshipRecord {
  readonly id: string;
  readonly userA: string;
  readonly userB: string;
  readonly establishedAt: string;
}

export interface GuildRecordData {
  readonly id: string;
  readonly name: string;
  readonly tag: string;
  readonly level: number;
  readonly exp: number;
  readonly leaderUid: string;
  readonly leaderUsername: string;
  readonly membersCount: number;
  readonly maxMembers: number;
  readonly announcement: string;
  readonly createdAt: string;
}

export interface GuildMemberRecordData {
  readonly uid: string;
  readonly username: string;
  readonly role: 'leader' | 'officer' | 'member';
  readonly joinedAt: string;
  readonly weeklyContribution: number;
}

export interface ChatMessageData {
  readonly id: string;
  readonly senderUid: string;
  readonly senderUsername: string;
  readonly text: string;
  readonly createdAt: any; // server timestamp or Date
}

export async function upsertPublicProfile(profile: Omit<PublicProfile, 'updatedAt'>): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const ref = doc(db, 'public_profiles', uid);
  await setDoc(
    ref,
    {
      ...profile,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  );
}

export async function fetchPublicProfile(uid: string): Promise<PublicProfile | null> {
  const ref = doc(db, 'public_profiles', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data() as PublicProfile;
}

export async function searchPublicProfiles(searchTerm: string): Promise<PublicProfile[]> {
  const q = query(collection(db, 'public_profiles'), limit(25));
  const snap = await getDocs(q);
  const term = searchTerm.trim().toLowerCase();
  const results: PublicProfile[] = [];
  snap.forEach((docSnap) => {
    const data = docSnap.data() as PublicProfile;
    if (!term || data.username.toLowerCase().includes(term) || data.uid.includes(term)) {
      results.push(data);
    }
  });
  return results;
}

export async function sendFriendRequest(targetUid: string, targetUsername: string): Promise<void> {
  const me = auth.currentUser;
  if (!me) throw new Error('Not authenticated');
  if (me.uid === targetUid) throw new Error('Cannot add yourself');

  const requestId = `${me.uid}_${targetUid}`;
  const reqRef = doc(db, 'friend_requests', requestId);
  await setDoc(reqRef, {
    id: requestId,
    senderUid: me.uid,
    senderUsername: me.displayName ?? 'Commander',
    receiverUid: targetUid,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
}

export async function acceptFriendRequest(requestId: string, senderUid: string): Promise<void> {
  const me = auth.currentUser;
  if (!me) throw new Error('Not authenticated');

  const reqRef = doc(db, 'friend_requests', requestId);
  await updateDoc(reqRef, { status: 'accepted' });

  const friendshipId = [me.uid, senderUid].sort().join('_');
  const friendshipRef = doc(db, 'friendships', friendshipId);
  await setDoc(friendshipRef, {
    id: friendshipId,
    userA: me.uid,
    userB: senderUid,
    establishedAt: new Date().toISOString(),
  });
}

export async function removeFriendship(friendshipId: string): Promise<void> {
  const ref = doc(db, 'friendships', friendshipId);
  await deleteDoc(ref);
}

export async function blockUser(targetUid: string): Promise<void> {
  const me = auth.currentUser;
  if (!me) return;
  const blockRef = doc(db, 'players', me.uid, 'blocked', targetUid);
  await setDoc(blockRef, { blockedUid: targetUid, blockedAt: new Date().toISOString() });
}

export async function reportPlayer(targetUid: string, reason: string): Promise<void> {
  const me = auth.currentUser;
  if (!me) return;
  const reportRef = doc(collection(db, 'player_reports'));
  await setDoc(reportRef, {
    id: reportRef.id,
    reporterUid: me.uid,
    targetUid,
    reason,
    createdAt: new Date().toISOString(),
  });
}

export async function createGuild(name: string, tag: string): Promise<string> {
  const me = auth.currentUser;
  if (!me) throw new Error('Not authenticated');

  const guildRef = doc(collection(db, 'guilds'));
  const guildId = guildRef.id;
  const username = me.displayName ?? 'Commander';

  const guildData: GuildRecordData = {
    id: guildId,
    name,
    tag: tag.toUpperCase(),
    level: 1,
    exp: 0,
    leaderUid: me.uid,
    leaderUsername: username,
    membersCount: 1,
    maxMembers: 30,
    announcement: 'Welcome to our guild!',
    createdAt: new Date().toISOString(),
  };

  await setDoc(guildRef, guildData);

  const memberRef = doc(db, 'guilds', guildId, 'members', me.uid);
  const memberData: GuildMemberRecordData = {
    uid: me.uid,
    username,
    role: 'leader',
    joinedAt: new Date().toISOString(),
    weeklyContribution: 0,
  };
  await setDoc(memberRef, memberData);

  // Update public profile guild info
  await updateDoc(doc(db, 'public_profiles', me.uid), {
    guildId,
    guildName: name,
  });

  return guildId;
}

export async function applyToGuild(guildId: string): Promise<void> {
  const me = auth.currentUser;
  if (!me) throw new Error('Not authenticated');

  const appId = `${guildId}_${me.uid}`;
  const appRef = doc(db, 'guild_applications', appId);
  await setDoc(appRef, {
    id: appId,
    guildId,
    uid: me.uid,
    username: me.displayName ?? 'Commander',
    createdAt: new Date().toISOString(),
  });
}

export async function sendGlobalChatMessage(text: string): Promise<void> {
  const me = auth.currentUser;
  if (!me) throw new Error('Not authenticated');
  if (!text.trim()) return;

  const msgRef = doc(collection(db, 'global_chat'));
  await setDoc(msgRef, {
    id: msgRef.id,
    senderUid: me.uid,
    senderUsername: me.displayName ?? 'Commander',
    text: text.trim().slice(0, 300),
    createdAt: serverTimestamp(),
  });
}

export async function sendGuildChatMessage(guildId: string, text: string): Promise<void> {
  const me = auth.currentUser;
  if (!me) throw new Error('Not authenticated');
  if (!text.trim()) return;

  const msgRef = doc(collection(db, 'guilds', guildId, 'chat'));
  await setDoc(msgRef, {
    id: msgRef.id,
    senderUid: me.uid,
    senderUsername: me.displayName ?? 'Commander',
    text: text.trim().slice(0, 300),
    createdAt: serverTimestamp(),
  });
}

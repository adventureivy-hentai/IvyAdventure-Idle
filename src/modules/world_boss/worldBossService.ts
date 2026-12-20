import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  increment,
  serverTimestamp,
  onSnapshot,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db, auth } from '../auth/firebase';

export interface WorldBossState {
  readonly bossId: string;
  readonly bossName: string;
  readonly maxHp: number;
  readonly currentHp: number;
  readonly level: number;
  readonly phase: number;
  readonly startTime: string;
  readonly endTime: string;
  readonly active: boolean;
}

export interface BossDamageRecord {
  readonly uid: string;
  readonly username: string;
  readonly damageDealt: number;
  readonly attacksCount: number;
  readonly lastAttackAt: any;
}

export interface GlobalEventRecord {
  readonly eventId: string;
  readonly title: string;
  readonly description: string;
  readonly kind: 'invasion' | 'treasure_hunt' | 'guild_boss' | 'seasonal';
  readonly progress: number;
  readonly target: number;
  readonly active: boolean;
  readonly endsAt: string;
}

export async function fetchWorldBoss(): Promise<WorldBossState | null> {
  const ref = doc(db, 'world_boss', 'abyssal_queen');
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    // Initialize default boss if none exists
    const defaultBoss: WorldBossState = {
      bossId: 'abyssal_queen',
      bossName: 'The Abyssal Queen',
      maxHp: 10_000_000,
      currentHp: 10_000_000,
      level: 50,
      phase: 1,
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 7 * 86400_000).toISOString(),
      active: true,
    };
    await setDoc(ref, defaultBoss);
    return defaultBoss;
  }
  return snap.data() as WorldBossState;
}

export async function submitBossDamage(damage: number): Promise<void> {
  const me = auth.currentUser;
  if (!me) throw new Error('Not authenticated');
  if (damage <= 0 || damage > 500_000) throw new Error('Invalid damage payload');

  const bossRef = doc(db, 'world_boss', 'abyssal_queen');
  const partRef = doc(db, 'world_boss', 'abyssal_queen', 'participants', me.uid);

  // Decrement boss HP safely using server increment
  await updateDoc(bossRef, {
    currentHp: increment(-damage),
  });

  // Update participant damage
  const partSnap = await getDoc(partRef);
  const username = me.displayName ?? 'Commander';
  if (!partSnap.exists()) {
    await setDoc(partRef, {
      uid: me.uid,
      username,
      damageDealt: damage,
      attacksCount: 1,
      lastAttackAt: serverTimestamp(),
    });
  } else {
    await updateDoc(partRef, {
      damageDealt: increment(damage),
      attacksCount: increment(1),
      lastAttackAt: serverTimestamp(),
    });
  }
}

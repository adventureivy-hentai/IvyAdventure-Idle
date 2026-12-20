import { FirebaseError } from 'firebase/app';
import {
  Timestamp,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../auth/firebase';

const IDLE_CLOCK_DOC = 'state';

function toMs(val: unknown): number | null {
  if (val instanceof Timestamp) return val.toMillis();
  if (val instanceof Date) return val.getTime();
  return null;
}

export interface ServerOfflineWindow {
  readonly serverNowMs: number;
  readonly previousPingMs: number | null;
  readonly lastClaimMs: number | null;
  readonly lastClaimId: string | null;
  readonly elapsedSeconds: number;
}

/**
 * Uses Firestore serverTimestamp() (enforced to equal request.time in firestore.rules)
 * to measure true elapsed time away without trusting the client browser clock.
 */
export async function syncAndMeasureServerOfflineWindow(
  uid: string,
): Promise<ServerOfflineWindow | null> {
  const ref = doc(db, 'players', uid, 'idle_clock', IDLE_CLOCK_DOC);
  try {
    const prevSnap = await getDoc(ref);
    const prevData = prevSnap.exists() ? (prevSnap.data() as Record<string, unknown>) : null;
    const previousPingMs = prevData ? toMs(prevData.lastServerPing) : null;
    const lastClaimMs = prevData ? toMs(prevData.lastClaimAt) : null;
    const lastClaimId = prevData && typeof prevData.lastClaimId === 'string'
      ? prevData.lastClaimId
      : null;

    if (!prevSnap.exists()) {
      await setDoc(ref, {
        uid,
        lastServerPing: serverTimestamp(),
        lastClaimAt: serverTimestamp(),
        lastClaimId: 'initial_bootstrap',
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        lastServerPing: serverTimestamp(),
      });
    }

    // Read back server-assigned request.time
    const freshSnap = await getDoc(ref);
    const freshData = freshSnap.exists() ? (freshSnap.data() as Record<string, unknown>) : null;
    const serverNowMs = freshData ? toMs(freshData.lastServerPing) : null;
    if (!serverNowMs) return null;

    // Measure elapsed strictly against the earlier of the last ping or last claim?
    // No — strictly since the LATER of (previousPingMs, lastClaimMs) so repeated logins never double-count!
    const anchorMs =
      previousPingMs && lastClaimMs
        ? Math.max(previousPingMs, lastClaimMs)
        : (lastClaimMs ?? previousPingMs);

    const elapsedSeconds =
      anchorMs && serverNowMs > anchorMs ? Math.floor((serverNowMs - anchorMs) / 1000) : 0;

    return {
      serverNowMs,
      previousPingMs,
      lastClaimMs,
      lastClaimId,
      elapsedSeconds,
    };
  } catch (err) {
    console.warn('Could not sync server idle clock:', err);
    return null;
  }
}

/**
 * Lightweight server heartbeat updating lastServerPing to request.time.
 */
export async function pingServerIdleClock(uid: string): Promise<void> {
  const ref = doc(db, 'players', uid, 'idle_clock', IDLE_CLOCK_DOC);
  try {
    await updateDoc(ref, {
      lastServerPing: serverTimestamp(),
    });
  } catch {
    // Non-fatal: will retry on next heartbeat
  }
}

/**
 * Records a claimed offline reward window using Firestore serverTimestamp().
 * firestore.rules strictly enforces:
 * - incoming.lastClaimAt == request.time
 * - incoming.lastClaimId != existing.lastClaimId
 * - request.time >= existing.lastClaimAt + 60 seconds
 */
export async function recordServerOfflineClaim(
  uid: string,
  claimId: string,
): Promise<{ ok: boolean; claimedAtMs: number | null; reason?: 'duplicate' | 'cooldown' | 'error' }> {
  const ref = doc(db, 'players', uid, 'idle_clock', IDLE_CLOCK_DOC);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error('CLOCK_NOT_INITIALIZED');
      }
      const data = snap.data() as Record<string, unknown>;
      if (data.lastClaimId === claimId) {
        throw new Error('DUPLICATE_CLAIM');
      }
      tx.update(ref, {
        lastClaimAt: serverTimestamp(),
        lastClaimId: claimId.slice(0, 128),
        lastServerPing: serverTimestamp(),
      });
    });

    const confirmed = await getDoc(ref);
    const data = confirmed.exists() ? (confirmed.data() as Record<string, unknown>) : null;
    return { ok: true, claimedAtMs: data ? toMs(data.lastClaimAt) : Date.now() };
  } catch (err) {
    if (err instanceof Error && err.message === 'DUPLICATE_CLAIM') {
      return { ok: false, claimedAtMs: null, reason: 'duplicate' };
    }
    if (err instanceof FirebaseError && err.code === 'permission-denied') {
      return { ok: false, claimedAtMs: null, reason: 'cooldown' };
    }
    console.warn('Server offline claim failed:', err);
    return { ok: false, claimedAtMs: null, reason: 'error' };
  }
}

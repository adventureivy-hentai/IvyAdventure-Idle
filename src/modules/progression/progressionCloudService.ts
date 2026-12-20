import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../auth/firebase';
import { syncAndMeasureServerOfflineWindow } from '../idle/idleClockService';
import type { ProgressionReceiptPayload } from './types';

/**
 * Fetches authoritative Firestore server timestamp (request.time via idle_clock ping)
 * so daily (UTC date) and weekly (UTC ISO week) quest resets never trust client clocks.
 */
export async function fetchAuthoritativeServerTimeMs(uid: string): Promise<number | null> {
  try {
    const win = await syncAndMeasureServerOfflineWindow(uid);
    return win?.serverNowMs ?? null;
  } catch (err) {
    console.warn('Could not read authoritative server time:', err);
    return null;
  }
}

/**
 * Writes an immutable, server-timestamped progression audit receipt under
 * /players/{uid}/progression_receipts/{receiptId}.
 */
export async function recordProgressionReceiptToCloud(
  uid: string,
  payload: ProgressionReceiptPayload,
): Promise<boolean> {
  try {
    await setDoc(doc(db, 'players', uid, 'progression_receipts', payload.receiptId), {
      receiptId: payload.receiptId,
      uid,
      kind: payload.kind,
      targetId: payload.targetId,
      gemsDelta: Math.floor(payload.gemsDelta),
      goldDelta: Math.floor(payload.goldDelta),
      dateKey: payload.dateKey.slice(0, 32),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Could not write progression receipt to cloud:', err);
    return false;
  }
}

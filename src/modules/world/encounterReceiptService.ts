import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../auth/firebase';

export interface EncounterReceiptPayload {
  readonly receiptId: string;
  readonly mode: 'region_stage' | 'dungeon' | 'tower';
  readonly targetId: string;
  readonly stageOrFloor: number;
  readonly victory: boolean;
  readonly goldEarned: number;
  readonly xpEarned: number;
  readonly gemsEarned: number;
}

/**
 * Records an immutable, server-timestamped encounter audit receipt under
 * /players/{uid}/encounter_receipts/{receiptId} for authenticated cloud accounts.
 */
export async function recordEncounterReceiptToCloud(
  uid: string,
  payload: EncounterReceiptPayload,
): Promise<boolean> {
  try {
    await setDoc(doc(db, 'players', uid, 'encounter_receipts', payload.receiptId), {
      receiptId: payload.receiptId,
      uid,
      mode: payload.mode,
      targetId: payload.targetId,
      stageOrFloor: Math.max(1, Math.floor(payload.stageOrFloor)),
      victory: payload.victory,
      goldEarned: Math.max(0, Math.floor(payload.goldEarned)),
      xpEarned: Math.max(0, Math.floor(payload.xpEarned)),
      gemsEarned: Math.max(0, Math.floor(payload.gemsEarned)),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Could not record encounter receipt to cloud:', err);
    return false;
  }
}

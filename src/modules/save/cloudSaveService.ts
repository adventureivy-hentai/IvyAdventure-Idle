import { FirebaseError } from 'firebase/app';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { CURRENT_SCHEMA_VERSION } from '../database';
import { db, handleFirestoreError, OperationType } from '../auth/firebase';
import {
  CORE_SAVE_SLOT,
  VAULT_DOC_ID,
  type CoreSaveData,
  type CoreSaveDocument,
  type PlayerVaultState,
  type RewardClaimRecord,
  type SaveErrorKey,
} from './types';
import {
  computeCoreSaveChecksum,
  createInitialVaultState,
  parseAndMigrateCoreSaveDoc,
  validateCoreSaveData,
} from './validation';

function toDateOrNull(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

export function classifySaveError(err: unknown): SaveErrorKey {
  if (err instanceof FirebaseError) {
    if (err.code === 'permission-denied') return 'permissionDenied';
    if (err.code === 'aborted' || err.code === 'failed-precondition') return 'conflict';
    if (err.code === 'unavailable' || err.code === 'deadline-exceeded') return 'offline';
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
    return 'offline';
  }
  if (msg.includes('permission') || msg.includes('insufficient')) {
    return 'permissionDenied';
  }
  if (msg.includes('invalid_save')) {
    return 'invalidData';
  }
  return 'saveFailed';
}

export function isRetryableSaveError(key: SaveErrorKey): boolean {
  return key === 'offline' || key === 'saveFailed';
}

export async function loadCloudCoreSave(uid: string): Promise<CoreSaveDocument | null> {
  const path = `players/${uid}/saves/${CORE_SAVE_SLOT}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid, 'saves', CORE_SAVE_SLOT));
    if (!snap.exists()) return null;
    return parseAndMigrateCoreSaveDoc(snap.data() as Record<string, unknown>, toDateOrNull);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadCloudVaultState(uid: string): Promise<PlayerVaultState | null> {
  const path = `players/${uid}/vault/${VAULT_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid, 'vault', VAULT_DOC_ID));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    const base = createInitialVaultState(uid);
    const rawCurr = (raw.currencies ?? {}) as Record<string, unknown>;
    return {
      ...base,
      schemaVersion:
        typeof raw.schemaVersion === 'number' ? raw.schemaVersion : CURRENT_SCHEMA_VERSION,
      revision: typeof raw.revision === 'number' ? raw.revision : 0,
      commanderLevel:
        typeof raw.commanderLevel === 'number' && raw.commanderLevel >= 1
          ? Math.floor(raw.commanderLevel)
          : 1,
      currencies: {
        gold: Math.max(0, Number(rawCurr.gold ?? 0)),
        gems: Math.max(0, Number(rawCurr.gems ?? 0)),
        obsidianShards: Math.max(0, Number(rawCurr.obsidianShards ?? 0)),
        roseEssence: Math.max(0, Number(rawCurr.roseEssence ?? 0)),
        voidDust: Math.max(0, Number(rawCurr.voidDust ?? 0)),
      },
      heroCollection: Array.isArray(raw.heroCollection)
        ? raw.heroCollection.map(String)
        : base.heroCollection,
      heroLevels:
        raw.heroLevels && typeof raw.heroLevels === 'object'
          ? (raw.heroLevels as PlayerVaultState['heroLevels'])
          : base.heroLevels,
      inventory: Array.isArray(raw.inventory)
        ? (raw.inventory as PlayerVaultState['inventory'])
        : [],
      equipment:
        raw.equipment && typeof raw.equipment === 'object'
          ? (raw.equipment as PlayerVaultState['equipment'])
          : {},
      forge:
        raw.forge && typeof raw.forge === 'object'
          ? (raw.forge as PlayerVaultState['forge'])
          : base.forge,
      quests:
        raw.quests && typeof raw.quests === 'object'
          ? (raw.quests as PlayerVaultState['quests'])
          : {},
      achievements: Array.isArray(raw.achievements) ? raw.achievements.map(String) : [],
      dungeons:
        raw.dungeons && typeof raw.dungeons === 'object'
          ? (raw.dungeons as PlayerVaultState['dungeons'])
          : base.dungeons,
      pets:
        raw.pets && typeof raw.pets === 'object'
          ? (raw.pets as PlayerVaultState['pets'])
          : base.pets,
      events:
        raw.events && typeof raw.events === 'object'
          ? (raw.events as PlayerVaultState['events'])
          : base.events,
      guild:
        raw.guild && typeof raw.guild === 'object'
          ? (raw.guild as PlayerVaultState['guild'])
          : null,
      claimedRewardIds: Array.isArray(raw.claimedRewardIds)
        ? raw.claimedRewardIds.map(String)
        : [],
      updatedAt: toDateOrNull(raw.updatedAt),
    };
  } catch (error) {
    // Vault may not exist yet for a newly registered player or before Cloud Functions provision it
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadRecentRewardClaims(
  uid: string,
  maxItems = 10,
): Promise<RewardClaimRecord[]> {
  const path = `players/${uid}/reward_claims`;
  try {
    const q = query(
      collection(db, 'players', uid, 'reward_claims'),
      orderBy('claimedAt', 'desc'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      return {
        claimId: String(raw.claimId ?? d.id),
        uid: String(raw.uid ?? uid),
        sourceType: String(raw.sourceType ?? 'unknown'),
        sourceId: String(raw.sourceId ?? ''),
        rewards:
          raw.rewards && typeof raw.rewards === 'object'
            ? (raw.rewards as Record<string, number>)
            : {},
        claimedAt: toDateOrNull(raw.claimedAt),
      };
    });
  } catch (error) {
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      return [];
    }
    console.warn(`Could not read reward claims from ${path}:`, error);
    return [];
  }
}

export type SaveTransactionResult =
  | { kind: 'saved'; doc: CoreSaveDocument }
  | { kind: 'conflict'; remoteDoc: CoreSaveDocument };

/**
 * Atomic transactional save with monotonic revision checking.
 * Rejects invalid payloads before touching Firestore and detects multi-tab / multi-device conflicts.
 */
export async function saveCoreSaveTransactional(
  uid: string,
  data: CoreSaveData,
  expectedRevision: number,
  clientDeviceId: string,
): Promise<SaveTransactionResult> {
  const validation = validateCoreSaveData(data);
  if (!validation.valid) {
    throw new Error(`INVALID_SAVE:${validation.reason}`);
  }
  const cleanData = validation.data;
  const checksum = computeCoreSaveChecksum(cleanData);
  const saveRef = doc(db, 'players', uid, 'saves', CORE_SAVE_SLOT);

  const txResult = await runTransaction(db, async (tx) => {
    const snap = await tx.get(saveRef);
    if (!snap.exists()) {
      if (expectedRevision !== 0) {
        // Remote doc was expected but missing — write fresh revision 1 safely
        // (Only admin can delete save docs, so this recovers cleanly)
      }
      const nextRevision = 1;
      tx.set(saveRef, {
        uid,
        schemaVersion: CURRENT_SCHEMA_VERSION,
        revision: nextRevision,
        language: cleanData.language,
        settings: cleanData.settings,
        formation: cleanData.formation,
        activeBiome: cleanData.activeBiome,
        regionProgress: cleanData.regionProgress,
        checksum,
        clientDeviceId: clientDeviceId.slice(0, 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { kind: 'created' as const, nextRevision };
    }

    const remoteRaw = snap.data() as Record<string, unknown>;
    const remoteRevision =
      typeof remoteRaw.revision === 'number' && Number.isInteger(remoteRaw.revision)
        ? remoteRaw.revision
        : 1;

    if (remoteRevision !== expectedRevision) {
      const parsedRemote = parseAndMigrateCoreSaveDoc(remoteRaw, toDateOrNull);
      if (parsedRemote) {
        return { kind: 'conflict' as const, remoteDoc: parsedRemote };
      }
    }

    const nextRevision = remoteRevision + 1;
    const remoteSchema =
      typeof remoteRaw.schemaVersion === 'number' ? remoteRaw.schemaVersion : 1;
    const nextSchemaVersion = Math.max(remoteSchema, CURRENT_SCHEMA_VERSION);

    tx.update(saveRef, {
      schemaVersion: nextSchemaVersion,
      revision: nextRevision,
      language: cleanData.language,
      settings: cleanData.settings,
      formation: cleanData.formation,
      activeBiome: cleanData.activeBiome,
      regionProgress: cleanData.regionProgress,
      checksum,
      clientDeviceId: clientDeviceId.slice(0, 64),
      updatedAt: serverTimestamp(),
    });
    return { kind: 'updated' as const, nextRevision, nextSchemaVersion };
  });

  if (txResult.kind === 'conflict') {
    return { kind: 'conflict', remoteDoc: txResult.remoteDoc };
  }

  // Re-read the confirmed server doc so timestamps & revision reflect backend truth
  const confirmed = await loadCloudCoreSave(uid);
  if (confirmed) {
    return { kind: 'saved', doc: confirmed };
  }

  return {
    kind: 'saved',
    doc: {
      uid,
      schemaVersion:
        txResult.kind === 'updated' ? txResult.nextSchemaVersion : CURRENT_SCHEMA_VERSION,
      revision: txResult.nextRevision,
      ...cleanData,
      checksum,
      clientDeviceId,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };
}

/**
 * Exponential backoff retry wrapper for transient offline / network failures.
 * Never retries conflicts, invalid payloads, or permission errors.
 */
export async function saveCoreSaveWithRetry(
  uid: string,
  data: CoreSaveData,
  expectedRevision: number,
  clientDeviceId: string,
  options?: {
    maxAttempts?: number;
    baseDelayMs?: number;
    onRetrying?: (attempt: number) => void;
  },
): Promise<SaveTransactionResult> {
  const maxAttempts = options?.maxAttempts ?? 3;
  const baseDelayMs = options?.baseDelayMs ?? 800;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await saveCoreSaveTransactional(uid, data, expectedRevision, clientDeviceId);
    } catch (err) {
      lastError = err;
      const errKey = classifySaveError(err);
      if (!isRetryableSaveError(errKey) || attempt >= maxAttempts) {
        throw err;
      }
      options?.onRetrying?.(attempt);
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

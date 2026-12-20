import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CURRENT_SCHEMA_VERSION } from '../database';
import { useAuth } from '../auth';
import type { BiomeKey } from '../../game/battlefield';
import {
  classifySaveError,
  loadCloudCoreSave,
  loadCloudVaultState,
  loadRecentRewardClaims,
  saveCoreSaveWithRetry,
} from './cloudSaveService';
import type {
  CoreSaveData,
  PlayerVaultState,
  RewardClaimRecord,
  SaveConflictInfo,
  SaveErrorKey,
  SaveStatus,
} from './types';
import {
  computeCoreSaveChecksum,
  createInitialVaultState,
  getOrCreateClientDeviceId,
  mergeRegionProgress,
  validateCoreSaveData,
} from './validation';

const AUTOSAVE_DEBOUNCE_MS = 1800;

interface SaveContextValue {
  status: SaveStatus;
  schemaVersion: number;
  revision: number;
  lastSavedAt: Date | null;
  retryAttempt: number;
  errorKey: SaveErrorKey | null;
  conflict: SaveConflictInfo | null;
  vault: PlayerVaultState;
  vaultLoadedFromCloud: boolean;
  rewardClaims: RewardClaimRecord[];
  saveNow: () => Promise<boolean>;
  reloadFromCloud: () => Promise<void>;
  resolveConflictKeepCloud: () => Promise<void>;
  resolveConflictKeepLocal: () => Promise<void>;
  syncRegionCheckpoint: (biome: BiomeKey, stage: number, wave: number) => void;
}

const SaveContext = createContext<SaveContextValue | null>(null);

interface SaveProviderProps {
  currentData: CoreSaveData;
  onRestoreCloudData: (data: CoreSaveData) => void;
  children: ReactNode;
}

export function SaveProvider({ currentData, onRestoreCloudData, children }: SaveProviderProps) {
  const { user, authReady } = useAuth();
  const deviceIdRef = useRef<string>(getOrCreateClientDeviceId());
  const currentDataRef = useRef<CoreSaveData>(currentData);
  const revisionRef = useRef<number>(0);
  const lastSavedChecksumRef = useRef<string>('');
  const lastSavedDataRef = useRef<CoreSaveData | null>(null);
  const isHydratingRef = useRef<boolean>(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef<boolean>(false);
  const hydratedUidRef = useRef<string | null>(null);
  const onRestoreRef = useRef(onRestoreCloudData);

  const [status, setStatus] = useState<SaveStatus>('local_only');
  const [schemaVersion, setSchemaVersion] = useState<number>(CURRENT_SCHEMA_VERSION);
  const [revision, setRevision] = useState<number>(0);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [retryAttempt, setRetryAttempt] = useState<number>(0);
  const [errorKey, setErrorKey] = useState<SaveErrorKey | null>(null);
  const [conflict, setConflict] = useState<SaveConflictInfo | null>(null);
  const [vault, setVault] = useState<PlayerVaultState>(() => createInitialVaultState('guest'));
  const [vaultLoadedFromCloud, setVaultLoadedFromCloud] = useState<boolean>(false);
  const [rewardClaims, setRewardClaims] = useState<RewardClaimRecord[]>([]);

  useEffect(() => {
    currentDataRef.current = currentData;
  }, [currentData]);

  useEffect(() => {
    onRestoreRef.current = onRestoreCloudData;
  }, [onRestoreCloudData]);

  const clearPendingTimer = () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  };

  const commitToCloud = useCallback(
    async (dataToSave: CoreSaveData, expectedRev: number): Promise<boolean> => {
      if (!user) return false;
      if (isSavingRef.current) return false;

      const validation = validateCoreSaveData(dataToSave);
      if (!validation.valid) {
        setStatus('error');
        setErrorKey('invalidData');
        return false;
      }

      isSavingRef.current = true;
      setErrorKey(null);
      setRetryAttempt(0);
      setStatus('saving');

      try {
        const result = await saveCoreSaveWithRetry(
          user.uid,
          validation.data,
          expectedRev,
          deviceIdRef.current,
          {
            maxAttempts: 3,
            baseDelayMs: 900,
            onRetrying: (attempt) => {
              setRetryAttempt(attempt);
              setStatus('retrying');
            },
          },
        );

        if (result.kind === 'conflict') {
          setConflict({ localData: validation.data, remoteDoc: result.remoteDoc });
          setStatus('conflict');
          setErrorKey('conflict');
          return false;
        }

        const confirmed = result.doc;
        revisionRef.current = confirmed.revision;
        lastSavedChecksumRef.current = confirmed.checksum;
        lastSavedDataRef.current = {
          language: confirmed.language,
          settings: confirmed.settings,
          formation: confirmed.formation,
          activeBiome: confirmed.activeBiome,
          regionProgress: confirmed.regionProgress,
        };
        setRevision(confirmed.revision);
        setSchemaVersion(confirmed.schemaVersion);
        setLastSavedAt(confirmed.updatedAt ?? new Date());
        setConflict(null);
        setErrorKey(null);
        setRetryAttempt(0);
        setStatus('saved');
        return true;
      } catch (err) {
        const classified = classifySaveError(err);
        setErrorKey(classified);
        setStatus('error');
        return false;
      } finally {
        isSavingRef.current = false;
      }
    },
    [user],
  );

  const loadForUser = useCallback(
    async (uid: string) => {
      isHydratingRef.current = true;
      clearPendingTimer();
      setStatus('loading');
      setErrorKey(null);
      setConflict(null);

      try {
        const [cloudSave, cloudVault, claims] = await Promise.all([
          loadCloudCoreSave(uid),
          loadCloudVaultState(uid),
          loadRecentRewardClaims(uid, 10),
        ]);

        if (cloudVault) {
          setVault(cloudVault);
          setVaultLoadedFromCloud(true);
        } else {
          setVault(createInitialVaultState(uid));
          setVaultLoadedFromCloud(false);
        }
        setRewardClaims(claims);

        if (cloudSave) {
          revisionRef.current = cloudSave.revision;
          lastSavedChecksumRef.current = cloudSave.checksum;
          const restored: CoreSaveData = {
            language: cloudSave.language,
            settings: cloudSave.settings,
            formation: cloudSave.formation,
            activeBiome: cloudSave.activeBiome,
            regionProgress: cloudSave.regionProgress,
          };
          lastSavedDataRef.current = restored;
          setRevision(cloudSave.revision);
          setSchemaVersion(cloudSave.schemaVersion);
          setLastSavedAt(cloudSave.updatedAt);
          onRestoreRef.current(restored);
          setStatus('saved');
        } else {
          // New player without a cloud save doc yet — seed initial v2 doc safely
          revisionRef.current = 0;
          lastSavedChecksumRef.current = '';
          lastSavedDataRef.current = null;
          setRevision(0);
          setSchemaVersion(CURRENT_SCHEMA_VERSION);
          setLastSavedAt(null);
          await commitToCloud(currentDataRef.current, 0);
        }
      } catch (err) {
        setErrorKey(classifySaveError(err));
        setStatus('error');
      } finally {
        isHydratingRef.current = false;
      }
    },
    [commitToCloud],
  );

  // Hydrate cloud save when user signs in or switches accounts
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      clearPendingTimer();
      hydratedUidRef.current = null;
      revisionRef.current = 0;
      lastSavedChecksumRef.current = '';
      lastSavedDataRef.current = null;
      setRevision(0);
      setLastSavedAt(null);
      setConflict(null);
      setErrorKey(null);
      setRetryAttempt(0);
      setVault(createInitialVaultState('guest'));
      setVaultLoadedFromCloud(false);
      setRewardClaims([]);
      setStatus('local_only');
      return;
    }

    if (hydratedUidRef.current !== user.uid) {
      hydratedUidRef.current = user.uid;
      void loadForUser(user.uid);
    }
  }, [authReady, user, loadForUser]);

  // Reliable debounced autosave when client-syncable CoreSaveData changes
  const currentChecksum = useMemo(() => computeCoreSaveChecksum(currentData), [currentData]);

  useEffect(() => {
    if (!user || isHydratingRef.current || conflict) return;
    if (hydratedUidRef.current !== user.uid) return;
    if (!lastSavedChecksumRef.current) return;
    if (currentChecksum === lastSavedChecksumRef.current) return;

    setStatus((prev) => (prev === 'saving' || prev === 'retrying' ? prev : 'dirty'));
    clearPendingTimer();
    saveTimerRef.current = setTimeout(() => {
      void commitToCloud(currentDataRef.current, revisionRef.current);
    }, AUTOSAVE_DEBOUNCE_MS);

    return clearPendingTimer;
  }, [user, currentChecksum, conflict, commitToCloud]);

  // Auto-retry when network comes back online
  useEffect(() => {
    if (!user) return;
    const handleOnline = () => {
      if (status === 'error' && errorKey === 'offline') {
        void commitToCloud(currentDataRef.current, revisionRef.current);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [user, status, errorKey, commitToCloud]);

  const saveNow = useCallback(async () => {
    if (!user) return false;
    clearPendingTimer();
    return commitToCloud(currentDataRef.current, revisionRef.current);
  }, [user, commitToCloud]);

  const reloadFromCloud = useCallback(async () => {
    if (!user) return;
    await loadForUser(user.uid);
  }, [user, loadForUser]);

  const resolveConflictKeepCloud = useCallback(async () => {
    if (!conflict) return;
    clearPendingTimer();
    const remote = conflict.remoteDoc;
    revisionRef.current = remote.revision;
    lastSavedChecksumRef.current = remote.checksum;
    const restored: CoreSaveData = {
      language: remote.language,
      settings: remote.settings,
      formation: remote.formation,
      activeBiome: remote.activeBiome,
      regionProgress: remote.regionProgress,
    };
    lastSavedDataRef.current = restored;
    setRevision(remote.revision);
    setSchemaVersion(remote.schemaVersion);
    setLastSavedAt(remote.updatedAt);
    setConflict(null);
    setErrorKey(null);
    onRestoreRef.current(restored);
    setStatus('saved');
  }, [conflict]);

  const resolveConflictKeepLocal = useCallback(async () => {
    if (!conflict || !user) return;
    clearPendingTimer();
    // Explicitly merge region progress so no progress from the other session is lost
    const merged: CoreSaveData = {
      ...conflict.localData,
      regionProgress: mergeRegionProgress(
        conflict.remoteDoc.regionProgress,
        conflict.localData.regionProgress,
      ),
    };
    const expectedRemoteRev = conflict.remoteDoc.revision;
    setConflict(null);
    const ok = await commitToCloud(merged, expectedRemoteRev);
    if (ok) {
      onRestoreRef.current(merged);
    }
  }, [conflict, user, commitToCloud]);

  const syncRegionCheckpoint = useCallback(
    (biome: BiomeKey, stage: number, wave: number) => {
      if (!user || isHydratingRef.current) return;
      const baseRegions =
        lastSavedDataRef.current?.regionProgress ?? currentDataRef.current.regionProgress;
      const existing = baseRegions[biome];
      const nextStage = Math.max(1, Math.min(9999, Math.floor(stage)));
      const nextWave = Math.max(1, Math.min(3, Math.floor(wave)));
      if (
        existing &&
        (existing.highestStage > nextStage ||
          (existing.highestStage === nextStage && existing.highestWave >= nextWave))
      ) {
        return;
      }
      const nextData: CoreSaveData = {
        ...currentDataRef.current,
        regionProgress: mergeRegionProgress(currentDataRef.current.regionProgress, {
          [biome]: { unlocked: true, highestStage: nextStage, highestWave: nextWave },
        }),
      };
      currentDataRef.current = nextData;
      onRestoreRef.current(nextData);
    },
    [user],
  );

  const value = useMemo<SaveContextValue>(
    () => ({
      status,
      schemaVersion,
      revision,
      lastSavedAt,
      retryAttempt,
      errorKey,
      conflict,
      vault,
      vaultLoadedFromCloud,
      rewardClaims,
      saveNow,
      reloadFromCloud,
      resolveConflictKeepCloud,
      resolveConflictKeepLocal,
      syncRegionCheckpoint,
    }),
    [
      status,
      schemaVersion,
      revision,
      lastSavedAt,
      retryAttempt,
      errorKey,
      conflict,
      vault,
      vaultLoadedFromCloud,
      rewardClaims,
      saveNow,
      reloadFromCloud,
      resolveConflictKeepCloud,
      resolveConflictKeepLocal,
      syncRegionCheckpoint,
    ],
  );

  return <SaveContext.Provider value={value}>{children}</SaveContext.Provider>;
}

export function useSave(): SaveContextValue {
  const ctx = useContext(SaveContext);
  if (!ctx) {
    throw new Error('useSave must be used inside SaveProvider');
  }
  return ctx;
}

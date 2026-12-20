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
import { gameEventBus } from '../../game/engine';
import { useAuth } from '../auth';
import { ALLOWED_HERO_IDS } from '../save/types';
import {
  pingServerIdleClock,
  recordServerOfflineClaim,
  syncAndMeasureServerOfflineWindow,
} from './idleClockService';
import {
  DEFAULT_IDLE_CONFIG,
  applyHeroXp,
  calculateKillReward,
  calculateOfflineRewards,
  calculateStageClearReward,
  calculateWaveClearReward,
  createInitialIdleState,
  estimateRatesPerMinute,
  mergeEquipmentDrops,
  validateIdleState,
} from './rewardCalculator';
import type {
  CombatRewardTick,
  IdleProgressState,
  OfflineRewardSummary,
  RewardGrant,
} from './types';

const IDLE_STORAGE_PREFIX = 'ivyadventure_dil_idle_v1_';
const HEARTBEAT_INTERVAL_MS = 30000;

function getStorageKey(uid: string | null): string {
  return `${IDLE_STORAGE_PREFIX}${uid ?? 'guest'}`;
}

function loadLocalIdleState(uid: string | null): IdleProgressState {
  if (typeof window === 'undefined') return createInitialIdleState();
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return createInitialIdleState();
    const parsed = JSON.parse(raw);
    return validateIdleState(parsed) ?? createInitialIdleState();
  } catch {
    return createInitialIdleState();
  }
}

function saveLocalIdleState(uid: string | null, state: IdleProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
  } catch {
    // Ignore storage quota / restricted iframe errors
  }
}

function applyGrantToState(
  prev: IdleProgressState,
  grant: RewardGrant,
  meta?: { kill?: boolean; wave?: boolean; stage?: number },
): IdleProgressState {
  const nextHeroXp = { ...prev.heroXp };
  for (const id of ALLOWED_HERO_IDS) {
    const current = nextHeroXp[id] ?? { level: 1, xp: 0 };
    nextHeroXp[id] = applyHeroXp(current, grant.xp).next;
  }

  return {
    ...prev,
    gold: prev.gold + grant.gold,
    totalXpEarned: prev.totalXpEarned + grant.xp,
    heroXp: nextHeroXp,
    materials: {
      obsidianShard: prev.materials.obsidianShard + grant.materials.obsidianShard,
      roseEssence: prev.materials.roseEssence + grant.materials.roseEssence,
      voidDust: prev.materials.voidDust + grant.materials.voidDust,
    },
    equipmentDrops:
      grant.items.length > 0
        ? mergeEquipmentDrops(prev.equipmentDrops, grant.items)
        : prev.equipmentDrops,
    totalKills: prev.totalKills + (meta?.kill ? 1 : 0),
    totalWavesCleared: prev.totalWavesCleared + (meta?.wave ? 1 : 0),
    totalStagesCleared: prev.totalStagesCleared + (meta?.stage ? 1 : 0),
    highestStage: meta?.stage ? Math.max(prev.highestStage, meta.stage) : prev.highestStage,
  };
}

interface IdleContextValue {
  idleState: IdleProgressState;
  lastActiveGrant: RewardGrant | null;
  pendingOfflineReward: OfflineRewardSummary | null;
  isClaimingOffline: boolean;
  offlineClaimError: 'duplicate' | 'cooldown' | 'error' | null;
  serverClockVerified: boolean;
  activeGoldPerMin: number;
  activeXpPerMin: number;
  offlineGoldPerMin: number;
  offlineEfficiencyPct: number;
  maxOfflineHours: number;
  claimOfflineReward: () => Promise<boolean>;
  dismissOfflineReward: () => void;
  openOfflinePreview: (elapsedSeconds: number) => void;
  creditGold: (amount: number) => boolean;
  spendGold: (amount: number) => boolean;
  creditXpAndGold: (xpAmount: number, goldAmount: number, highestStage?: number) => void;
}

const IdleContext = createContext<IdleContextValue | null>(null);

export function IdleProvider({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  const activeUid = user?.uid ?? null;

  const [idleState, setIdleState] = useState<IdleProgressState>(() => loadLocalIdleState(null));
  const [lastActiveGrant, setLastActiveGrant] = useState<RewardGrant | null>(null);
  const [pendingOfflineReward, setPendingOfflineReward] = useState<OfflineRewardSummary | null>(null);
  const [isClaimingOffline, setIsClaimingOffline] = useState(false);
  const [offlineClaimError, setOfflineClaimError] = useState<'duplicate' | 'cooldown' | 'error' | null>(null);
  const [serverClockVerified, setServerClockVerified] = useState(false);

  const stateRef = useRef<IdleProgressState>(idleState);
  const checkedUidRef = useRef<string | undefined>(undefined);
  const claimLockRef = useRef(false);

  useEffect(() => {
    stateRef.current = idleState;
    saveLocalIdleState(activeUid, idleState);
  }, [idleState, activeUid]);

  // Hydrate idle state & check offline reward window on load / account switch
  useEffect(() => {
    if (!authReady) return;
    const key = activeUid ?? '__guest__';
    if (checkedUidRef.current === key) return;
    checkedUidRef.current = key;

    const loaded = loadLocalIdleState(activeUid);
    setIdleState(loaded);
    setPendingOfflineReward(null);
    setOfflineClaimError(null);

    if (activeUid) {
      // Authenticated: use Firestore serverTimestamp() immune to browser clock spoofing
      void (async () => {
        const win = await syncAndMeasureServerOfflineWindow(activeUid);
        if (!win) {
          setServerClockVerified(false);
          return;
        }
        setServerClockVerified(true);
        const startMs = win.previousPingMs ?? win.lastClaimMs ?? win.serverNowMs;
        if (win.elapsedSeconds >= DEFAULT_IDLE_CONFIG.minOfflineSeconds) {
          const summary = calculateOfflineRewards({
            uid: activeUid,
            elapsedSeconds: win.elapsedSeconds,
            stage: loaded.highestStage,
            windowStartMs: startMs,
            windowEndMs: win.serverNowMs,
          });
          if (
            summary &&
            !loaded.claimedWindowIds.includes(summary.claimId) &&
            win.lastClaimId !== summary.claimId
          ) {
            setPendingOfflineReward(summary);
          }
        }
      })();
    } else {
      // Guest: local browser timestamp estimation (clearly labeled local-only)
      setServerClockVerified(false);
      const nowMs = Date.now();
      const elapsedSec = Math.floor((nowMs - loaded.lastActiveMs) / 1000);
      if (elapsedSec >= DEFAULT_IDLE_CONFIG.minOfflineSeconds) {
        const summary = calculateOfflineRewards({
          uid: 'guest',
          elapsedSeconds: elapsedSec,
          stage: loaded.highestStage,
          windowStartMs: loaded.lastActiveMs,
          windowEndMs: nowMs,
        });
        if (summary && !loaded.claimedWindowIds.includes(summary.claimId)) {
          setPendingOfflineReward(summary);
        }
      }
      setIdleState((prev) => ({ ...prev, lastActiveMs: nowMs }));
    }
  }, [authReady, activeUid]);

  // Connect strictly to REAL CombatEngine events bridged onto gameEventBus
  useEffect(() => {
    const offReward = gameEventBus.on('battle:reward', (tick: CombatRewardTick) => {
      let grant: RewardGrant;
      let meta: { kill?: boolean; wave?: boolean; stage?: number } = {};

      if (tick.kind === 'kill') {
        grant = calculateKillReward({
          stage: tick.stage,
          isElite: Boolean(tick.isElite),
          isBoss: Boolean(tick.isBoss),
        });
        meta = { kill: true };
      } else if (tick.kind === 'wave_clear') {
        grant = calculateWaveClearReward(tick.stage, tick.wave);
        meta = { wave: true };
      } else {
        grant = calculateStageClearReward(tick.stage);
        meta = { stage: tick.stage };
      }

      setLastActiveGrant(grant);
      setIdleState((prev) => ({
        ...applyGrantToState(prev, grant, meta),
        lastActiveMs: Date.now(),
      }));
    });

    return () => {
      offReward();
    };
  }, []);

  // Periodic active heartbeat for both guest offline anchor & server idle clock
  useEffect(() => {
    const stamp = () => {
      setIdleState((prev) => ({ ...prev, lastActiveMs: Date.now() }));
      if (activeUid) {
        void pingServerIdleClock(activeUid);
      }
    };
    const timer = setInterval(stamp, HEARTBEAT_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stamp();
    };
    window.addEventListener('beforeunload', stamp);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', stamp);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [activeUid]);

  const claimOfflineReward = useCallback(async () => {
    const summary = pendingOfflineReward;
    if (!summary || claimLockRef.current) return false;

    // Preview simulations NEVER mutate player balances
    if (summary.isPreview) {
      setPendingOfflineReward(null);
      return true;
    }

    // Prevent duplicate claims locally
    if (stateRef.current.claimedWindowIds.includes(summary.claimId)) {
      setOfflineClaimError('duplicate');
      setPendingOfflineReward(null);
      return false;
    }

    claimLockRef.current = true;
    setIsClaimingOffline(true);
    setOfflineClaimError(null);

    try {
      // For authenticated players, confirm claim window via Firestore serverTimestamp()
      if (activeUid) {
        const res = await recordServerOfflineClaim(activeUid, summary.claimId);
        if (!res.ok) {
          setOfflineClaimError(res.reason ?? 'error');
          if (res.reason === 'duplicate') {
            setPendingOfflineReward(null);
          }
          return false;
        }
      }

      const grant: RewardGrant = {
        gold: summary.goldEarned,
        xp: summary.xpEarned,
        materials: summary.materials,
        items: summary.items,
      };

      setIdleState((prev) => {
        if (prev.claimedWindowIds.includes(summary.claimId)) return prev;
        const applied = applyGrantToState(prev, grant, {
          stage: summary.toStage > prev.highestStage ? summary.toStage : undefined,
        });
        return {
          ...applied,
          totalStagesCleared: applied.totalStagesCleared + summary.stagesCompleted,
          lastActiveMs: Date.now(),
          claimedWindowIds: [
            ...applied.claimedWindowIds,
            summary.claimId,
          ].slice(-DEFAULT_IDLE_CONFIG.maxClaimedWindowHistory),
        };
      });
      setPendingOfflineReward(null);
      return true;
    } finally {
      claimLockRef.current = false;
      setIsClaimingOffline(false);
    }
  }, [pendingOfflineReward, activeUid]);

  const dismissOfflineReward = useCallback(() => {
    setPendingOfflineReward(null);
    setOfflineClaimError(null);
  }, []);

  /**
   * Read-only Admin Preview simulator for testing short/long offline summaries
   * without granting any real currency, XP, or items.
   */
  const openOfflinePreview = useCallback((elapsedSeconds: number) => {
    const endMs = Date.now();
    const startMs = endMs - elapsedSeconds * 1000;
    const preview = calculateOfflineRewards({
      uid: 'preview',
      elapsedSeconds,
      stage: stateRef.current.highestStage,
      windowStartMs: startMs,
      windowEndMs: endMs,
      isPreview: true,
    });
    if (preview) {
      setOfflineClaimError(null);
      setPendingOfflineReward(preview);
    }
  }, []);

  const creditGold = useCallback((amount: number) => {
    const clean = Math.floor(amount);
    if (!Number.isFinite(clean) || clean <= 0) return false;
    const nextState: IdleProgressState = {
      ...stateRef.current,
      gold: Math.max(0, stateRef.current.gold + clean),
      lastActiveMs: Date.now(),
    };
    stateRef.current = nextState;
    setIdleState(nextState);
    return true;
  }, []);

  const spendGold = useCallback((amount: number) => {
    const clean = Math.floor(amount);
    if (!Number.isFinite(clean) || clean < 0) return false;
    if (clean === 0) return true;
    if (stateRef.current.gold < clean) return false;
    const nextState: IdleProgressState = {
      ...stateRef.current,
      gold: stateRef.current.gold - clean,
      lastActiveMs: Date.now(),
    };
    stateRef.current = nextState;
    setIdleState(nextState);
    return true;
  }, []);

  const creditXpAndGold = useCallback(
    (xpAmount: number, goldAmount: number, highestStage?: number) => {
      const cleanXp = Math.max(0, Math.floor(xpAmount));
      const cleanGold = Math.max(0, Math.floor(goldAmount));
      if (cleanXp <= 0 && cleanGold <= 0 && !highestStage) return;

      const prev = stateRef.current;
      const nextHeroXp = { ...prev.heroXp };
      if (cleanXp > 0) {
        for (const id of ALLOWED_HERO_IDS) {
          const current = nextHeroXp[id] ?? { level: 1, xp: 0 };
          nextHeroXp[id] = applyHeroXp(current, cleanXp).next;
        }
      }
      const nextState: IdleProgressState = {
        ...prev,
        gold: prev.gold + cleanGold,
        totalXpEarned: prev.totalXpEarned + cleanXp,
        heroXp: nextHeroXp,
        highestStage: highestStage ? Math.max(prev.highestStage, highestStage) : prev.highestStage,
        lastActiveMs: Date.now(),
      };
      stateRef.current = nextState;
      setIdleState(nextState);
    },
    [],
  );

  const rates = useMemo(
    () => estimateRatesPerMinute(idleState.highestStage, DEFAULT_IDLE_CONFIG.activeEfficiency),
    [idleState.highestStage],
  );
  const offlineRates = useMemo(
    () => estimateRatesPerMinute(idleState.highestStage, DEFAULT_IDLE_CONFIG.offlineEfficiency),
    [idleState.highestStage],
  );

  const value = useMemo<IdleContextValue>(
    () => ({
      idleState,
      lastActiveGrant,
      pendingOfflineReward,
      isClaimingOffline,
      offlineClaimError,
      serverClockVerified,
      activeGoldPerMin: rates.goldPerMin,
      activeXpPerMin: rates.xpPerMin,
      offlineGoldPerMin: offlineRates.goldPerMin,
      offlineEfficiencyPct: Math.round(DEFAULT_IDLE_CONFIG.offlineEfficiency * 100),
      maxOfflineHours: Math.round(DEFAULT_IDLE_CONFIG.maxOfflineSeconds / 3600),
      claimOfflineReward,
      dismissOfflineReward,
      openOfflinePreview,
      creditGold,
      spendGold,
      creditXpAndGold,
    }),
    [
      idleState,
      lastActiveGrant,
      pendingOfflineReward,
      isClaimingOffline,
      offlineClaimError,
      serverClockVerified,
      rates.goldPerMin,
      rates.xpPerMin,
      offlineRates.goldPerMin,
      claimOfflineReward,
      dismissOfflineReward,
      openOfflinePreview,
      creditGold,
      spendGold,
      creditXpAndGold,
    ],
  );

  return <IdleContext.Provider value={value}>{children}</IdleContext.Provider>;
}

export function useIdle(): IdleContextValue {
  const ctx = useContext(IdleContext);
  if (!ctx) {
    throw new Error('useIdle must be used inside IdleProvider');
  }
  return ctx;
}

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
import type { EncounterConfig } from '../../game/combat/types';
import { useAuth } from '../auth';
import { useIdle } from '../idle';
import { useInventory } from '../inventory';
import { getDungeonById } from '../dungeons/dungeonCatalog';
import {
  applyDungeonCompletionToState,
  buildDungeonEncounterConfig,
  canEnterDungeon,
  refreshDailyDungeonKeysIfNeeded,
} from '../dungeons/dungeonLogic';
import {
  applyTowerFloorClearToState,
  applyTowerMilestoneClaimToState,
  buildTowerEncounterConfig,
  canClaimTowerMilestone,
  getTowerFloorBlueprint,
} from '../tower/towerLogic';
import { runHeadlessCombatEncounter } from './encounterRunner';
import { recordEncounterReceiptToCloud } from './encounterReceiptService';
import { getRegionById } from './worldCatalog';
import {
  applyRegionStageClearToState,
  buildRegionEncounterConfig,
  computeRegionStageRewards,
  isRegionStageUnlocked,
} from './worldLogic';
import { createInitialWorldState, validateWorldState } from './worldPersistence';
import type {
  DungeonCompletionRecord,
  DungeonDifficulty,
  WorldEncounterSummary,
  WorldProgressionState,
} from './types';

const WORLD_STORAGE_PREFIX = 'ivyadventure_dil_world_v1_';

function getStorageKey(uid: string | null): string {
  return `${WORLD_STORAGE_PREFIX}${uid ?? 'guest'}`;
}

function loadLocalWorldState(uid: string | null): WorldProgressionState {
  if (typeof window === 'undefined') return createInitialWorldState();
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return createInitialWorldState();
    const parsed = JSON.parse(raw);
    return validateWorldState(parsed) ?? createInitialWorldState();
  } catch {
    return createInitialWorldState();
  }
}

function saveLocalWorldState(uid: string | null, state: WorldProgressionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
  } catch {
    // Ignore restricted iframe or quota errors
  }
}

function makeUniqueId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

interface WorldActionResponse {
  readonly ok: boolean;
  readonly reason?: string;
  readonly summary?: WorldEncounterSummary;
}

interface WorldContextValue {
  worldState: WorldProgressionState;
  lastOutcome: WorldEncounterSummary | null;
  dismissOutcome: () => void;
  challengeRegionStageQuick: (regionId: string, stageIndex: number) => WorldActionResponse;
  prepareRegionArenaEncounter: (regionId: string, stageIndex: number) => EncounterConfig | null;
  challengeDungeonQuick: (dungeonId: string, difficulty: DungeonDifficulty) => WorldActionResponse;
  prepareDungeonArenaEncounter: (
    dungeonId: string,
    difficulty: DungeonDifficulty,
  ) => { ok: true; config: EncounterConfig } | { ok: false; reason: string };
  challengeTowerFloorQuick: (floor?: number) => WorldActionResponse;
  prepareTowerArenaEncounter: (floor?: number) => EncounterConfig | null;
  claimTowerMilestone: (floor: number) => { ok: boolean; reason?: string; gems?: number; gold?: number };
}

const WorldContext = createContext<WorldContextValue | null>(null);

export function WorldProvider({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  const { creditXpAndGold } = useIdle();
  const { heroBonuses, addItemsBatch } = useInventory();
  const activeUid = user?.uid ?? null;

  const [worldState, setWorldState] = useState<WorldProgressionState>(() =>
    loadLocalWorldState(null),
  );
  const [lastOutcome, setLastOutcome] = useState<WorldEncounterSummary | null>(null);
  const stateRef = useRef<WorldProgressionState>(worldState);
  const loadedKeyRef = useRef<string | undefined>(undefined);
  const txLockRef = useRef(false);

  useEffect(() => {
    stateRef.current = worldState;
    saveLocalWorldState(activeUid, worldState);
  }, [worldState, activeUid]);

  // Hydrate per-UID world state once auth resolves
  useEffect(() => {
    if (!authReady) return;
    const key = activeUid ?? '__guest__';
    if (loadedKeyRef.current === key) return;
    loadedKeyRef.current = key;
    const loaded = loadLocalWorldState(activeUid);
    stateRef.current = loaded;
    setWorldState(loaded);
    setLastOutcome(null);
  }, [authReady, activeUid]);

  // Refresh daily dungeon keys automatically on UTC day rollover
  useEffect(() => {
    const timer = setInterval(() => {
      setWorldState((prev) => refreshDailyDungeonKeysIfNeeded(prev));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const finalizeEncounterOutcome = useCallback(
    (payload: {
      victory: boolean;
      mode: 'region_stage' | 'dungeon' | 'tower';
      regionId?: string;
      dungeonId?: string;
      difficulty?: string;
      towerFloor?: number;
      stage: number;
      elapsedSec: number;
      bossDefeated: boolean;
      damageStats: WorldEncounterSummary['damageStats'];
    }): WorldEncounterSummary => {
      let current = refreshDailyDungeonKeysIfNeeded(stateRef.current);
      let goldEarned = 0;
      let xpEarned = 0;
      let gemsEarned = 0;
      let itemsGranted: Array<{ itemId: string; quantity: number }> = [];
      let targetId = 'unknown';

      if (payload.mode === 'region_stage' && payload.regionId) {
        targetId = `${payload.regionId}_s${payload.stage}`;
        const region = getRegionById(payload.regionId);
        const stageDef = region?.stages.find((s) => s.stageIndex === payload.stage);
        if (payload.victory && region && stageDef) {
          const prevCleared = current.regionHighestStageCleared[region.id] ?? 0;
          const isFirstClear = stageDef.stageIndex > prevCleared;
          const rewards = computeRegionStageRewards(region, stageDef, isFirstClear);
          goldEarned = rewards.goldEarned;
          xpEarned = rewards.xpEarned;
          gemsEarned = rewards.gemsEarned;
          itemsGranted = rewards.itemsGranted;
          current = applyRegionStageClearToState(current, region.id, stageDef.stageIndex);
        }
      } else if (payload.mode === 'dungeon' && payload.dungeonId && payload.difficulty) {
        const diff = payload.difficulty as DungeonDifficulty;
        targetId = `${payload.dungeonId}_${diff}`;
        const dungeon = getDungeonById(payload.dungeonId);
        const spec = dungeon?.difficulties.find((d) => d.difficulty === diff);
        if (dungeon && spec) {
          if (payload.victory) {
            goldEarned = spec.goldReward;
            xpEarned = spec.xpReward;
            gemsEarned = spec.gemsReward;
            itemsGranted = spec.itemGrants.map((g) => ({ ...g }));
          }
          const rec: DungeonCompletionRecord = {
            id: makeUniqueId('dng_run'),
            dungeonId: dungeon.id,
            difficulty: diff,
            victory: payload.victory,
            elapsedSec: payload.elapsedSec,
            goldEarned,
            xpEarned,
            gemsEarned,
            itemsGranted,
            completedAtIso: new Date().toISOString(),
          };
          current = applyDungeonCompletionToState(current, rec);
        }
      } else if (payload.mode === 'tower') {
        const floor = payload.towerFloor ?? payload.stage;
        targetId = `tower_f${floor}`;
        const bp = getTowerFloorBlueprint(floor);
        if (payload.victory) {
          goldEarned = bp.goldReward;
          xpEarned = bp.xpReward;
          gemsEarned = bp.isBossFloor ? 12 : 3;
          itemsGranted = bp.isBossFloor
            ? [{ itemId: 'item_obsidian_shard', quantity: Math.max(2, Math.floor(floor / 3)) }]
            : [];
          current = applyTowerFloorClearToState(current, floor);
        }
      }

      if (gemsEarned > 0) {
        current = {
          ...current,
          bonusGems: current.bonusGems + gemsEarned,
        };
      }

      stateRef.current = current;
      setWorldState(current);

      if (payload.victory) {
        creditXpAndGold(xpEarned, goldEarned);
        if (itemsGranted.length > 0) {
          addItemsBatch(itemsGranted);
        }
      }

      const summary: WorldEncounterSummary = {
        id: makeUniqueId('enc'),
        victory: payload.victory,
        mode: payload.mode,
        regionId: payload.regionId,
        dungeonId: payload.dungeonId,
        difficulty: payload.difficulty,
        towerFloor: payload.towerFloor,
        stage: payload.stage,
        elapsedSec: payload.elapsedSec,
        bossDefeated: payload.bossDefeated,
        goldEarned,
        xpEarned,
        gemsEarned,
        itemsGranted,
        damageStats: payload.damageStats,
        recordedAtIso: new Date().toISOString(),
      };
      setLastOutcome(summary);

      if (activeUid) {
        void recordEncounterReceiptToCloud(activeUid, {
          receiptId: summary.id,
          mode: payload.mode,
          targetId,
          stageOrFloor: payload.towerFloor ?? payload.stage,
          victory: payload.victory,
          goldEarned,
          xpEarned,
          gemsEarned,
        });
      }

      return summary;
    },
    [activeUid, creditXpAndGold, addItemsBatch],
  );

  // Listen to live Phaser Arena encounters finishing
  useEffect(() => {
    const off = gameEventBus.on('battle:encounterResult', (ev) => {
      if (ev.mode === 'campaign') return;
      finalizeEncounterOutcome({
        victory: ev.victory,
        mode: ev.mode,
        regionId: ev.regionId,
        dungeonId: ev.dungeonId,
        difficulty: ev.difficulty,
        towerFloor: ev.towerFloor,
        stage: ev.stage,
        elapsedSec: ev.elapsedSec,
        bossDefeated: ev.bossDefeated,
        damageStats: ev.stats,
      });
    });
    return () => off();
  }, [finalizeEncounterOutcome]);

  const challengeRegionStageQuick = useCallback(
    (regionId: string, stageIndex: number): WorldActionResponse => {
      if (txLockRef.current) return { ok: false, reason: 'BUSY' };
      const current = refreshDailyDungeonKeysIfNeeded(stateRef.current);
      const region = getRegionById(regionId);
      if (!region) return { ok: false, reason: 'REGION_NOT_FOUND' };
      if (!isRegionStageUnlocked(region, stageIndex, current.regionHighestStageCleared)) {
        return { ok: false, reason: 'STAGE_LOCKED' };
      }
      const config = buildRegionEncounterConfig(regionId, stageIndex);
      if (!config) return { ok: false, reason: 'INVALID_STAGE' };

      txLockRef.current = true;
      try {
        const outcome = runHeadlessCombatEncounter(config, heroBonuses);
        const summary = finalizeEncounterOutcome({
          victory: outcome.victory,
          mode: 'region_stage',
          regionId,
          stage: stageIndex,
          elapsedSec: outcome.elapsedSec,
          bossDefeated: outcome.bossDefeated,
          damageStats: outcome.stats,
        });
        return { ok: true, summary };
      } finally {
        txLockRef.current = false;
      }
    },
    [heroBonuses, finalizeEncounterOutcome],
  );

  const prepareRegionArenaEncounter = useCallback(
    (regionId: string, stageIndex: number): EncounterConfig | null => {
      const current = refreshDailyDungeonKeysIfNeeded(stateRef.current);
      const region = getRegionById(regionId);
      if (!region) return null;
      if (!isRegionStageUnlocked(region, stageIndex, current.regionHighestStageCleared)) {
        return null;
      }
      return buildRegionEncounterConfig(regionId, stageIndex);
    },
    [],
  );

  const challengeDungeonQuick = useCallback(
    (dungeonId: string, difficulty: DungeonDifficulty): WorldActionResponse => {
      if (txLockRef.current) return { ok: false, reason: 'BUSY' };
      const current = refreshDailyDungeonKeysIfNeeded(stateRef.current);
      stateRef.current = current;
      const dungeon = getDungeonById(dungeonId);
      if (!dungeon) return { ok: false, reason: 'NOT_FOUND' };
      const gate = canEnterDungeon(dungeon, difficulty, current);
      if (!gate.allowed) return { ok: false, reason: gate.reason };

      const config = buildDungeonEncounterConfig(dungeonId, difficulty);
      if (!config) return { ok: false, reason: 'NOT_FOUND' };

      txLockRef.current = true;
      try {
        const outcome = runHeadlessCombatEncounter(config, heroBonuses);
        const summary = finalizeEncounterOutcome({
          victory: outcome.victory,
          mode: 'dungeon',
          dungeonId,
          difficulty,
          stage: config.stageNumber,
          elapsedSec: outcome.elapsedSec,
          bossDefeated: outcome.bossDefeated,
          damageStats: outcome.stats,
        });
        return { ok: true, summary };
      } finally {
        txLockRef.current = false;
      }
    },
    [heroBonuses, finalizeEncounterOutcome],
  );

  const prepareDungeonArenaEncounter = useCallback(
    (
      dungeonId: string,
      difficulty: DungeonDifficulty,
    ): { ok: true; config: EncounterConfig } | { ok: false; reason: string } => {
      const current = refreshDailyDungeonKeysIfNeeded(stateRef.current);
      stateRef.current = current;
      const dungeon = getDungeonById(dungeonId);
      if (!dungeon) return { ok: false, reason: 'NOT_FOUND' };
      const gate = canEnterDungeon(dungeon, difficulty, current);
      if (!gate.allowed) return { ok: false, reason: gate.reason ?? 'LOCKED' };
      const config = buildDungeonEncounterConfig(dungeonId, difficulty);
      if (!config) return { ok: false, reason: 'NOT_FOUND' };
      return { ok: true, config };
    },
    [],
  );

  const challengeTowerFloorQuick = useCallback(
    (requestedFloor?: number): WorldActionResponse => {
      if (txLockRef.current) return { ok: false, reason: 'BUSY' };
      const current = stateRef.current;
      const targetFloor = requestedFloor ?? current.towerHighestClearedFloor + 1;
      if (targetFloor > current.towerHighestClearedFloor + 1 || targetFloor < 1) {
        return { ok: false, reason: 'FLOOR_LOCKED' };
      }
      const config = buildTowerEncounterConfig(targetFloor);
      txLockRef.current = true;
      try {
        const outcome = runHeadlessCombatEncounter(config, heroBonuses);
        const summary = finalizeEncounterOutcome({
          victory: outcome.victory,
          mode: 'tower',
          towerFloor: targetFloor,
          stage: targetFloor,
          elapsedSec: outcome.elapsedSec,
          bossDefeated: outcome.bossDefeated,
          damageStats: outcome.stats,
        });
        return { ok: true, summary };
      } finally {
        txLockRef.current = false;
      }
    },
    [heroBonuses, finalizeEncounterOutcome],
  );

  const prepareTowerArenaEncounter = useCallback((requestedFloor?: number): EncounterConfig | null => {
    const current = stateRef.current;
    const targetFloor = requestedFloor ?? current.towerHighestClearedFloor + 1;
    if (targetFloor > current.towerHighestClearedFloor + 1 || targetFloor < 1) {
      return null;
    }
    return buildTowerEncounterConfig(targetFloor);
  }, []);

  const claimTowerMilestone = useCallback(
    (floor: number) => {
      if (txLockRef.current) return { ok: false, reason: 'BUSY' };
      const check = canClaimTowerMilestone(stateRef.current, floor);
      if (!check.ok) {
        return { ok: false, reason: check.reason };
      }
      txLockRef.current = true;
      try {
        const m = check.milestone;
        let next = applyTowerMilestoneClaimToState(stateRef.current, floor);
        next = {
          ...next,
          bonusGems: next.bonusGems + m.gemsReward,
        };
        stateRef.current = next;
        setWorldState(next);
        creditXpAndGold(0, m.goldReward);
        if (m.itemGrants.length > 0) {
          addItemsBatch(m.itemGrants);
        }
        if (activeUid) {
          void recordEncounterReceiptToCloud(activeUid, {
            receiptId: makeUniqueId(`tower_ms_${floor}`),
            mode: 'tower',
            targetId: `tower_milestone_${floor}`,
            stageOrFloor: floor,
            victory: true,
            goldEarned: m.goldReward,
            xpEarned: 0,
            gemsEarned: m.gemsReward,
          });
        }
        return { ok: true, gems: m.gemsReward, gold: m.goldReward };
      } finally {
        txLockRef.current = false;
      }
    },
    [activeUid, creditXpAndGold, addItemsBatch],
  );

  const dismissOutcome = useCallback(() => {
    setLastOutcome(null);
  }, []);

  const value = useMemo<WorldContextValue>(
    () => ({
      worldState,
      lastOutcome,
      dismissOutcome,
      challengeRegionStageQuick,
      prepareRegionArenaEncounter,
      challengeDungeonQuick,
      prepareDungeonArenaEncounter,
      challengeTowerFloorQuick,
      prepareTowerArenaEncounter,
      claimTowerMilestone,
    }),
    [
      worldState,
      lastOutcome,
      dismissOutcome,
      challengeRegionStageQuick,
      prepareRegionArenaEncounter,
      challengeDungeonQuick,
      prepareDungeonArenaEncounter,
      challengeTowerFloorQuick,
      prepareTowerArenaEncounter,
      claimTowerMilestone,
    ],
  );

  return <WorldContext.Provider value={value}>{children}</WorldContext.Provider>;
}

export function useWorld(): WorldContextValue {
  const ctx = useContext(WorldContext);
  if (!ctx) {
    throw new Error('useWorld must be used inside WorldProvider');
  }
  return ctx;
}

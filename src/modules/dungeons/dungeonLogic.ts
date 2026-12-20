import type { EncounterConfig } from '../../game/combat/types';
import { getHighestUnlockedRegionStageSum } from '../world/worldLogic';
import type { DungeonCompletionRecord, DungeonDifficulty, WorldProgressionState } from '../world/types';
import { DUNGEON_CATALOG, DUNGEON_MAX_DAILY_KEYS, getDungeonById } from './dungeonCatalog';
import type { DungeonDefinition } from './types';

export const DIFFICULTY_RANK: Record<DungeonDifficulty, number> = {
  normal: 1,
  hard: 2,
  nightmare: 3,
  abyssal: 4,
};

export function getUtcDateKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getMsUntilNextUtcReset(now: Date = new Date()): number {
  const nextMidnightUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  );
  return Math.max(0, nextMidnightUtc - now.getTime());
}

export function createInitialDungeonKeys(): Record<string, number> {
  const keys: Record<string, number> = {};
  for (const d of DUNGEON_CATALOG) {
    keys[d.id] = d.dailyAttempts;
  }
  return keys;
}

export function refreshDailyDungeonKeysIfNeeded(
  state: WorldProgressionState,
  now: Date = new Date(),
): WorldProgressionState {
  const todayUtc = getUtcDateKey(now);
  if (state.lastDailyResetUtcDate === todayUtc) {
    // Ensure any newly cataloged dungeon has keys populated
    let missing = false;
    for (const d of DUNGEON_CATALOG) {
      if (typeof state.dungeonKeys[d.id] !== 'number') {
        missing = true;
        break;
      }
    }
    if (!missing) return state;
    const nextKeys = { ...state.dungeonKeys };
    for (const d of DUNGEON_CATALOG) {
      if (typeof nextKeys[d.id] !== 'number') {
        nextKeys[d.id] = d.dailyAttempts;
      }
    }
    return { ...state, dungeonKeys: nextKeys };
  }

  return {
    ...state,
    dungeonKeys: createInitialDungeonKeys(),
    lastDailyResetUtcDate: todayUtc,
  };
}

export interface DungeonEntryCheck {
  readonly allowed: boolean;
  readonly reason?:
    | 'NOT_FOUND'
    | 'NO_KEYS_REMAINING'
    | 'PREVIOUS_DIFFICULTY_REQUIRED'
    | 'REGION_STAGE_REQUIRED';
  readonly requiredRegionStageSum?: number;
  readonly requiredDifficulty?: DungeonDifficulty;
}

export function canEnterDungeon(
  dungeon: DungeonDefinition,
  difficulty: DungeonDifficulty,
  state: WorldProgressionState,
): DungeonEntryCheck {
  const diffSpec = dungeon.difficulties.find((d) => d.difficulty === difficulty);
  if (!diffSpec) return { allowed: false, reason: 'NOT_FOUND' };

  const remainingKeys = state.dungeonKeys[dungeon.id] ?? DUNGEON_MAX_DAILY_KEYS;
  if (remainingKeys < diffSpec.keyCost) {
    return { allowed: false, reason: 'NO_KEYS_REMAINING' };
  }

  if (diffSpec.requiredClearedDifficulty) {
    const highestCleared = state.dungeonHighestDifficulty[dungeon.id] ?? null;
    if (
      !highestCleared ||
      DIFFICULTY_RANK[highestCleared] < DIFFICULTY_RANK[diffSpec.requiredClearedDifficulty]
    ) {
      return {
        allowed: false,
        reason: 'PREVIOUS_DIFFICULTY_REQUIRED',
        requiredDifficulty: diffSpec.requiredClearedDifficulty,
      };
    }
  }

  if (diffSpec.minHighestRegionStage && diffSpec.minHighestRegionStage > 0) {
    const clearedSum = getHighestUnlockedRegionStageSum(state.regionHighestStageCleared);
    if (clearedSum < diffSpec.minHighestRegionStage) {
      return {
        allowed: false,
        reason: 'REGION_STAGE_REQUIRED',
        requiredRegionStageSum: diffSpec.minHighestRegionStage,
      };
    }
  }

  return { allowed: true };
}

export function buildDungeonEncounterConfig(
  dungeonId: string,
  difficulty: DungeonDifficulty,
): EncounterConfig | null {
  const dungeon = getDungeonById(dungeonId);
  if (!dungeon) return null;
  const spec = dungeon.difficulties.find((d) => d.difficulty === difficulty);
  if (!spec) return null;

  return {
    mode: 'dungeon',
    dungeonId: dungeon.id,
    difficulty: spec.difficulty,
    biomeKey: dungeon.biomeKey,
    stageNumber: DIFFICULTY_RANK[spec.difficulty],
    monsterPool: dungeon.monsterPool,
    eliteMonsterId: dungeon.eliteMonsterId,
    bossId: dungeon.bossId,
    difficultyScale: spec.difficultyScale,
    wavesCount: 2,
    loopOnVictory: false,
  };
}

export function applyDungeonCompletionToState(
  state: WorldProgressionState,
  record: DungeonCompletionRecord,
): WorldProgressionState {
  const dungeon = getDungeonById(record.dungeonId);
  const spec = dungeon?.difficulties.find((d) => d.difficulty === record.difficulty);
  const keyCost = spec?.keyCost ?? 1;
  const prevKeys = state.dungeonKeys[record.dungeonId] ?? DUNGEON_MAX_DAILY_KEYS;

  // Keys are spent upon victory; on defeat, keys are preserved so progression never soft-locks unfairly
  const nextKeys = record.victory ? Math.max(0, prevKeys - keyCost) : prevKeys;

  const prevBest = state.dungeonHighestDifficulty[record.dungeonId] ?? null;
  const nextBest =
    record.victory && (!prevBest || DIFFICULTY_RANK[record.difficulty] > DIFFICULTY_RANK[prevBest])
      ? record.difficulty
      : prevBest;

  return {
    ...state,
    dungeonKeys: {
      ...state.dungeonKeys,
      [record.dungeonId]: nextKeys,
    },
    dungeonHighestDifficulty: {
      ...state.dungeonHighestDifficulty,
      [record.dungeonId]: nextBest,
    },
    dungeonHistory: [record, ...state.dungeonHistory].slice(0, 30),
    totalEncountersCompleted: state.totalEncountersCompleted + 1,
  };
}

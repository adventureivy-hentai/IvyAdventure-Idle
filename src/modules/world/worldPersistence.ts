import {
  createInitialDungeonKeys,
  getUtcDateKey,
  refreshDailyDungeonKeysIfNeeded,
} from '../dungeons/dungeonLogic';
import type { DungeonCompletionRecord, DungeonDifficulty, WorldProgressionState } from './types';

export function createInitialWorldState(now: Date = new Date()): WorldProgressionState {
  return {
    regionHighestStageCleared: {
      region_forgotten_forest: 0,
      region_cursed_kingdom: 0,
      region_abyssal_fortress: 0,
    },
    dungeonKeys: createInitialDungeonKeys(),
    lastDailyResetUtcDate: getUtcDateKey(now),
    dungeonHighestDifficulty: {},
    dungeonHistory: [],
    towerHighestClearedFloor: 0,
    towerClaimedMilestones: [],
    bonusGems: 0,
    totalEncountersCompleted: 0,
  };
}

export function validateWorldState(
  raw: unknown,
  now: Date = new Date(),
): WorldProgressionState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const base = createInitialWorldState(now);

  const regionHighestStageCleared: Record<string, number> = {
    ...base.regionHighestStageCleared,
  };
  if (obj.regionHighestStageCleared && typeof obj.regionHighestStageCleared === 'object') {
    for (const [k, v] of Object.entries(obj.regionHighestStageCleared as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        regionHighestStageCleared[k] = Math.min(20, Math.floor(v));
      }
    }
  }

  const dungeonKeys: Record<string, number> = { ...base.dungeonKeys };
  if (obj.dungeonKeys && typeof obj.dungeonKeys === 'object') {
    for (const [k, v] of Object.entries(obj.dungeonKeys as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        dungeonKeys[k] = Math.min(20, Math.floor(v));
      }
    }
  }

  const dungeonHighestDifficulty: Record<string, DungeonDifficulty | null> = {};
  if (obj.dungeonHighestDifficulty && typeof obj.dungeonHighestDifficulty === 'object') {
    for (const [k, v] of Object.entries(obj.dungeonHighestDifficulty as Record<string, unknown>)) {
      if (v === 'normal' || v === 'hard' || v === 'nightmare' || v === 'abyssal' || v === null) {
        dungeonHighestDifficulty[k] = v;
      }
    }
  }

  const dungeonHistory: DungeonCompletionRecord[] = Array.isArray(obj.dungeonHistory)
    ? (obj.dungeonHistory as DungeonCompletionRecord[])
        .filter(
          (r) =>
            r &&
            typeof r === 'object' &&
            typeof r.id === 'string' &&
            typeof r.dungeonId === 'string' &&
            typeof r.victory === 'boolean',
        )
        .slice(0, 30)
    : [];

  const towerHighestClearedFloor =
    typeof obj.towerHighestClearedFloor === 'number' &&
    Number.isFinite(obj.towerHighestClearedFloor) &&
    obj.towerHighestClearedFloor >= 0
      ? Math.floor(obj.towerHighestClearedFloor)
      : 0;

  const towerClaimedMilestones = Array.isArray(obj.towerClaimedMilestones)
    ? Array.from(
        new Set(
          obj.towerClaimedMilestones.filter(
            (n): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0,
          ),
        ),
      ).sort((a, b) => a - b)
    : [];

  const bonusGems =
    typeof obj.bonusGems === 'number' && Number.isFinite(obj.bonusGems) && obj.bonusGems >= 0
      ? Math.floor(obj.bonusGems)
      : 0;

  const totalEncountersCompleted =
    typeof obj.totalEncountersCompleted === 'number' &&
    Number.isFinite(obj.totalEncountersCompleted) &&
    obj.totalEncountersCompleted >= 0
      ? Math.floor(obj.totalEncountersCompleted)
      : 0;

  const lastDailyResetUtcDate =
    typeof obj.lastDailyResetUtcDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.lastDailyResetUtcDate)
      ? obj.lastDailyResetUtcDate
      : base.lastDailyResetUtcDate;

  return refreshDailyDungeonKeysIfNeeded(
    {
      regionHighestStageCleared,
      dungeonKeys,
      lastDailyResetUtcDate,
      dungeonHighestDifficulty,
      dungeonHistory,
      towerHighestClearedFloor,
      towerClaimedMilestones,
      bonusGems,
      totalEncountersCompleted,
    },
    now,
  );
}

import type { BiomeKey } from '../../game/battlefield/types';
import type { UnitDamageStats } from '../../game/combat/types';

export type RegionLocaleKey = 'forgottenForest' | 'cursedKingdom' | 'abyssalFortress';

export interface RegionUnlockCondition {
  readonly type: 'always' | 'clear_region_stage';
  readonly requiredRegionId?: string;
  readonly requiredStage?: number;
}

export interface RegionStageDefinition {
  readonly stageIndex: number; // 1..5 inside the region
  readonly globalStageNumber: number; // 1..15 display/scaling index
  readonly difficultyScale: number;
  readonly recommendedPower: number;
  readonly monsterPool: readonly string[];
  readonly eliteMonsterId: string;
  readonly bossId: string;
  readonly goldReward: number;
  readonly xpReward: number;
  readonly materialCount: number;
  readonly guaranteedGearItemId?: string;
}

export interface RegionDefinition {
  readonly id: string;
  readonly order: number;
  readonly biomeKey: BiomeKey;
  readonly localeKey: RegionLocaleKey;
  readonly accentHex: string;
  readonly mapPosition: { readonly xPct: number; readonly yPct: number };
  readonly recommendedPower: number;
  readonly unlockCondition: RegionUnlockCondition;
  readonly uniqueMaterialId: string;
  readonly monsterPool: readonly string[];
  readonly eliteMonsterId: string;
  readonly bossId: string;
  readonly equipmentDropIds: readonly string[];
  readonly stages: readonly RegionStageDefinition[];
}

export type DungeonDifficulty = 'normal' | 'hard' | 'nightmare' | 'abyssal';

export interface DungeonDifficultySpec {
  readonly difficulty: DungeonDifficulty;
  readonly difficultyScale: number;
  readonly recommendedPower: number;
  readonly keyCost: number;
  readonly requiredClearedDifficulty?: DungeonDifficulty;
  readonly minHighestRegionStage?: number;
  readonly goldReward: number;
  readonly xpReward: number;
  readonly gemsReward: number;
  readonly itemGrants: ReadonlyArray<{ readonly itemId: string; readonly quantity: number }>;
}

export interface DungeonCompletionRecord {
  readonly id: string;
  readonly dungeonId: string;
  readonly difficulty: DungeonDifficulty;
  readonly victory: boolean;
  readonly elapsedSec: number;
  readonly goldEarned: number;
  readonly xpEarned: number;
  readonly gemsEarned: number;
  readonly itemsGranted: ReadonlyArray<{ readonly itemId: string; readonly quantity: number }>;
  readonly completedAtIso: string;
}

export interface TowerMilestoneDefinition {
  readonly floor: number;
  readonly localeKey: string;
  readonly goldReward: number;
  readonly gemsReward: number;
  readonly itemGrants: ReadonlyArray<{ readonly itemId: string; readonly quantity: number }>;
}

export interface WorldProgressionState {
  readonly regionHighestStageCleared: Readonly<Record<string, number>>;
  readonly dungeonKeys: Readonly<Record<string, number>>;
  readonly lastDailyResetUtcDate: string;
  readonly dungeonHighestDifficulty: Readonly<Record<string, DungeonDifficulty | null>>;
  readonly dungeonHistory: readonly DungeonCompletionRecord[];
  readonly towerHighestClearedFloor: number;
  readonly towerClaimedMilestones: readonly number[];
  readonly bonusGems: number;
  readonly totalEncountersCompleted: number;
}

export interface WorldEncounterSummary {
  readonly id: string;
  readonly victory: boolean;
  readonly mode: 'region_stage' | 'dungeon' | 'tower';
  readonly regionId?: string;
  readonly dungeonId?: string;
  readonly difficulty?: string;
  readonly towerFloor?: number;
  readonly stage: number;
  readonly elapsedSec: number;
  readonly bossDefeated: boolean;
  readonly goldEarned: number;
  readonly xpEarned: number;
  readonly gemsEarned: number;
  readonly itemsGranted: ReadonlyArray<{ readonly itemId: string; readonly quantity: number }>;
  readonly damageStats: readonly UnitDamageStats[];
  readonly recordedAtIso: string;
}

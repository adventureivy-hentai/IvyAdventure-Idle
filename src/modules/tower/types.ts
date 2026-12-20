import type { BiomeKey } from '../../game/battlefield/types';
import type { TowerMilestoneDefinition } from '../world/types';

export interface TowerFloorBlueprint {
  readonly floor: number;
  readonly biomeKey: BiomeKey;
  readonly isBossFloor: boolean;
  readonly difficultyScale: number;
  readonly recommendedPower: number;
  readonly monsterPool: readonly string[];
  readonly eliteMonsterId: string;
  readonly bossId: string;
  readonly goldReward: number;
  readonly xpReward: number;
  readonly milestone?: TowerMilestoneDefinition;
}

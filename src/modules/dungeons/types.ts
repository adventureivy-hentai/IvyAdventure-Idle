import type { BiomeKey } from '../../game/battlefield/types';
import type { DungeonDifficulty, DungeonDifficultySpec } from '../world/types';

export type DungeonCategory =
  | 'gold'
  | 'experience'
  | 'equipment'
  | 'material'
  | 'relic'
  | 'elemental';

export interface DungeonDefinition {
  readonly id: string;
  readonly category: DungeonCategory;
  readonly localeKey:
    | 'goldDungeon'
    | 'experienceDungeon'
    | 'equipmentDungeon'
    | 'materialDungeon'
    | 'relicDungeon'
    | 'elementalDungeon';
  readonly biomeKey: BiomeKey;
  readonly accentHex: string;
  readonly bossId: string;
  readonly eliteMonsterId: string;
  readonly monsterPool: readonly string[];
  readonly dailyAttempts: number;
  readonly recommendedPower: number;
  readonly dropTableIds: readonly string[];
  readonly difficulties: readonly DungeonDifficultySpec[];
}

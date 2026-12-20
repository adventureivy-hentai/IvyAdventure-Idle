import type { BossId, DungeonId, ItemId } from '../../shared/ids';

export interface DungeonDefinition {
  readonly id: DungeonId;
  readonly bossId: BossId;
  readonly dailyAttempts: number;
  readonly recommendedPower: number;
  readonly dropTableIds: readonly ItemId[];
}

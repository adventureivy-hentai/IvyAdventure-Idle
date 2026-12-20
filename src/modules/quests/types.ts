import type { CurrencyId, ItemId, QuestId } from '../../shared/ids';

export type QuestCadence = 'daily' | 'weekly' | 'milestone' | 'event';

export interface QuestReward {
  readonly currencyId?: CurrencyId;
  readonly itemId?: ItemId;
  readonly amount: number;
}

export interface QuestDefinition {
  readonly id: QuestId;
  readonly cadence: QuestCadence;
  readonly targetCount: number;
  readonly rewards: readonly QuestReward[];
}

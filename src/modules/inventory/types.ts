import type { ItemId } from '../../shared/ids';
import type { Rarity } from '../../shared/types';

export type ItemCategory = 'material' | 'consumable' | 'currency_shard' | 'equipment' | 'relic';

export interface InventoryItemDefinition {
  readonly id: ItemId;
  readonly category: ItemCategory;
  readonly rarity: Rarity;
  readonly maxStack: number;
  readonly iconKey: string;
}

export interface InventoryStack {
  readonly itemId: ItemId;
  readonly quantity: number;
  readonly acquiredAt: string;
}

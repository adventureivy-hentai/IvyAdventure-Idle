import type { Rarity } from '../../shared/types';
import type { FullStatBundle, StatKey } from '../equipment/types';
import type { InventoryState } from '../inventory/types';

export type ForgeSection =
  | 'enhance'
  | 'craft'
  | 'fuse'
  | 'dismantle'
  | 'awaken'
  | 'attributes'
  | 'progression';

export type ForgeErrorCode =
  | 'ITEM_NOT_FOUND'
  | 'NOT_EQUIPPABLE'
  | 'ITEM_LOCKED'
  | 'ITEM_EQUIPPED'
  | 'QUEST_ITEM_PROTECTED'
  | 'MAX_ENHANCE_REACHED'
  | 'MAX_AWAKENING_REACHED'
  | 'MAX_BONUS_ATTRIBUTES_REACHED'
  | 'BONUS_ATTR_MAX_TIER'
  | 'INSUFFICIENT_GOLD'
  | 'INSUFFICIENT_MATERIALS'
  | 'INVENTORY_FULL'
  | 'RECIPE_NOT_FOUND'
  | 'RECIPE_LOCKED'
  | 'RECIPE_ALREADY_DISCOVERED'
  | 'FORGE_LEVEL_TOO_LOW'
  | 'INVALID_FUSION_PAIR'
  | 'INVALID_STAT'
  | 'INVALID_RECIPE'
  | 'TRANSACTION_IN_PROGRESS';

export interface ForgeIngredient {
  readonly itemId: string;
  readonly quantity: number;
}

export interface ForgeRecipe {
  readonly id: string;
  readonly localeKey?: string;
  readonly customName?: string;
  readonly outputItemId: string;
  readonly outputQuantity?: number;
  readonly targetRarity: Rarity;
  readonly ingredients: readonly ForgeIngredient[];
  readonly currencyId: string;
  readonly currencyCost: number;
  readonly requiredForgeLevel: number;
  readonly startsDiscovered?: boolean;
  readonly discoveryGoldCost?: number;
  readonly xpReward: number;
  readonly isCustom?: boolean;
  readonly createdBy?: string;
  readonly createdAt?: string;
}

export interface ForgeHistoryEntry {
  readonly id: string;
  readonly action: ForgeSection;
  readonly timestamp: string;
  readonly itemId: string;
  readonly itemNameFallback?: string;
  readonly detail: string;
  readonly goldDelta: number;
  readonly xpGained: number;
}

export interface ForgeProgressionState {
  readonly schemaVersion: 1;
  readonly forgeLevel: number;
  readonly forgeXp: number;
  readonly totalOperations: number;
  readonly discoveredRecipeIds: readonly string[];
  readonly customRecipes: readonly ForgeRecipe[];
  readonly history: readonly ForgeHistoryEntry[];
  readonly nextReceiptSeq: number;
  readonly updatedAt: string;
}

export interface ForgeReceiptPayload {
  readonly receiptId: string;
  readonly action: ForgeSection;
  readonly targetItemId: string;
  readonly targetInstanceId?: string;
  readonly goldDelta: number;
  readonly xpGained: number;
  readonly afterLevel: number;
}

export interface ForgeOperationResult<T = unknown> {
  readonly ok: boolean;
  readonly error?: ForgeErrorCode;
  readonly inventoryState: InventoryState;
  readonly forgeState: ForgeProgressionState;
  readonly goldDelta: number;
  readonly receipt?: ForgeReceiptPayload;
  readonly data?: T;
}

export interface ForgeStatPreview {
  readonly valid: boolean;
  readonly error?: ForgeErrorCode;
  readonly before: FullStatBundle;
  readonly after: FullStatBundle;
  readonly delta: FullStatBundle;
  readonly powerBefore: number;
  readonly powerAfter: number;
  readonly powerDelta: number;
  readonly goldCost: number;
  readonly goldReward: number;
  readonly materials: readonly ForgeIngredient[];
  readonly materialYield: readonly ForgeIngredient[];
  readonly discountPct: number;
  readonly requiresConfirmation: boolean;
  readonly xpGained: number;
  readonly resultingItemId: string;
  readonly resultingEnhancement?: number;
  readonly resultingAwakening?: number;
  readonly chosenStat?: StatKey;
}

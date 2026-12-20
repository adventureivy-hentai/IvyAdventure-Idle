import type { CurrencyId, ItemId, RecipeId } from '../../shared/ids';
import type { Rarity } from '../../shared/types';

export interface ForgeIngredient {
  readonly itemId: ItemId;
  readonly quantity: number;
}

export interface ForgeRecipe {
  readonly id: RecipeId;
  readonly outputItemId: ItemId;
  readonly targetRarity: Rarity;
  readonly ingredients: readonly ForgeIngredient[];
  readonly currencyId: CurrencyId;
  readonly currencyCost: number;
}

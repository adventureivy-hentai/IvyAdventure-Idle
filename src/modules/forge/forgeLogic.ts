import { EMPTY_FULL_STATS, STAT_KEYS, type FullStatBundle, type StatBundle, type StatKey } from '../equipment/types';
import {
  addItemToInventory,
  computeStatPower,
  consumeMaterials,
  countItemQuantity,
  getItemEffectiveStats,
} from '../inventory/inventoryLogic';
import { getItemDefinition, isEquippableItem, RARITY_RANK } from '../inventory/itemCatalog';
import type { InventoryState, OwnedItemInstance } from '../inventory/types';
import type { Rarity } from '../../shared/types';
import { FORGE_RECIPES, INITIAL_DISCOVERED_RECIPE_IDS } from './forgeRecipes';
import type {
  ForgeHistoryEntry,
  ForgeIngredient,
  ForgeOperationResult,
  ForgeProgressionState,
  ForgeReceiptPayload,
  ForgeRecipe,
  ForgeSection,
  ForgeStatPreview,
} from './types';

export const FORGE_SCHEMA_VERSION = 1 as const;
export const MAX_ENHANCEMENT_LEVEL = 15;
export const MAX_AWAKENING_LEVEL = 5;
export const MAX_BONUS_ATTRIBUTE_COUNT = 3;
export const MAX_BONUS_ATTRIBUTE_TIER = 3;
export const MAX_FORGE_HISTORY = 40;

/**
 * Deterministic promotion ladder for Equipment Fusion.
 * Higher-rarity targets retain enhancement/awakening bonuses; top-tier items
 * deterministically ascend +2 enhancement & +1 awakening without gambling.
 */
const FUSION_PROMOTION_MAP: Readonly<Record<string, string>> = {
  item_iron_blade: 'item_dusk_twinblades',
  item_dusk_twinblades: 'item_roseblade_greatsword',
  item_oak_buckler: 'item_nightward_aegis',
  item_twilight_lantern: 'item_astral_grimoire',
  item_tattered_hood: 'item_crimson_helm',
  item_crimson_helm: 'item_eclipse_crown',
  item_leather_grips: 'item_crimson_gauntlets',
  item_scout_greaves: 'item_astral_boots',
  item_nightward_cuirass: 'item_obsidian_plate',
  item_bronze_band: 'item_eclipse_signet',
  item_eclipse_signet: 'item_duskweaver_ring',
  item_rose_pendant: 'item_eclipse_collar',
  item_crimson_talisman: 'item_void_reliquary',
};

/**
 * Deterministic tier-1 bonus attribute increments per stat key.
 */
export const BONUS_ATTRIBUTE_STEP: Readonly<Record<StatKey, number>> = {
  hp: 45,
  attack: 12,
  defense: 9,
  critRate: 0.025,
  critDamage: 0.08,
  attackSpeed: 0.04,
  skillPower: 0.05,
  accuracy: 0.03,
  evasion: 0.03,
  healing: 0.05,
  elementalDamage: 0.05,
  resistance: 0.03,
};

export function createInitialForgeState(nowIso = new Date().toISOString()): ForgeProgressionState {
  return {
    schemaVersion: FORGE_SCHEMA_VERSION,
    forgeLevel: 1,
    forgeXp: 0,
    totalOperations: 0,
    discoveredRecipeIds: [...INITIAL_DISCOVERED_RECIPE_IDS],
    customRecipes: [],
    history: [],
    nextReceiptSeq: 1,
    updatedAt: nowIso,
  };
}

export function getXpForNextForgeLevel(level: number): number {
  const lvl = Math.max(1, Math.floor(level));
  return 100 + (lvl - 1) * 75;
}

/**
 * Blacksmith mastery grants up to 25% deterministic gold cost reduction on forge operations.
 */
export function getBlacksmithDiscountPct(forgeLevel: number): number {
  const lvl = Math.max(1, Math.floor(forgeLevel));
  return Math.min(25, (lvl - 1) * 2);
}

export function applyForgeDiscount(baseGold: number, forgeLevel: number): number {
  const clean = Math.max(0, Math.floor(baseGold));
  if (clean === 0) return 0;
  const pct = getBlacksmithDiscountPct(forgeLevel);
  return Math.max(1, Math.floor((clean * (100 - pct)) / 100));
}

function addForgeXp(
  state: ForgeProgressionState,
  xpGained: number,
  entry: Omit<ForgeHistoryEntry, 'id'>,
  nowIso: string,
): { nextForge: ForgeProgressionState; receiptSeq: number } {
  let level = Math.max(1, state.forgeLevel);
  let xp = Math.max(0, state.forgeXp) + Math.max(0, Math.floor(xpGained));
  while (xp >= getXpForNextForgeLevel(level) && level < 50) {
    xp -= getXpForNextForgeLevel(level);
    level += 1;
  }

  const seq = state.nextReceiptSeq;
  const historyItem: ForgeHistoryEntry = {
    ...entry,
    id: `fhist_${seq}_${entry.action}`,
  };

  return {
    receiptSeq: seq,
    nextForge: {
      ...state,
      forgeLevel: level,
      forgeXp: xp,
      totalOperations: state.totalOperations + 1,
      history: [historyItem, ...state.history].slice(0, MAX_FORGE_HISTORY),
      nextReceiptSeq: seq + 1,
      updatedAt: nowIso,
    },
  };
}

function computeStatDelta(before: FullStatBundle, after: FullStatBundle): FullStatBundle {
  const delta: FullStatBundle = { ...EMPTY_FULL_STATS };
  for (const key of STAT_KEYS) {
    const diff = after[key] - before[key];
    delta[key] =
      key === 'hp' || key === 'attack' || key === 'defense'
        ? Math.round(diff)
        : Math.round(diff * 1000) / 1000;
  }
  return delta;
}

export function getAllRecipes(forgeState: ForgeProgressionState): ForgeRecipe[] {
  const byId = new Map<string, ForgeRecipe>();
  for (const r of FORGE_RECIPES) byId.set(r.id, r);
  for (const r of forgeState.customRecipes) byId.set(r.id, r);
  return Array.from(byId.values());
}

export function isRecipeDiscovered(forgeState: ForgeProgressionState, recipe: ForgeRecipe): boolean {
  return Boolean(recipe.startsDiscovered) || Boolean(recipe.isCustom) || forgeState.discoveredRecipeIds.includes(recipe.id);
}

export function isValuableItem(item: OwnedItemInstance): boolean {
  const def = getItemDefinition(item.itemId);
  if (!def) return false;
  return (
    RARITY_RANK[def.rarity] >= RARITY_RANK.rare ||
    item.enhancementLevel >= 3 ||
    (item.awakeningLevel ?? 0) >= 1
  );
}

// ============================================================================
// COST & YIELD FORMULAS (100% deterministic, zero gambling)
// ============================================================================

export function getEnhanceRequirement(
  item: OwnedItemInstance,
  forgeLevel: number,
): { goldCost: number; materials: ForgeIngredient[]; xpGained: number } {
  const def = getItemDefinition(item.itemId);
  const rank = def ? RARITY_RANK[def.rarity] : 1;
  const nextLv = item.enhancementLevel + 1;
  const baseGold = 35 * rank + nextLv * (22 + rank * 6);
  const goldCost = applyForgeDiscount(baseGold, forgeLevel);
  const materials: ForgeIngredient[] = [
    { itemId: 'item_iron_whetstone', quantity: nextLv >= 8 ? 2 : 1 },
    { itemId: 'item_obsidian_shard', quantity: Math.max(1, Math.floor(nextLv / 3) + rank) },
  ];
  if (nextLv >= 10) {
    materials.push({ itemId: 'item_star_essence', quantity: 1 });
  }
  return { goldCost, materials, xpGained: 28 + nextLv * 5 };
}

export function getAwakenRequirement(
  item: OwnedItemInstance,
  forgeLevel: number,
): { goldCost: number; materials: ForgeIngredient[]; xpGained: number } {
  const def = getItemDefinition(item.itemId);
  const rank = def ? RARITY_RANK[def.rarity] : 1;
  const nextStar = (item.awakeningLevel ?? 0) + 1;
  const baseGold = 120 * rank + nextStar * 90;
  const goldCost = applyForgeDiscount(baseGold, forgeLevel);
  const materials: ForgeIngredient[] = [
    { itemId: 'item_rose_essence', quantity: 2 + nextStar },
    { itemId: 'item_star_essence', quantity: nextStar >= 3 ? 2 : 1 },
  ];
  if (nextStar >= 2) {
    materials.push({ itemId: 'item_void_dust', quantity: nextStar - 1 });
  }
  return { goldCost, materials, xpGained: 65 + nextStar * 25 };
}

export function getSubstatImbueRequirement(
  item: OwnedItemInstance,
  forgeLevel: number,
): { goldCost: number; materials: ForgeIngredient[]; xpGained: number } {
  const def = getItemDefinition(item.itemId);
  const rank = def ? RARITY_RANK[def.rarity] : 1;
  const existingCount = Object.keys(item.bonusAttributes ?? {}).length;
  const baseGold = 90 + rank * 35 + existingCount * 40;
  return {
    goldCost: applyForgeDiscount(baseGold, forgeLevel),
    materials: [
      { itemId: 'item_obsidian_shard', quantity: 3 + rank },
      { itemId: 'item_void_dust', quantity: 1 + (existingCount >= 2 ? 1 : 0) },
    ],
    xpGained: 50 + rank * 10,
  };
}

export function getFusionRequirement(
  primary: OwnedItemInstance,
  forgeLevel: number,
): { goldCost: number; materials: ForgeIngredient[]; xpGained: number } {
  const def = getItemDefinition(primary.itemId);
  const rank = def ? RARITY_RANK[def.rarity] : 1;
  const baseGold = 100 + rank * 65;
  const materials: ForgeIngredient[] = [
    { itemId: 'item_obsidian_shard', quantity: 3 + rank },
    { itemId: 'item_rose_essence', quantity: Math.max(1, rank) },
  ];
  if (rank >= 4) {
    materials.push({ itemId: 'item_void_dust', quantity: 2 });
  }
  return {
    goldCost: applyForgeDiscount(baseGold, forgeLevel),
    materials,
    xpGained: 75 + rank * 20,
  };
}

export function getDismantleYield(item: OwnedItemInstance): {
  goldReward: number;
  materials: ForgeIngredient[];
  xpGained: number;
} {
  const def = getItemDefinition(item.itemId);
  if (!def) return { goldReward: 0, materials: [], xpGained: 0 };
  const rank = RARITY_RANK[def.rarity];
  const qty = Math.max(1, item.quantity);
  const enhBonus = item.enhancementLevel * 12 + (item.awakeningLevel ?? 0) * 35;
  const goldReward = ((def.salvageGold ?? 15) + enhBonus) * qty;

  const materials: ForgeIngredient[] = [];
  if (isEquippableItem(def)) {
    materials.push({ itemId: 'item_obsidian_shard', quantity: (1 + rank + item.enhancementLevel) * qty });
    if (rank >= 2 || item.enhancementLevel >= 2) {
      materials.push({ itemId: 'item_rose_essence', quantity: Math.max(1, rank - 1) * qty });
    }
    if (rank >= 4) {
      materials.push({ itemId: 'item_void_dust', quantity: Math.max(1, rank - 3) * qty });
    }
    if (item.enhancementLevel >= 3) {
      materials.push({
        itemId: 'item_iron_whetstone',
        quantity: Math.max(1, Math.floor(item.enhancementLevel / 3)),
      });
    }
    if ((item.awakeningLevel ?? 0) >= 1) {
      materials.push({ itemId: 'item_star_essence', quantity: item.awakeningLevel ?? 1 });
    }
  } else {
    materials.push({ itemId: 'item_obsidian_shard', quantity: Math.max(1, Math.floor(rank / 2)) * qty });
  }

  return {
    goldReward,
    materials,
    xpGained: 18 + rank * 8 + item.enhancementLevel * 3,
  };
}

function makeReceipt(
  seq: number,
  action: ForgeSection,
  targetItemId: string,
  goldDelta: number,
  xpGained: number,
  afterLevel: number,
  targetInstanceId?: string,
): ForgeReceiptPayload {
  return {
    receiptId: `fr_${seq}_${action}_${Date.now().toString(36)}`,
    action,
    targetItemId,
    ...(targetInstanceId ? { targetInstanceId } : {}),
    goldDelta,
    xpGained,
    afterLevel,
  };
}

// ============================================================================
// PREVIEWS
// ============================================================================

export function previewEnhance(
  inv: InventoryState,
  forge: ForgeProgressionState,
  instanceId: string,
): ForgeStatPreview | null {
  const item = inv.items.find((i) => i.instanceId === instanceId);
  if (!item) return null;
  const def = getItemDefinition(item.itemId);
  if (!def || !isEquippableItem(def)) return null;

  const before = getItemEffectiveStats(item);
  const powerBefore = computeStatPower(before);
  const discountPct = getBlacksmithDiscountPct(forge.forgeLevel);
  const req = getEnhanceRequirement(item, forge.forgeLevel);

  if (item.enhancementLevel >= MAX_ENHANCEMENT_LEVEL) {
    return {
      valid: false,
      error: 'MAX_ENHANCE_REACHED',
      before,
      after: before,
      delta: { ...EMPTY_FULL_STATS },
      powerBefore,
      powerAfter: powerBefore,
      powerDelta: 0,
      goldCost: 0,
      goldReward: 0,
      materials: [],
      materialYield: [],
      discountPct,
      requiresConfirmation: false,
      xpGained: 0,
      resultingItemId: item.itemId,
      resultingEnhancement: item.enhancementLevel,
      resultingAwakening: item.awakeningLevel ?? 0,
    };
  }

  const nextItem: OwnedItemInstance = {
    ...item,
    enhancementLevel: item.enhancementLevel + 1,
  };
  const after = getItemEffectiveStats(nextItem);
  const powerAfter = computeStatPower(after);

  return {
    valid: true,
    before,
    after,
    delta: computeStatDelta(before, after),
    powerBefore,
    powerAfter,
    powerDelta: powerAfter - powerBefore,
    goldCost: req.goldCost,
    goldReward: 0,
    materials: req.materials,
    materialYield: [],
    discountPct,
    requiresConfirmation: false,
    xpGained: req.xpGained,
    resultingItemId: item.itemId,
    resultingEnhancement: nextItem.enhancementLevel,
    resultingAwakening: item.awakeningLevel ?? 0,
  };
}

export function previewAwaken(
  inv: InventoryState,
  forge: ForgeProgressionState,
  instanceId: string,
): ForgeStatPreview | null {
  const item = inv.items.find((i) => i.instanceId === instanceId);
  if (!item) return null;
  const def = getItemDefinition(item.itemId);
  if (!def || !isEquippableItem(def)) return null;

  const before = getItemEffectiveStats(item);
  const powerBefore = computeStatPower(before);
  const discountPct = getBlacksmithDiscountPct(forge.forgeLevel);
  const currentAwk = item.awakeningLevel ?? 0;

  if (currentAwk >= MAX_AWAKENING_LEVEL) {
    return {
      valid: false,
      error: 'MAX_AWAKENING_REACHED',
      before,
      after: before,
      delta: { ...EMPTY_FULL_STATS },
      powerBefore,
      powerAfter: powerBefore,
      powerDelta: 0,
      goldCost: 0,
      goldReward: 0,
      materials: [],
      materialYield: [],
      discountPct,
      requiresConfirmation: false,
      xpGained: 0,
      resultingItemId: item.itemId,
      resultingEnhancement: item.enhancementLevel,
      resultingAwakening: currentAwk,
    };
  }

  const req = getAwakenRequirement(item, forge.forgeLevel);
  const nextItem: OwnedItemInstance = { ...item, awakeningLevel: currentAwk + 1 };
  const after = getItemEffectiveStats(nextItem);
  const powerAfter = computeStatPower(after);

  return {
    valid: true,
    before,
    after,
    delta: computeStatDelta(before, after),
    powerBefore,
    powerAfter,
    powerDelta: powerAfter - powerBefore,
    goldCost: req.goldCost,
    goldReward: 0,
    materials: req.materials,
    materialYield: [],
    discountPct,
    requiresConfirmation: false,
    xpGained: req.xpGained,
    resultingItemId: item.itemId,
    resultingEnhancement: item.enhancementLevel,
    resultingAwakening: currentAwk + 1,
  };
}

export function previewImbueAttribute(
  inv: InventoryState,
  forge: ForgeProgressionState,
  instanceId: string,
  chosenStat: StatKey,
  replaceStat?: StatKey,
): ForgeStatPreview | null {
  const item = inv.items.find((i) => i.instanceId === instanceId);
  if (!item) return null;
  const def = getItemDefinition(item.itemId);
  if (!def || !isEquippableItem(def)) return null;

  const before = getItemEffectiveStats(item);
  const powerBefore = computeStatPower(before);
  const discountPct = getBlacksmithDiscountPct(forge.forgeLevel);
  const currentBonus: Partial<Record<StatKey, number>> = { ...(item.bonusAttributes ?? {}) };
  const existingKeys = Object.keys(currentBonus) as StatKey[];
  const step = BONUS_ATTRIBUTE_STEP[chosenStat];

  const isExisting = existingKeys.includes(chosenStat);
  if (isExisting) {
    const currentVal = currentBonus[chosenStat] ?? 0;
    const tier = Math.round(currentVal / step);
    if (tier >= MAX_BONUS_ATTRIBUTE_TIER) {
      return {
        valid: false,
        error: 'BONUS_ATTR_MAX_TIER',
        before,
        after: before,
        delta: { ...EMPTY_FULL_STATS },
        powerBefore,
        powerAfter: powerBefore,
        powerDelta: 0,
        goldCost: 0,
        goldReward: 0,
        materials: [],
        materialYield: [],
        discountPct,
        requiresConfirmation: false,
        xpGained: 0,
        resultingItemId: item.itemId,
        chosenStat,
      };
    }
    currentBonus[chosenStat] = Math.round((currentVal + step) * 1000) / 1000;
  } else {
    if (existingKeys.length >= MAX_BONUS_ATTRIBUTE_COUNT) {
      if (!replaceStat || !existingKeys.includes(replaceStat)) {
        return {
          valid: false,
          error: 'MAX_BONUS_ATTRIBUTES_REACHED',
          before,
          after: before,
          delta: { ...EMPTY_FULL_STATS },
          powerBefore,
          powerAfter: powerBefore,
          powerDelta: 0,
          goldCost: 0,
          goldReward: 0,
          materials: [],
          materialYield: [],
          discountPct,
          requiresConfirmation: false,
          xpGained: 0,
          resultingItemId: item.itemId,
          chosenStat,
        };
      }
      delete currentBonus[replaceStat];
    }
    currentBonus[chosenStat] = step;
  }

  const req = getSubstatImbueRequirement(item, forge.forgeLevel);
  const afterItem: OwnedItemInstance = { ...item, bonusAttributes: currentBonus };
  const after = getItemEffectiveStats(afterItem);
  const powerAfter = computeStatPower(after);

  return {
    valid: true,
    before,
    after,
    delta: computeStatDelta(before, after),
    powerBefore,
    powerAfter,
    powerDelta: powerAfter - powerBefore,
    goldCost: req.goldCost,
    goldReward: 0,
    materials: req.materials,
    materialYield: [],
    discountPct,
    requiresConfirmation: Boolean(replaceStat),
    xpGained: req.xpGained,
    resultingItemId: item.itemId,
    resultingEnhancement: item.enhancementLevel,
    resultingAwakening: item.awakeningLevel ?? 0,
    chosenStat,
  };
}

export function previewCraft(
  forge: ForgeProgressionState,
  recipe: ForgeRecipe,
): ForgeStatPreview {
  const discountPct = getBlacksmithDiscountPct(forge.forgeLevel);
  const goldCost = applyForgeDiscount(recipe.currencyCost, forge.forgeLevel);
  const previewInstance: OwnedItemInstance = {
    instanceId: 'preview',
    itemId: recipe.outputItemId,
    quantity: recipe.outputQuantity ?? 1,
    enhancementLevel: 0,
    locked: false,
    equippedBy: null,
    equippedSlot: null,
    acquiredAt: '',
  };
  const after = getItemEffectiveStats(previewInstance);
  const powerAfter = computeStatPower(after);

  return {
    valid: true,
    before: { ...EMPTY_FULL_STATS },
    after,
    delta: after,
    powerBefore: 0,
    powerAfter,
    powerDelta: powerAfter,
    goldCost,
    goldReward: 0,
    materials: recipe.ingredients,
    materialYield: [],
    discountPct,
    requiresConfirmation: false,
    xpGained: recipe.xpReward,
    resultingItemId: recipe.outputItemId,
  };
}

function buildFusionResult(
  primary: OwnedItemInstance,
  sacrifice: OwnedItemInstance,
): {
  outputItemId: string;
  enhancementLevel: number;
  awakeningLevel: number;
  bonusAttributes?: StatBundle;
} {
  const promotedId = FUSION_PROMOTION_MAP[primary.itemId];
  const sameTier = !promotedId;
  const outputItemId = promotedId ?? primary.itemId;
  const baseEnh = Math.max(primary.enhancementLevel, sacrifice.enhancementLevel);
  const enhancementLevel = Math.min(
    MAX_ENHANCEMENT_LEVEL,
    baseEnh + (sameTier ? 2 : 1),
  );
  const baseAwk = Math.max(primary.awakeningLevel ?? 0, sacrifice.awakeningLevel ?? 0);
  const awakeningLevel = Math.min(MAX_AWAKENING_LEVEL, baseAwk + 1);

  const mergedBonus: Partial<Record<StatKey, number>> = {
    ...(sacrifice.bonusAttributes ?? {}),
    ...(primary.bonusAttributes ?? {}),
  };

  return {
    outputItemId,
    enhancementLevel,
    awakeningLevel,
    ...(Object.keys(mergedBonus).length > 0 ? { bonusAttributes: mergedBonus } : {}),
  };
}

export function previewFuse(
  inv: InventoryState,
  forge: ForgeProgressionState,
  primaryId: string,
  sacrificeId: string,
): ForgeStatPreview | null {
  const primary = inv.items.find((i) => i.instanceId === primaryId);
  const sacrifice = inv.items.find((i) => i.instanceId === sacrificeId);
  if (!primary || !sacrifice) return null;

  const before = getItemEffectiveStats(primary);
  const powerBefore = computeStatPower(before);
  const discountPct = getBlacksmithDiscountPct(forge.forgeLevel);
  const req = getFusionRequirement(primary, forge.forgeLevel);
  const built = buildFusionResult(primary, sacrifice);

  const afterInstance: OwnedItemInstance = {
    instanceId: 'preview_fuse',
    itemId: built.outputItemId,
    quantity: 1,
    enhancementLevel: built.enhancementLevel,
    awakeningLevel: built.awakeningLevel,
    bonusAttributes: built.bonusAttributes,
    locked: false,
    equippedBy: null,
    equippedSlot: null,
    acquiredAt: '',
  };
  const after = getItemEffectiveStats(afterInstance);
  const powerAfter = computeStatPower(after);

  return {
    valid: primaryId !== sacrificeId && primary.itemId === sacrifice.itemId,
    error:
      primaryId === sacrificeId || primary.itemId !== sacrifice.itemId
        ? 'INVALID_FUSION_PAIR'
        : undefined,
    before,
    after,
    delta: computeStatDelta(before, after),
    powerBefore,
    powerAfter,
    powerDelta: powerAfter - powerBefore,
    goldCost: req.goldCost,
    goldReward: 0,
    materials: req.materials,
    materialYield: [],
    discountPct,
    requiresConfirmation: true,
    xpGained: req.xpGained,
    resultingItemId: built.outputItemId,
    resultingEnhancement: built.enhancementLevel,
    resultingAwakening: built.awakeningLevel,
  };
}

export function previewDismantle(
  inv: InventoryState,
  instanceId: string,
): ForgeStatPreview | null {
  const item = inv.items.find((i) => i.instanceId === instanceId);
  if (!item) return null;
  const before = getItemEffectiveStats(item);
  const powerBefore = computeStatPower(before);
  const yld = getDismantleYield(item);

  return {
    valid: !item.locked && item.equippedBy === null,
    error: item.locked ? 'ITEM_LOCKED' : item.equippedBy ? 'ITEM_EQUIPPED' : undefined,
    before,
    after: { ...EMPTY_FULL_STATS },
    delta: computeStatDelta(before, EMPTY_FULL_STATS),
    powerBefore,
    powerAfter: 0,
    powerDelta: -powerBefore,
    goldCost: 0,
    goldReward: yld.goldReward,
    materials: [],
    materialYield: yld.materials,
    discountPct: 0,
    requiresConfirmation: isValuableItem(item),
    xpGained: yld.xpGained,
    resultingItemId: item.itemId,
  };
}

// ============================================================================
// CORE FORGE OPERATIONS (pure, atomic, anti-duplication, anti-negative-gold)
// ============================================================================

export function enhanceEquipment(
  inv: InventoryState,
  forge: ForgeProgressionState,
  availableGold: number,
  instanceId: string,
  nowIso = new Date().toISOString(),
): ForgeOperationResult<{ newLevel: number }> {
  const idx = inv.items.findIndex((i) => i.instanceId === instanceId);
  if (idx === -1) {
    return { ok: false, error: 'ITEM_NOT_FOUND', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  const item = inv.items[idx];
  const def = getItemDefinition(item.itemId);
  if (!def || !isEquippableItem(def)) {
    return { ok: false, error: 'NOT_EQUIPPABLE', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (item.enhancementLevel >= MAX_ENHANCEMENT_LEVEL) {
    return { ok: false, error: 'MAX_ENHANCE_REACHED', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const req = getEnhanceRequirement(item, forge.forgeLevel);
  if (availableGold < req.goldCost) {
    return { ok: false, error: 'INSUFFICIENT_GOLD', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const matRes = consumeMaterials(inv, req.materials, nowIso);
  if (!matRes.ok) {
    return { ok: false, error: 'INSUFFICIENT_MATERIALS', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const nextLevel = item.enhancementLevel + 1;
  const nextItems = matRes.state.items.map((it) =>
    it.instanceId === instanceId ? { ...it, enhancementLevel: nextLevel } : it,
  );
  const nextInv: InventoryState = {
    ...matRes.state,
    items: nextItems,
    updatedAt: nowIso,
  };

  const { nextForge, receiptSeq } = addForgeXp(
    forge,
    req.xpGained,
    {
      action: 'enhance',
      timestamp: nowIso,
      itemId: item.itemId,
      detail: `+${item.enhancementLevel} -> +${nextLevel}`,
      goldDelta: -req.goldCost,
      xpGained: req.xpGained,
    },
    nowIso,
  );

  return {
    ok: true,
    inventoryState: nextInv,
    forgeState: nextForge,
    goldDelta: -req.goldCost,
    receipt: makeReceipt(receiptSeq, 'enhance', item.itemId, -req.goldCost, req.xpGained, nextForge.forgeLevel, instanceId),
    data: { newLevel: nextLevel },
  };
}

export function craftFromRecipe(
  inv: InventoryState,
  forge: ForgeProgressionState,
  recipeId: string,
  availableGold: number,
  nowIso = new Date().toISOString(),
): ForgeOperationResult<OwnedItemInstance> {
  const recipe = getAllRecipes(forge).find((r) => r.id === recipeId);
  if (!recipe) {
    return { ok: false, error: 'RECIPE_NOT_FOUND', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (!isRecipeDiscovered(forge, recipe)) {
    return { ok: false, error: 'RECIPE_LOCKED', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (forge.forgeLevel < recipe.requiredForgeLevel) {
    return { ok: false, error: 'FORGE_LEVEL_TOO_LOW', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const goldCost = applyForgeDiscount(recipe.currencyCost, forge.forgeLevel);
  if (availableGold < goldCost) {
    return { ok: false, error: 'INSUFFICIENT_GOLD', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  // Verify ingredients before touching inventory
  const matRes = consumeMaterials(inv, recipe.ingredients, nowIso);
  if (!matRes.ok) {
    return { ok: false, error: 'INSUFFICIENT_MATERIALS', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const addRes = addItemToInventory(
    matRes.state,
    recipe.outputItemId,
    recipe.outputQuantity ?? 1,
    { nowIso },
  );
  if (!addRes.ok || !addRes.data) {
    // Rollback to original inventory automatically since matRes.state was not committed
    return {
      ok: false,
      error: addRes.error === 'INVENTORY_FULL' ? 'INVENTORY_FULL' : 'ITEM_NOT_FOUND',
      inventoryState: inv,
      forgeState: forge,
      goldDelta: 0,
    };
  }

  const { nextForge, receiptSeq } = addForgeXp(
    forge,
    recipe.xpReward,
    {
      action: 'craft',
      timestamp: nowIso,
      itemId: recipe.outputItemId,
      itemNameFallback: recipe.customName,
      detail: `x${recipe.outputQuantity ?? 1}`,
      goldDelta: -goldCost,
      xpGained: recipe.xpReward,
    },
    nowIso,
  );

  return {
    ok: true,
    inventoryState: addRes.state,
    forgeState: nextForge,
    goldDelta: -goldCost,
    receipt: makeReceipt(
      receiptSeq,
      'craft',
      recipe.outputItemId,
      -goldCost,
      recipe.xpReward,
      nextForge.forgeLevel,
      addRes.data.instanceId,
    ),
    data: addRes.data,
  };
}

export function fuseEquipment(
  inv: InventoryState,
  forge: ForgeProgressionState,
  availableGold: number,
  primaryId: string,
  sacrificeId: string,
  nowIso = new Date().toISOString(),
): ForgeOperationResult<OwnedItemInstance> {
  if (!primaryId || !sacrificeId || primaryId === sacrificeId) {
    return { ok: false, error: 'INVALID_FUSION_PAIR', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const primary = inv.items.find((i) => i.instanceId === primaryId);
  const sacrifice = inv.items.find((i) => i.instanceId === sacrificeId);
  if (!primary || !sacrifice) {
    return { ok: false, error: 'ITEM_NOT_FOUND', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (primary.locked || sacrifice.locked) {
    return { ok: false, error: 'ITEM_LOCKED', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (primary.equippedBy !== null || sacrifice.equippedBy !== null) {
    return { ok: false, error: 'ITEM_EQUIPPED', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const def = getItemDefinition(primary.itemId);
  if (!def || !isEquippableItem(def)) {
    return { ok: false, error: 'NOT_EQUIPPABLE', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (primary.itemId !== sacrifice.itemId) {
    return { ok: false, error: 'INVALID_FUSION_PAIR', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const req = getFusionRequirement(primary, forge.forgeLevel);
  if (availableGold < req.goldCost) {
    return { ok: false, error: 'INSUFFICIENT_GOLD', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const matRes = consumeMaterials(inv, req.materials, nowIso);
  if (!matRes.ok) {
    return { ok: false, error: 'INSUFFICIENT_MATERIALS', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  // Remove BOTH source instances atomically (no duplication)
  const strippedInv: InventoryState = {
    ...matRes.state,
    items: matRes.state.items.filter(
      (i) => i.instanceId !== primaryId && i.instanceId !== sacrificeId,
    ),
    updatedAt: nowIso,
  };

  const built = buildFusionResult(primary, sacrifice);
  const addRes = addItemToInventory(strippedInv, built.outputItemId, 1, {
    nowIso,
    enhancementLevel: built.enhancementLevel,
    awakeningLevel: built.awakeningLevel,
    bonusAttributes: built.bonusAttributes,
  });
  if (!addRes.ok || !addRes.data) {
    return { ok: false, error: 'INVENTORY_FULL', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const { nextForge, receiptSeq } = addForgeXp(
    forge,
    req.xpGained,
    {
      action: 'fuse',
      timestamp: nowIso,
      itemId: built.outputItemId,
      detail: `+${built.enhancementLevel} / ${built.awakeningLevel}★`,
      goldDelta: -req.goldCost,
      xpGained: req.xpGained,
    },
    nowIso,
  );

  return {
    ok: true,
    inventoryState: addRes.state,
    forgeState: nextForge,
    goldDelta: -req.goldCost,
    receipt: makeReceipt(
      receiptSeq,
      'fuse',
      built.outputItemId,
      -req.goldCost,
      req.xpGained,
      nextForge.forgeLevel,
      addRes.data.instanceId,
    ),
    data: addRes.data,
  };
}

export function dismantleEquipment(
  inv: InventoryState,
  forge: ForgeProgressionState,
  instanceId: string,
  nowIso = new Date().toISOString(),
): ForgeOperationResult<{ goldReward: number; materials: ForgeIngredient[] }> {
  const item = inv.items.find((i) => i.instanceId === instanceId);
  if (!item) {
    return { ok: false, error: 'ITEM_NOT_FOUND', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (item.locked) {
    return { ok: false, error: 'ITEM_LOCKED', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (item.equippedBy !== null) {
    return { ok: false, error: 'ITEM_EQUIPPED', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  const def = getItemDefinition(item.itemId);
  if (!def) {
    return { ok: false, error: 'ITEM_NOT_FOUND', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (def.type === 'quest_item') {
    return { ok: false, error: 'QUEST_ITEM_PROTECTED', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const yld = getDismantleYield(item);
  let nextInv: InventoryState = {
    ...inv,
    items: inv.items.filter((i) => i.instanceId !== instanceId),
    updatedAt: nowIso,
  };

  for (const mat of yld.materials) {
    const addRes = addItemToInventory(nextInv, mat.itemId, mat.quantity, { nowIso });
    if (!addRes.ok) {
      return { ok: false, error: 'INVENTORY_FULL', inventoryState: inv, forgeState: forge, goldDelta: 0 };
    }
    nextInv = addRes.state;
  }

  const { nextForge, receiptSeq } = addForgeXp(
    forge,
    yld.xpGained,
    {
      action: 'dismantle',
      timestamp: nowIso,
      itemId: item.itemId,
      detail: `+${yld.goldReward}g`,
      goldDelta: yld.goldReward,
      xpGained: yld.xpGained,
    },
    nowIso,
  );

  return {
    ok: true,
    inventoryState: nextInv,
    forgeState: nextForge,
    goldDelta: yld.goldReward,
    receipt: makeReceipt(receiptSeq, 'dismantle', item.itemId, yld.goldReward, yld.xpGained, nextForge.forgeLevel),
    data: { goldReward: yld.goldReward, materials: yld.materials },
  };
}

export function awakenEquipment(
  inv: InventoryState,
  forge: ForgeProgressionState,
  availableGold: number,
  instanceId: string,
  nowIso = new Date().toISOString(),
): ForgeOperationResult<{ newStars: number }> {
  const item = inv.items.find((i) => i.instanceId === instanceId);
  if (!item) {
    return { ok: false, error: 'ITEM_NOT_FOUND', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  const def = getItemDefinition(item.itemId);
  if (!def || !isEquippableItem(def)) {
    return { ok: false, error: 'NOT_EQUIPPABLE', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const currentStars = item.awakeningLevel ?? 0;
  if (currentStars >= MAX_AWAKENING_LEVEL) {
    return { ok: false, error: 'MAX_AWAKENING_REACHED', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const req = getAwakenRequirement(item, forge.forgeLevel);
  if (availableGold < req.goldCost) {
    return { ok: false, error: 'INSUFFICIENT_GOLD', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const matRes = consumeMaterials(inv, req.materials, nowIso);
  if (!matRes.ok) {
    return { ok: false, error: 'INSUFFICIENT_MATERIALS', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const nextStars = currentStars + 1;
  const nextInv: InventoryState = {
    ...matRes.state,
    items: matRes.state.items.map((it) =>
      it.instanceId === instanceId ? { ...it, awakeningLevel: nextStars } : it,
    ),
    updatedAt: nowIso,
  };

  const { nextForge, receiptSeq } = addForgeXp(
    forge,
    req.xpGained,
    {
      action: 'awaken',
      timestamp: nowIso,
      itemId: item.itemId,
      detail: `${currentStars}★ -> ${nextStars}★`,
      goldDelta: -req.goldCost,
      xpGained: req.xpGained,
    },
    nowIso,
  );

  return {
    ok: true,
    inventoryState: nextInv,
    forgeState: nextForge,
    goldDelta: -req.goldCost,
    receipt: makeReceipt(receiptSeq, 'awaken', item.itemId, -req.goldCost, req.xpGained, nextForge.forgeLevel, instanceId),
    data: { newStars: nextStars },
  };
}

export function imbueAdditionalAttribute(
  inv: InventoryState,
  forge: ForgeProgressionState,
  availableGold: number,
  instanceId: string,
  chosenStat: StatKey,
  replaceStat?: StatKey,
  nowIso = new Date().toISOString(),
): ForgeOperationResult<{ bonusAttributes: StatBundle }> {
  if (!STAT_KEYS.includes(chosenStat)) {
    return { ok: false, error: 'INVALID_STAT', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  const item = inv.items.find((i) => i.instanceId === instanceId);
  if (!item) {
    return { ok: false, error: 'ITEM_NOT_FOUND', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  const def = getItemDefinition(item.itemId);
  if (!def || !isEquippableItem(def)) {
    return { ok: false, error: 'NOT_EQUIPPABLE', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const prev = previewImbueAttribute(inv, forge, instanceId, chosenStat, replaceStat);
  if (!prev || !prev.valid) {
    return {
      ok: false,
      error: prev?.error ?? 'INVALID_STAT',
      inventoryState: inv,
      forgeState: forge,
      goldDelta: 0,
    };
  }

  if (availableGold < prev.goldCost) {
    return { ok: false, error: 'INSUFFICIENT_GOLD', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const matRes = consumeMaterials(inv, prev.materials, nowIso);
  if (!matRes.ok) {
    return { ok: false, error: 'INSUFFICIENT_MATERIALS', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const nextBonus: Partial<Record<StatKey, number>> = { ...(item.bonusAttributes ?? {}) };
  const step = BONUS_ATTRIBUTE_STEP[chosenStat];
  if (typeof nextBonus[chosenStat] === 'number') {
    nextBonus[chosenStat] = Math.round(((nextBonus[chosenStat] ?? 0) + step) * 1000) / 1000;
  } else {
    if (Object.keys(nextBonus).length >= MAX_BONUS_ATTRIBUTE_COUNT && replaceStat) {
      delete nextBonus[replaceStat];
    }
    nextBonus[chosenStat] = step;
  }

  const nextInv: InventoryState = {
    ...matRes.state,
    items: matRes.state.items.map((it) =>
      it.instanceId === instanceId ? { ...it, bonusAttributes: nextBonus } : it,
    ),
    updatedAt: nowIso,
  };

  const { nextForge, receiptSeq } = addForgeXp(
    forge,
    prev.xpGained,
    {
      action: 'attributes',
      timestamp: nowIso,
      itemId: item.itemId,
      detail: `+${chosenStat}`,
      goldDelta: -prev.goldCost,
      xpGained: prev.xpGained,
    },
    nowIso,
  );

  return {
    ok: true,
    inventoryState: nextInv,
    forgeState: nextForge,
    goldDelta: -prev.goldCost,
    receipt: makeReceipt(receiptSeq, 'attributes', item.itemId, -prev.goldCost, prev.xpGained, nextForge.forgeLevel, instanceId),
    data: { bonusAttributes: nextBonus },
  };
}

export function discoverRecipe(
  inv: InventoryState,
  forge: ForgeProgressionState,
  recipeId: string,
  availableGold: number,
  nowIso = new Date().toISOString(),
): ForgeOperationResult<{ recipeId: string }> {
  const recipe = getAllRecipes(forge).find((r) => r.id === recipeId);
  if (!recipe) {
    return { ok: false, error: 'RECIPE_NOT_FOUND', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (isRecipeDiscovered(forge, recipe)) {
    return { ok: false, error: 'RECIPE_ALREADY_DISCOVERED', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }
  if (forge.forgeLevel < recipe.requiredForgeLevel) {
    return { ok: false, error: 'FORGE_LEVEL_TOO_LOW', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const goldCost = applyForgeDiscount(recipe.discoveryGoldCost ?? 80, forge.forgeLevel);
  if (availableGold < goldCost) {
    return { ok: false, error: 'INSUFFICIENT_GOLD', inventoryState: inv, forgeState: forge, goldDelta: 0 };
  }

  const { nextForge, receiptSeq } = addForgeXp(
    {
      ...forge,
      discoveredRecipeIds: [...forge.discoveredRecipeIds, recipeId],
    },
    45,
    {
      action: 'progression',
      timestamp: nowIso,
      itemId: recipe.outputItemId,
      itemNameFallback: recipe.customName,
      detail: `Unlocked ${recipe.id}`,
      goldDelta: -goldCost,
      xpGained: 45,
    },
    nowIso,
  );

  return {
    ok: true,
    inventoryState: inv,
    forgeState: nextForge,
    goldDelta: -goldCost,
    receipt: makeReceipt(receiptSeq, 'progression', recipe.outputItemId, -goldCost, 45, nextForge.forgeLevel),
    data: { recipeId },
  };
}

export function validateForgeRecipe(raw: unknown): ForgeRecipe | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || r.id.trim().length < 3 || r.id.length > 64) return null;
  if (typeof r.outputItemId !== 'string' || !getItemDefinition(r.outputItemId)) return null;
  const def = getItemDefinition(r.outputItemId)!;
  if (!Array.isArray(r.ingredients) || r.ingredients.length === 0 || r.ingredients.length > 6) {
    return null;
  }
  const ingredients: ForgeIngredient[] = [];
  for (const ing of r.ingredients) {
    if (!ing || typeof ing !== 'object') return null;
    const g = ing as Record<string, unknown>;
    if (typeof g.itemId !== 'string' || !getItemDefinition(g.itemId)) return null;
    if (typeof g.quantity !== 'number' || !Number.isFinite(g.quantity) || g.quantity < 1) return null;
    ingredients.push({ itemId: g.itemId, quantity: Math.floor(g.quantity) });
  }

  const cost =
    typeof r.currencyCost === 'number' && Number.isFinite(r.currencyCost) && r.currencyCost >= 0
      ? Math.floor(r.currencyCost)
      : 100;
  const reqLv =
    typeof r.requiredForgeLevel === 'number' && Number.isFinite(r.requiredForgeLevel)
      ? Math.max(1, Math.min(20, Math.floor(r.requiredForgeLevel)))
      : 1;
  const validRarity: Rarity =
    r.targetRarity === 'common' ||
    r.targetRarity === 'uncommon' ||
    r.targetRarity === 'rare' ||
    r.targetRarity === 'epic' ||
    r.targetRarity === 'legendary' ||
    r.targetRarity === 'mythic'
      ? r.targetRarity
      : def.rarity;

  return {
    id: r.id.trim(),
    ...(typeof r.localeKey === 'string' && r.localeKey ? { localeKey: r.localeKey } : {}),
    ...(typeof r.customName === 'string' && r.customName.trim() ? { customName: r.customName.trim().slice(0, 60) } : {}),
    outputItemId: r.outputItemId,
    outputQuantity:
      typeof r.outputQuantity === 'number' && Number.isFinite(r.outputQuantity)
        ? Math.max(1, Math.min(20, Math.floor(r.outputQuantity)))
        : 1,
    targetRarity: validRarity,
    ingredients,
    currencyId: 'gold',
    currencyCost: cost,
    requiredForgeLevel: reqLv,
    startsDiscovered: r.startsDiscovered !== false,
    xpReward:
      typeof r.xpReward === 'number' && Number.isFinite(r.xpReward) && r.xpReward >= 0
        ? Math.floor(r.xpReward)
        : 55,
    isCustom: Boolean(r.isCustom ?? true),
    ...(typeof r.createdBy === 'string' ? { createdBy: r.createdBy } : {}),
    ...(typeof r.createdAt === 'string' ? { createdAt: r.createdAt } : {}),
  };
}

export function addCustomForgeRecipe(
  forge: ForgeProgressionState,
  candidate: unknown,
  nowIso = new Date().toISOString(),
): { ok: boolean; error?: 'INVALID_RECIPE'; forgeState: ForgeProgressionState; recipe?: ForgeRecipe } {
  const valid = validateForgeRecipe(candidate);
  if (!valid) return { ok: false, error: 'INVALID_RECIPE', forgeState: forge };

  const withoutDup = forge.customRecipes.filter((r) => r.id !== valid.id);
  const discovered = forge.discoveredRecipeIds.includes(valid.id)
    ? forge.discoveredRecipeIds
    : [...forge.discoveredRecipeIds, valid.id];

  return {
    ok: true,
    recipe: valid,
    forgeState: {
      ...forge,
      customRecipes: [...withoutDup, valid],
      discoveredRecipeIds: discovered,
      updatedAt: nowIso,
    },
  };
}

export function hasRequiredMaterials(
  inv: InventoryState,
  ingredients: readonly ForgeIngredient[],
): boolean {
  return ingredients.every((ing) => countItemQuantity(inv, ing.itemId) >= ing.quantity);
}

export function validateForgeState(raw: unknown): ForgeProgressionState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== FORGE_SCHEMA_VERSION) return null;

  const customRecipes: ForgeRecipe[] = [];
  if (Array.isArray(obj.customRecipes)) {
    for (const r of obj.customRecipes) {
      const clean = validateForgeRecipe(r);
      if (clean) customRecipes.push(clean);
    }
  }

  const discovered = new Set<string>(INITIAL_DISCOVERED_RECIPE_IDS);
  if (Array.isArray(obj.discoveredRecipeIds)) {
    for (const id of obj.discoveredRecipeIds) {
      if (typeof id === 'string' && id) discovered.add(id);
    }
  }

  const validActions: ForgeSection[] = [
    'enhance',
    'craft',
    'fuse',
    'dismantle',
    'awaken',
    'attributes',
    'progression',
  ];
  const history: ForgeHistoryEntry[] = [];
  if (Array.isArray(obj.history)) {
    for (const h of obj.history) {
      if (!h || typeof h !== 'object') continue;
      const e = h as Record<string, unknown>;
      if (
        typeof e.id === 'string' &&
        typeof e.action === 'string' &&
        validActions.includes(e.action as ForgeSection) &&
        typeof e.itemId === 'string'
      ) {
        history.push({
          id: e.id,
          action: e.action as ForgeSection,
          timestamp: typeof e.timestamp === 'string' ? e.timestamp : new Date().toISOString(),
          itemId: e.itemId,
          ...(typeof e.itemNameFallback === 'string' ? { itemNameFallback: e.itemNameFallback } : {}),
          detail: typeof e.detail === 'string' ? e.detail : '',
          goldDelta: typeof e.goldDelta === 'number' && Number.isFinite(e.goldDelta) ? Math.floor(e.goldDelta) : 0,
          xpGained: typeof e.xpGained === 'number' && Number.isFinite(e.xpGained) ? Math.floor(e.xpGained) : 0,
        });
      }
    }
  }

  return {
    schemaVersion: FORGE_SCHEMA_VERSION,
    forgeLevel:
      typeof obj.forgeLevel === 'number' && Number.isFinite(obj.forgeLevel) && obj.forgeLevel >= 1
        ? Math.min(50, Math.floor(obj.forgeLevel))
        : 1,
    forgeXp:
      typeof obj.forgeXp === 'number' && Number.isFinite(obj.forgeXp) && obj.forgeXp >= 0
        ? Math.floor(obj.forgeXp)
        : 0,
    totalOperations:
      typeof obj.totalOperations === 'number' && Number.isFinite(obj.totalOperations) && obj.totalOperations >= 0
        ? Math.floor(obj.totalOperations)
        : 0,
    discoveredRecipeIds: Array.from(discovered),
    customRecipes,
    history: history.slice(0, MAX_FORGE_HISTORY),
    nextReceiptSeq:
      typeof obj.nextReceiptSeq === 'number' && Number.isFinite(obj.nextReceiptSeq) && obj.nextReceiptSeq >= 1
        ? Math.floor(obj.nextReceiptSeq)
        : history.length + 1,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

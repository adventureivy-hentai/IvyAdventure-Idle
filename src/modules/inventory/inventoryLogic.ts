import {
  EMPTY_FULL_STATS,
  EQUIPMENT_SLOTS,
  STAT_KEYS,
  type EquipmentSlot,
  type FullStatBundle,
  type StatBundle,
  type StatKey,
} from '../equipment/types';
import type { EquipmentDropItem, RewardMaterials } from '../idle/types';
import {
  EQUIPMENT_SET_CATALOG,
  RARITY_RANK,
  STAGE10_CATALOG_KEY_TO_ITEM_ID,
  getEquipmentSetDefinition,
  getItemDefinition,
  isEquippableItem,
} from './itemCatalog';
import {
  ITEM_TYPES,
  type ComputedHeroGearSummary,
  type InventoryActionResult,
  type InventoryFilterOptions,
  type InventorySortKey,
  type InventoryState,
  type InventorySummaryStats,
  type ItemDefinition,
  type ItemStatComparison,
  type OwnedItemInstance,
} from './types';

export const DEFAULT_INVENTORY_CAPACITY = 60;
export const INVENTORY_SCHEMA_VERSION = 1 as const;

export function getAllowedSlots(def: ItemDefinition): readonly EquipmentSlot[] {
  if (def.allowedSlots && def.allowedSlots.length > 0) return def.allowedSlots;
  if (def.slot) return [def.slot];
  return [];
}

export function getBagSlotCount(state: InventoryState): number {
  let count = 0;
  for (const item of state.items) {
    if (item.equippedBy === null) count += 1;
  }
  return count;
}

export function getInventorySummary(state: InventoryState): InventorySummaryStats {
  let usedBagSlots = 0;
  let equippedCount = 0;
  let lockedCount = 0;
  for (const item of state.items) {
    if (item.equippedBy !== null) equippedCount += 1;
    else usedBagSlots += 1;
    if (item.locked) lockedCount += 1;
  }
  return {
    usedBagSlots,
    maxSlots: state.maxSlots,
    equippedCount,
    lockedCount,
  };
}

/**
 * Computes an item's effective stat bundle including:
 * - enhancement level (+8% per level)
 * - awakening stars (+12% per star)
 * - flat/fractional additional bonusAttributes imbued at the blacksmith
 */
export function getItemEffectiveStats(item: OwnedItemInstance): FullStatBundle {
  const def = getItemDefinition(item.itemId);
  const result: FullStatBundle = { ...EMPTY_FULL_STATS };
  if (!def?.baseStats) return result;
  const enhMult =
    1 +
    Math.max(0, item.enhancementLevel) * 0.08 +
    Math.max(0, item.awakeningLevel ?? 0) * 0.12;
  for (const key of STAT_KEYS) {
    const base = def.baseStats[key];
    if (typeof base === 'number' && Number.isFinite(base)) {
      if (key === 'hp' || key === 'attack' || key === 'defense') {
        result[key] = Math.round(base * enhMult);
      } else {
        result[key] = Math.round(base * enhMult * 1000) / 1000;
      }
    }
    const bonus = item.bonusAttributes?.[key];
    if (typeof bonus === 'number' && Number.isFinite(bonus)) {
      if (key === 'hp' || key === 'attack' || key === 'defense') {
        result[key] += Math.round(bonus);
      } else {
        result[key] = Math.round((result[key] + bonus) * 1000) / 1000;
      }
    }
  }
  return result;
}

export function countItemQuantity(state: InventoryState, itemId: string): number {
  let total = 0;
  for (const item of state.items) {
    if (item.itemId === itemId && item.equippedBy === null) {
      total += item.quantity;
    }
  }
  return total;
}

export function consumeMaterials(
  state: InventoryState,
  requirements: ReadonlyArray<{ itemId: string; quantity: number }>,
  nowIso = new Date().toISOString(),
): InventoryActionResult<void> {
  for (const req of requirements) {
    const needed = Math.max(0, Math.floor(req.quantity));
    if (needed <= 0) continue;
    if (countItemQuantity(state, req.itemId) < needed) {
      return { ok: false, state, error: 'INSUFFICIENT_MATERIALS' };
    }
  }

  const nextItems = state.items.map((item) => ({ ...item }));
  for (const req of requirements) {
    let remaining = Math.max(0, Math.floor(req.quantity));
    if (remaining <= 0) continue;
    for (let i = 0; i < nextItems.length && remaining > 0; i++) {
      const entry = nextItems[i];
      if (entry.itemId !== req.itemId || entry.equippedBy !== null) continue;
      if (entry.quantity <= remaining) {
        remaining -= entry.quantity;
        nextItems[i] = { ...entry, quantity: 0 };
      } else {
        nextItems[i] = { ...entry, quantity: entry.quantity - remaining };
        remaining = 0;
      }
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      items: nextItems.filter((item) => item.quantity > 0),
      updatedAt: nowIso,
    },
  };
}

export function computeStatPower(stats: StatBundle | FullStatBundle): number {
  return Math.round(
    (stats.hp ?? 0) * 0.45 +
      (stats.attack ?? 0) * 6.5 +
      (stats.defense ?? 0) * 4.2 +
      (stats.critRate ?? 0) * 420 +
      (stats.critDamage ?? 0) * 180 +
      (stats.attackSpeed ?? 0) * 320 +
      (stats.skillPower ?? 0) * 260 +
      (stats.accuracy ?? 0) * 190 +
      (stats.evasion ?? 0) * 190 +
      (stats.healing ?? 0) * 210 +
      (stats.elementalDamage ?? 0) * 240 +
      (stats.resistance ?? 0) * 250,
  );
}

export function getItemPowerScore(item: OwnedItemInstance): number {
  const def = getItemDefinition(item.itemId);
  if (!def) return 0;
  if (!isEquippableItem(def)) return 0;
  return computeStatPower(getItemEffectiveStats(item));
}

function addIntoStats(target: FullStatBundle, delta: StatBundle | FullStatBundle): void {
  for (const key of STAT_KEYS) {
    const v = delta[key];
    if (typeof v === 'number' && Number.isFinite(v)) {
      if (key === 'hp' || key === 'attack' || key === 'defense') {
        target[key] += Math.round(v);
      } else {
        target[key] = Math.round((target[key] + v) * 1000) / 1000;
      }
    }
  }
}

export function createEmptyInventoryState(nowIso = new Date().toISOString()): InventoryState {
  return {
    schemaVersion: INVENTORY_SCHEMA_VERSION,
    maxSlots: DEFAULT_INVENTORY_CAPACITY,
    items: [],
    syncedMaterials: { obsidianShard: 0, roseEssence: 0, voidDust: 0 },
    syncedDropKeys: [],
    consumableGoldEarned: 0,
    nextSeq: 1,
    updatedAt: nowIso,
  };
}

function mintInstance(
  seq: number,
  itemId: string,
  quantity: number,
  nowIso: string,
  options?: {
    enhancementLevel?: number;
    awakeningLevel?: number;
    bonusAttributes?: StatBundle;
    locked?: boolean;
    equippedBy?: string | null;
    equippedSlot?: EquipmentSlot | null;
  },
): OwnedItemInstance {
  return {
    instanceId: `inv_${seq}_${itemId}`,
    itemId,
    quantity,
    enhancementLevel: options?.enhancementLevel ?? 0,
    ...(options?.awakeningLevel && options.awakeningLevel > 0
      ? { awakeningLevel: options.awakeningLevel }
      : {}),
    ...(options?.bonusAttributes && Object.keys(options.bonusAttributes).length > 0
      ? { bonusAttributes: { ...options.bonusAttributes } }
      : {}),
    locked: Boolean(options?.locked),
    equippedBy: options?.equippedBy ?? null,
    equippedSlot: options?.equippedBy ? options?.equippedSlot ?? null : null,
    acquiredAt: nowIso,
  };
}

/**
 * Grants a balanced starter inventory spanning all 8 item types, all 10 slots,
 * all 6 rarity levels, stackables, locked relics, and set-bonus pieces.
 */
export function createStarterInventory(nowIso = new Date().toISOString()): InventoryState {
  let state = createEmptyInventoryState(nowIso);

  const grants: Array<{
    itemId: string;
    qty?: number;
    locked?: boolean;
    enhancementLevel?: number;
    equippedBy?: string;
    equippedSlot?: EquipmentSlot;
  }> = [
    // Starter equipped pieces on Lyra (demonstrates active 2pc Crimson Rose immediately!)
    {
      itemId: 'item_dusk_twinblades',
      equippedBy: 'hero_lyra_crimson',
      equippedSlot: 'mainHand',
    },
    {
      itemId: 'item_crimson_helm',
      equippedBy: 'hero_lyra_crimson',
      equippedSlot: 'helmet',
      locked: true,
    },
    {
      itemId: 'item_nightward_cuirass',
      equippedBy: 'hero_kael_shadow',
      equippedSlot: 'chest',
    },
    {
      itemId: 'item_oak_buckler',
      equippedBy: 'hero_kael_shadow',
      equippedSlot: 'offHand',
    },
    {
      itemId: 'item_twilight_lantern',
      equippedBy: 'hero_mira_thorn',
      equippedSlot: 'offHand',
    },

    // Bag equipment across every slot & all 6 rarities
    { itemId: 'item_iron_blade' }, // common mainHand
    { itemId: 'item_tattered_hood' }, // common helmet
    { itemId: 'item_bronze_band' }, // common ring
    { itemId: 'item_bronze_band' }, // second ring to test ring1 & ring2!
    { itemId: 'item_leather_grips' }, // uncommon gloves
    { itemId: 'item_scout_greaves' }, // uncommon boots
    { itemId: 'item_rose_pendant' }, // rare necklace (Crimson Rose)
    { itemId: 'item_crimson_talisman' }, // rare relic (Crimson Rose)
    { itemId: 'item_crimson_gauntlets' }, // epic gloves (Crimson Rose)
    { itemId: 'item_astral_grimoire' }, // epic offHand (Astral Eclipse)
    { itemId: 'item_astral_boots' }, // epic boots (Astral Eclipse)
    { itemId: 'item_eclipse_signet' }, // epic ring (Astral Eclipse)
    { itemId: 'item_nightward_aegis' }, // epic offHand (Nightward Iron)
    { itemId: 'item_roseblade_greatsword', enhancementLevel: 1 }, // legendary mainHand
    { itemId: 'item_obsidian_plate' }, // legendary chest
    { itemId: 'item_eclipse_collar' }, // legendary necklace
    { itemId: 'item_void_reliquary', locked: true }, // mythic relic (locked demo)
    { itemId: 'item_duskweaver_ring' }, // mythic ring

    // Consumables (stackable)
    { itemId: 'item_ember_tonic', qty: 4 },
    { itemId: 'item_dawn_elixir', qty: 2 },

    // Crafting materials (stackable)
    { itemId: 'item_obsidian_shard', qty: 18 },
    { itemId: 'item_rose_essence', qty: 9 },
    { itemId: 'item_void_dust', qty: 4 },

    // Upgrade materials (stackable)
    { itemId: 'item_iron_whetstone', qty: 6 },
    { itemId: 'item_star_essence', qty: 2 },

    // Quest items (stackable, non-salvageable)
    { itemId: 'item_warden_seal', qty: 1, locked: true },
    { itemId: 'item_sovereign_sigil', qty: 1 },
  ];

  for (const g of grants) {
    const res = addItemToInventory(state, g.itemId, g.qty ?? 1, {
      nowIso,
      locked: g.locked,
      enhancementLevel: g.enhancementLevel,
    });
    if (!res.ok || !res.data) continue;
    state = res.state;
    if (g.equippedBy && g.equippedSlot) {
      const eq = equipItem(state, res.data.instanceId, g.equippedBy, g.equippedSlot, nowIso);
      if (eq.ok) state = eq.state;
    }
  }

  return state;
}

/**
 * Adds an item or stack to inventory respecting maxStack and maxSlots capacity.
 * Unstackable gear always receives a unique instance ID.
 */
export function addItemToInventory(
  state: InventoryState,
  itemId: string,
  quantity = 1,
  options?: {
    nowIso?: string;
    locked?: boolean;
    enhancementLevel?: number;
    awakeningLevel?: number;
    bonusAttributes?: StatBundle;
  },
): InventoryActionResult<OwnedItemInstance> {
  const def = getItemDefinition(itemId);
  if (!def) {
    return { ok: false, state, error: 'ITEM_NOT_FOUND' };
  }
  const qty = Math.max(1, Math.floor(quantity));
  const nowIso = options?.nowIso ?? new Date().toISOString();
  const nextItems = state.items.map((item) => ({ ...item }));
  let seq = state.nextSeq;
  let remaining = qty;
  let bagUsed = getBagSlotCount(state);
  let lastTouched: OwnedItemInstance | undefined;

  if (def.maxStack > 1) {
    // Top up existing unequipped stacks first
    for (let i = 0; i < nextItems.length && remaining > 0; i++) {
      const existing = nextItems[i];
      if (
        existing.itemId === itemId &&
        existing.equippedBy === null &&
        existing.quantity < def.maxStack
      ) {
        const space = def.maxStack - existing.quantity;
        const add = Math.min(space, remaining);
        nextItems[i] = { ...existing, quantity: existing.quantity + add };
        remaining -= add;
        lastTouched = nextItems[i];
      }
    }

    // Create new stacks if needed and capacity allows
    while (remaining > 0) {
      if (bagUsed >= state.maxSlots) {
        return { ok: false, state, error: 'INVENTORY_FULL' };
      }
      const add = Math.min(def.maxStack, remaining);
      const inst = mintInstance(seq++, itemId, add, nowIso, {
        locked: options?.locked,
        enhancementLevel: options?.enhancementLevel,
        awakeningLevel: options?.awakeningLevel,
        bonusAttributes: options?.bonusAttributes,
      });
      nextItems.push(inst);
      bagUsed += 1;
      remaining -= add;
      lastTouched = inst;
    }
  } else {
    // Unstackable gear/relics: each copy occupies 1 bag slot and gets its own unique instanceId
    if (bagUsed + remaining > state.maxSlots) {
      return { ok: false, state, error: 'INVENTORY_FULL' };
    }
    for (let i = 0; i < remaining; i++) {
      const inst = mintInstance(seq++, itemId, 1, nowIso, {
        locked: options?.locked,
        enhancementLevel: options?.enhancementLevel,
        awakeningLevel: options?.awakeningLevel,
        bonusAttributes: options?.bonusAttributes,
      });
      nextItems.push(inst);
      bagUsed += 1;
      lastTouched = inst;
    }
  }

  return {
    ok: true,
    data: lastTouched,
    state: {
      ...state,
      items: nextItems,
      nextSeq: seq,
      updatedAt: nowIso,
    },
  };
}

/**
 * Equips an owned item onto a hero slot.
 * Handles ring1/ring2 auto-selection and cleanly swaps any previously equipped item
 * back to the bag without duplication, loss, or capacity overflow.
 */
export function equipItem(
  state: InventoryState,
  instanceId: string,
  heroId: string,
  preferredSlot?: EquipmentSlot,
  nowIso = new Date().toISOString(),
): InventoryActionResult<EquipmentSlot> {
  const targetIdx = state.items.findIndex((i) => i.instanceId === instanceId);
  if (targetIdx === -1) return { ok: false, state, error: 'ITEM_NOT_FOUND' };

  const target = state.items[targetIdx];
  const def = getItemDefinition(target.itemId);
  if (!def || !isEquippableItem(def)) {
    return { ok: false, state, error: 'NOT_EQUIPPABLE' };
  }

  const allowed = getAllowedSlots(def);
  if (allowed.length === 0) return { ok: false, state, error: 'INVALID_SLOT' };

  let slot: EquipmentSlot;
  if (preferredSlot) {
    if (!allowed.includes(preferredSlot)) {
      return { ok: false, state, error: 'INVALID_SLOT' };
    }
    slot = preferredSlot;
  } else if (allowed.length > 1) {
    // Auto-select first empty compatible slot (e.g. ring1 then ring2)
    const emptySlot = allowed.find(
      (s) => !state.items.some((i) => i.equippedBy === heroId && i.equippedSlot === s),
    );
    slot = emptySlot ?? allowed[0];
  } else {
    slot = allowed[0];
  }

  // If already equipped in this exact hero+slot, no-op cleanly
  if (target.equippedBy === heroId && target.equippedSlot === slot) {
    return { ok: true, state, data: slot };
  }

  const existingInSlotIdx = state.items.findIndex(
    (i) => i.equippedBy === heroId && i.equippedSlot === slot && i.instanceId !== instanceId,
  );

  // If target was equipped on another hero/slot, moving it frees its slot; if in bag, equipping swaps cleanly
  const nextItems = state.items.map((item, idx) => {
    if (idx === targetIdx) {
      return { ...item, equippedBy: heroId, equippedSlot: slot };
    }
    if (idx === existingInSlotIdx) {
      return { ...item, equippedBy: null, equippedSlot: null };
    }
    return item;
  });

  return {
    ok: true,
    data: slot,
    state: {
      ...state,
      items: nextItems,
      updatedAt: nowIso,
    },
  };
}

/**
 * Unequips an item from a hero slot and returns it to the bag if capacity allows.
 */
export function unequipSlot(
  state: InventoryState,
  heroId: string,
  slot: EquipmentSlot,
  nowIso = new Date().toISOString(),
): InventoryActionResult<OwnedItemInstance> {
  const idx = state.items.findIndex(
    (i) => i.equippedBy === heroId && i.equippedSlot === slot,
  );
  if (idx === -1) return { ok: false, state, error: 'ITEM_NOT_FOUND' };

  if (getBagSlotCount(state) >= state.maxSlots) {
    return { ok: false, state, error: 'INVENTORY_FULL' };
  }

  const unequipped: OwnedItemInstance = {
    ...state.items[idx],
    equippedBy: null,
    equippedSlot: null,
  };
  const nextItems = state.items.slice();
  nextItems[idx] = unequipped;

  return {
    ok: true,
    data: unequipped,
    state: {
      ...state,
      items: nextItems,
      updatedAt: nowIso,
    },
  };
}

export function toggleItemLock(
  state: InventoryState,
  instanceId: string,
  nowIso = new Date().toISOString(),
): InventoryActionResult<boolean> {
  const idx = state.items.findIndex((i) => i.instanceId === instanceId);
  if (idx === -1) return { ok: false, state, error: 'ITEM_NOT_FOUND' };

  const nextLocked = !state.items[idx].locked;
  const nextItems = state.items.slice();
  nextItems[idx] = { ...state.items[idx], locked: nextLocked };

  return {
    ok: true,
    data: nextLocked,
    state: {
      ...state,
      items: nextItems,
      updatedAt: nowIso,
    },
  };
}

/**
 * Consumes 1 unit of a consumable stack, removing the stack at 0.
 */
export function useConsumable(
  state: InventoryState,
  instanceId: string,
  nowIso = new Date().toISOString(),
): InventoryActionResult<{ goldGained: number; itemId: string }> {
  const idx = state.items.findIndex((i) => i.instanceId === instanceId);
  if (idx === -1) return { ok: false, state, error: 'ITEM_NOT_FOUND' };

  const item = state.items[idx];
  const def = getItemDefinition(item.itemId);
  if (!def || def.type !== 'consumable' || !def.effect) {
    return { ok: false, state, error: 'NOT_CONSUMABLE' };
  }

  const goldGained = def.effect.kind === 'restore_gold' ? def.effect.value : 0;
  const nextItems = state.items.slice();
  if (item.quantity <= 1) {
    nextItems.splice(idx, 1);
  } else {
    nextItems[idx] = { ...item, quantity: item.quantity - 1 };
  }

  return {
    ok: true,
    data: { goldGained, itemId: item.itemId },
    state: {
      ...state,
      items: nextItems,
      consumableGoldEarned: state.consumableGoldEarned + goldGained,
      updatedAt: nowIso,
    },
  };
}

/**
 * Salvages an unlocked, unequipped, non-quest item into gold value.
 */
export function salvageItem(
  state: InventoryState,
  instanceId: string,
  nowIso = new Date().toISOString(),
): InventoryActionResult<{ goldGained: number }> {
  const idx = state.items.findIndex((i) => i.instanceId === instanceId);
  if (idx === -1) return { ok: false, state, error: 'ITEM_NOT_FOUND' };

  const item = state.items[idx];
  const def = getItemDefinition(item.itemId);
  if (!def) return { ok: false, state, error: 'ITEM_NOT_FOUND' };
  if (item.locked) return { ok: false, state, error: 'ITEM_LOCKED' };
  if (item.equippedBy !== null) return { ok: false, state, error: 'CANNOT_SALVAGE_EQUIPPED' };
  if (def.type === 'quest_item') return { ok: false, state, error: 'CANNOT_SALVAGE_QUEST' };

  const goldGained = (def.salvageGold ?? 10) * item.quantity;
  const nextItems = state.items.slice();
  nextItems.splice(idx, 1);

  return {
    ok: true,
    data: { goldGained },
    state: {
      ...state,
      items: nextItems,
      consumableGoldEarned: state.consumableGoldEarned + goldGained,
      updatedAt: nowIso,
    },
  };
}

/**
 * Computes all 12 aggregated stats + active 2pc/4pc set bonuses for a hero.
 */
export function computeHeroEquipmentSummary(
  state: InventoryState,
  heroId: string,
): ComputedHeroGearSummary {
  const stats: FullStatBundle = { ...EMPTY_FULL_STATS };
  const equippedBySlot: Partial<Record<EquipmentSlot, OwnedItemInstance>> = {};
  const setCounts = new Map<string, number>();

  for (const item of state.items) {
    if (item.equippedBy !== heroId || !item.equippedSlot) continue;
    equippedBySlot[item.equippedSlot] = item;
    addIntoStats(stats, getItemEffectiveStats(item));

    const def = getItemDefinition(item.itemId);
    if (def?.setId) {
      setCounts.set(def.setId, (setCounts.get(def.setId) ?? 0) + 1);
    }
  }

  const activeSets: ComputedHeroGearSummary['activeSets'][number][] = [];
  for (const setDef of EQUIPMENT_SET_CATALOG) {
    const count = setCounts.get(setDef.id) ?? 0;
    if (count === 0) continue;
    const bonus2Active = count >= 2;
    const bonus4Active = count >= 4;
    if (bonus2Active) {
      const b2 = setDef.bonuses.find((b) => b.requiredPieces === 2);
      if (b2) addIntoStats(stats, b2.stats);
    }
    if (bonus4Active) {
      const b4 = setDef.bonuses.find((b) => b.requiredPieces === 4);
      if (b4) addIntoStats(stats, b4.stats);
    }
    activeSets.push({
      setId: setDef.id,
      equippedCount: count,
      bonus2Active,
      bonus4Active,
    });
  }

  return {
    heroId,
    stats,
    gearScore: computeStatPower(stats),
    equippedBySlot,
    activeSets,
  };
}

export function computeAllHeroEquipmentBonuses(
  state: InventoryState,
  heroIds: readonly string[],
): Record<string, FullStatBundle> {
  const map: Record<string, FullStatBundle> = {};
  for (const heroId of heroIds) {
    map[heroId] = computeHeroEquipmentSummary(state, heroId).stats;
  }
  return map;
}

/**
 * Signed comparison deltas across all 12 attributes and total power score.
 */
export function compareItems(
  candidate: OwnedItemInstance,
  current: OwnedItemInstance | null | undefined,
): ItemStatComparison {
  const candStats = getItemEffectiveStats(candidate);
  const currStats = current ? getItemEffectiveStats(current) : { ...EMPTY_FULL_STATS };
  const candidatePower = computeStatPower(candStats);
  const currentPower = current ? computeStatPower(currStats) : 0;

  const stats = {} as ItemStatComparison['stats'];
  for (const key of STAT_KEYS) {
    const c = candStats[key];
    const cur = currStats[key];
    const delta =
      key === 'hp' || key === 'attack' || key === 'defense'
        ? c - cur
        : Math.round((c - cur) * 1000) / 1000;
    stats[key] = { candidate: c, current: cur, delta };
  }

  return {
    candidatePower,
    currentPower,
    powerDelta: candidatePower - currentPower,
    stats,
  };
}

/**
 * Picks the highest-power unequipped item in inventory compatible with a slot
 * (or better than the currently equipped piece).
 */
export function findBestUpgradeForSlot(
  state: InventoryState,
  heroId: string,
  slot: EquipmentSlot,
): OwnedItemInstance | null {
  const current = state.items.find((i) => i.equippedBy === heroId && i.equippedSlot === slot);
  const currentPower = current ? getItemPowerScore(current) : 0;

  let best: OwnedItemInstance | null = null;
  let bestPower = currentPower;

  for (const item of state.items) {
    if (item.equippedBy !== null) continue;
    const def = getItemDefinition(item.itemId);
    if (!def || !isEquippableItem(def)) continue;
    if (!getAllowedSlots(def).includes(slot)) continue;
    const power = getItemPowerScore(item);
    if (power > bestPower) {
      bestPower = power;
      best = item;
    }
  }
  return best;
}

/**
 * Automatically equips strictly higher-power unequipped gear onto the given hero.
 * Returns updated state and count of equipped upgrades.
 */
export function autoEquipBestForHero(
  state: InventoryState,
  heroId: string,
  nowIso = new Date().toISOString(),
): { state: InventoryState; equippedCount: number } {
  let current = state;
  let equippedCount = 0;

  for (const slot of EQUIPMENT_SLOTS) {
    const upgrade = findBestUpgradeForSlot(current, heroId, slot);
    if (!upgrade) continue;
    const res = equipItem(current, upgrade.instanceId, heroId, slot, nowIso);
    if (res.ok) {
      current = res.state;
      equippedCount += 1;
    }
  }

  return { state: current, equippedCount };
}

export function autoEquipBestForSquad(
  state: InventoryState,
  heroIds: readonly string[],
  nowIso = new Date().toISOString(),
): { state: InventoryState; equippedCount: number } {
  let current = state;
  let total = 0;
  for (const heroId of heroIds) {
    const res = autoEquipBestForHero(current, heroId, nowIso);
    current = res.state;
    total += res.equippedCount;
  }
  return { state: current, equippedCount: total };
}

export function filterAndSortInventory(
  items: readonly OwnedItemInstance[],
  filter: InventoryFilterOptions,
  sort: InventorySortKey,
  getName: (def: ItemDefinition) => string,
): OwnedItemInstance[] {
  const q = filter.search.trim().toLowerCase();
  const typeOrder = new Map<string, number>(ITEM_TYPES.map((t, i) => [t, i]));

  const filtered = items.filter((item) => {
    const def = getItemDefinition(item.itemId);
    if (!def) return false;
    if (filter.type !== 'all' && def.type !== filter.type) return false;
    if (filter.rarity !== 'all' && def.rarity !== filter.rarity) return false;
    if (filter.onlyLocked && !item.locked) return false;
    if (filter.onlyUnequipped && item.equippedBy !== null) return false;
    if (q) {
      const name = getName(def).toLowerCase();
      if (!name.includes(q) && !def.id.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    const defA = getItemDefinition(a.itemId);
    const defB = getItemDefinition(b.itemId);
    if (!defA || !defB) return 0;

    if (sort === 'rarity') {
      const diff = RARITY_RANK[defB.rarity] - RARITY_RANK[defA.rarity];
      if (diff !== 0) return diff;
      const pDiff = getItemPowerScore(b) - getItemPowerScore(a);
      if (pDiff !== 0) return pDiff;
    } else if (sort === 'power') {
      const pDiff = getItemPowerScore(b) - getItemPowerScore(a);
      if (pDiff !== 0) return pDiff;
      const rDiff = RARITY_RANK[defB.rarity] - RARITY_RANK[defA.rarity];
      if (rDiff !== 0) return rDiff;
    } else if (sort === 'type') {
      const tDiff = (typeOrder.get(defA.type) ?? 99) - (typeOrder.get(defB.type) ?? 99);
      if (tDiff !== 0) return tDiff;
      const rDiff = RARITY_RANK[defB.rarity] - RARITY_RANK[defA.rarity];
      if (rDiff !== 0) return rDiff;
    }

    return getName(defA).localeCompare(getName(defB));
  });

  return filtered;
}

/**
 * Imports newly earned Stage 10 material & equipment drops into Stage 11 inventory
 * without ever duplicating already-synced counts or drop IDs.
 */
export function syncStage10DropsIntoInventory(
  state: InventoryState,
  materials: RewardMaterials,
  drops: readonly EquipmentDropItem[],
  nowIso = new Date().toISOString(),
): InventoryState {
  let current = state;
  let changed = false;

  const matMap: Array<{ key: keyof RewardMaterials; itemId: string }> = [
    { key: 'obsidianShard', itemId: 'item_obsidian_shard' },
    { key: 'roseEssence', itemId: 'item_rose_essence' },
    { key: 'voidDust', itemId: 'item_void_dust' },
  ];

  const nextSyncedMats = { ...current.syncedMaterials };
  for (const m of matMap) {
    const delta = Math.max(0, Math.floor(materials[m.key]) - current.syncedMaterials[m.key]);
    if (delta > 0) {
      const res = addItemToInventory(current, m.itemId, delta, { nowIso });
      if (res.ok) {
        current = res.state;
        nextSyncedMats[m.key] = Math.floor(materials[m.key]);
        changed = true;
      }
    }
  }

  const syncedSet = new Set(current.syncedDropKeys);
  const addedKeys: string[] = [];
  for (const drop of drops) {
    const key = `${drop.id}_${drop.count}`;
    if (syncedSet.has(key)) continue;
    const itemId = STAGE10_CATALOG_KEY_TO_ITEM_ID[drop.catalogKey];
    if (!itemId) continue;
    const res = addItemToInventory(current, itemId, 1, { nowIso });
    if (res.ok) {
      current = res.state;
      syncedSet.add(key);
      addedKeys.push(key);
      changed = true;
    }
  }

  if (!changed) return state;

  return {
    ...current,
    syncedMaterials: nextSyncedMats,
    syncedDropKeys: [...current.syncedDropKeys, ...addedKeys].slice(-120),
    updatedAt: nowIso,
  };
}

/**
 * Validates raw persisted JSON so corrupt/invalid storage never overwrites good state.
 */
export function validateInventoryState(raw: unknown): InventoryState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== INVENTORY_SCHEMA_VERSION) return null;
  if (typeof obj.maxSlots !== 'number' || obj.maxSlots < 10 || obj.maxSlots > 500) return null;
  if (!Array.isArray(obj.items)) return null;

  const seenIds = new Set<string>();
  const validItems: OwnedItemInstance[] = [];
  for (const entry of obj.items) {
    if (!entry || typeof entry !== 'object') continue;
    const it = entry as Record<string, unknown>;
    if (typeof it.instanceId !== 'string' || !it.instanceId || seenIds.has(it.instanceId)) continue;
    if (typeof it.itemId !== 'string' || !getItemDefinition(it.itemId)) continue;
    const qty = typeof it.quantity === 'number' && Number.isFinite(it.quantity) ? Math.floor(it.quantity) : 0;
    if (qty <= 0) continue;
    const equippedBy = typeof it.equippedBy === 'string' && it.equippedBy ? it.equippedBy : null;
    const equippedSlot =
      equippedBy && typeof it.equippedSlot === 'string' && EQUIPMENT_SLOTS.includes(it.equippedSlot as EquipmentSlot)
        ? (it.equippedSlot as EquipmentSlot)
        : null;

    let cleanBonus: StatBundle | undefined;
    if (it.bonusAttributes && typeof it.bonusAttributes === 'object') {
      const rawBonus = it.bonusAttributes as Record<string, unknown>;
      const built: Partial<Record<StatKey, number>> = {};
      for (const key of STAT_KEYS) {
        const val = rawBonus[key];
        if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
          built[key] = val;
        }
      }
      if (Object.keys(built).length > 0) {
        cleanBonus = built;
      }
    }

    const awakeningLevel =
      typeof it.awakeningLevel === 'number' && Number.isFinite(it.awakeningLevel)
        ? Math.max(0, Math.min(5, Math.floor(it.awakeningLevel)))
        : 0;

    seenIds.add(it.instanceId);
    validItems.push({
      instanceId: it.instanceId,
      itemId: it.itemId,
      quantity: qty,
      enhancementLevel:
        typeof it.enhancementLevel === 'number' && Number.isFinite(it.enhancementLevel)
          ? Math.max(0, Math.min(15, Math.floor(it.enhancementLevel)))
          : 0,
      ...(awakeningLevel > 0 ? { awakeningLevel } : {}),
      ...(cleanBonus ? { bonusAttributes: cleanBonus } : {}),
      locked: Boolean(it.locked),
      equippedBy: equippedSlot ? equippedBy : null,
      equippedSlot,
      acquiredAt: typeof it.acquiredAt === 'string' ? it.acquiredAt : new Date().toISOString(),
    });
  }

  const sm = (obj.syncedMaterials ?? {}) as Record<string, unknown>;
  const syncedMaterials = {
    obsidianShard: typeof sm.obsidianShard === 'number' && sm.obsidianShard >= 0 ? Math.floor(sm.obsidianShard) : 0,
    roseEssence: typeof sm.roseEssence === 'number' && sm.roseEssence >= 0 ? Math.floor(sm.roseEssence) : 0,
    voidDust: typeof sm.voidDust === 'number' && sm.voidDust >= 0 ? Math.floor(sm.voidDust) : 0,
  };

  return {
    schemaVersion: INVENTORY_SCHEMA_VERSION,
    maxSlots: Math.floor(obj.maxSlots),
    items: validItems,
    syncedMaterials,
    syncedDropKeys: Array.isArray(obj.syncedDropKeys)
      ? obj.syncedDropKeys.filter((k): k is string => typeof k === 'string').slice(-120)
      : [],
    consumableGoldEarned:
      typeof obj.consumableGoldEarned === 'number' && obj.consumableGoldEarned >= 0
        ? Math.floor(obj.consumableGoldEarned)
        : 0,
    nextSeq:
      typeof obj.nextSeq === 'number' && Number.isFinite(obj.nextSeq) && obj.nextSeq >= 1
        ? Math.floor(obj.nextSeq)
        : validItems.length + 100,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

export function getSetInfo(setId: string | undefined) {
  if (!setId) return undefined;
  return getEquipmentSetDefinition(setId);
}

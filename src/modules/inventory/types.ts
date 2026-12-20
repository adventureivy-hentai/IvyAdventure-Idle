import type { Rarity } from '../../shared/types';
import type { EquipmentSlot, FullStatBundle, StatBundle, StatKey } from '../equipment/types';

export const ITEM_TYPES = [
  'weapon',
  'armor',
  'accessory',
  'relic',
  'consumable',
  'crafting_material',
  'upgrade_material',
  'quest_item',
] as const;

export type ItemType = (typeof ITEM_TYPES)[number];

/** Backwards-compatible alias for earlier module blueprints. */
export type ItemCategory = ItemType;

export interface ConsumableEffect {
  readonly kind: 'restore_gold' | 'grant_material' | 'squad_heal_hint' | 'xp_elixir';
  readonly value: number;
  readonly targetItemId?: string;
}

export interface ItemDefinition {
  readonly id: string;
  /** Key under dict.items / dict.equipment / dict.inventoryUi.itemNames */
  readonly localeKey: string;
  readonly type: ItemType;
  readonly rarity: Rarity;
  readonly maxStack: number;
  readonly iconKey: string;
  /** Primary equipment slot when type is weapon/armor/accessory/relic. */
  readonly slot?: EquipmentSlot;
  /** Explicit compatible slots (e.g. rings allow ring1 & ring2). */
  readonly allowedSlots?: readonly EquipmentSlot[];
  /** Optional equipment set ID for 2pc / 4pc bonuses. */
  readonly setId?: string;
  /** Base attributes for gear items. */
  readonly baseStats?: StatBundle;
  /** Effect definition for consumable items. */
  readonly effect?: ConsumableEffect;
  /** Salvage value returned as obsidian shards/gold. */
  readonly salvageGold?: number;
  /** Base power score used for sorting and Best Equipment auto-equip. */
  readonly basePower: number;
}

export interface OwnedItemInstance {
  /** Unique persistent instance ID for this player-owned item/stack. */
  readonly instanceId: string;
  /** Stable permanent catalog item definition ID. */
  readonly itemId: string;
  /** Quantity (always 1 for unstackable equipment/relics). */
  readonly quantity: number;
  /** Enhancement level (+0 .. +15). */
  readonly enhancementLevel: number;
  /** Awakening star tier (0 .. 5), granting +12% base stat scaling per star. */
  readonly awakeningLevel?: number;
  /** Up to 3 additional attributes imbued onto equipment at the Blacksmith. */
  readonly bonusAttributes?: StatBundle;
  /** Protected from salvaging or accidental replacement. */
  readonly locked: boolean;
  /** Hero character ID currently equipping this item, or null if in bag. */
  readonly equippedBy: string | null;
  /** Equipped slot name when equippedBy is non-null. */
  readonly equippedSlot: EquipmentSlot | null;
  /** ISO timestamp when acquired. */
  readonly acquiredAt: string;
}

export interface InventoryState {
  readonly schemaVersion: 1;
  readonly maxSlots: number;
  readonly items: readonly OwnedItemInstance[];
  /** Tracks already-synced Stage 10 material counts to avoid duplicate grants. */
  readonly syncedMaterials: {
    readonly obsidianShard: number;
    readonly roseEssence: number;
    readonly voidDust: number;
  };
  /** Tracks already-synced Stage 10 equipment drop IDs to prevent duplicate imports. */
  readonly syncedDropKeys: readonly string[];
  /** Tracks cumulative gold gained via consumables inside inventory. */
  readonly consumableGoldEarned: number;
  /** Monotonic sequence counter for deterministic unique instance IDs. */
  readonly nextSeq: number;
  readonly updatedAt: string;
}

export type InventorySortKey = 'rarity' | 'power' | 'type' | 'name';

export interface InventoryFilterOptions {
  readonly type: ItemType | 'all';
  readonly rarity: Rarity | 'all';
  readonly onlyLocked: boolean;
  readonly onlyUnequipped: boolean;
  readonly search: string;
}

export type InventoryErrorCode =
  | 'INVENTORY_FULL'
  | 'ITEM_NOT_FOUND'
  | 'ITEM_LOCKED'
  | 'INVALID_SLOT'
  | 'NOT_EQUIPPABLE'
  | 'NOT_CONSUMABLE'
  | 'CANNOT_SALVAGE_EQUIPPED'
  | 'CANNOT_SALVAGE_QUEST'
  | 'INSUFFICIENT_MATERIALS';

export interface InventoryActionResult<T = InventoryState> {
  readonly ok: boolean;
  readonly state: InventoryState;
  readonly error?: InventoryErrorCode;
  readonly data?: T;
}

export interface ItemStatComparison {
  readonly candidatePower: number;
  readonly currentPower: number;
  readonly powerDelta: number;
  readonly stats: Record<StatKey, { candidate: number; current: number; delta: number }>;
}

export interface InventorySummaryStats {
  readonly usedBagSlots: number;
  readonly maxSlots: number;
  readonly equippedCount: number;
  readonly lockedCount: number;
}

export interface ComputedHeroGearSummary {
  readonly heroId: string;
  readonly stats: FullStatBundle;
  readonly gearScore: number;
  readonly equippedBySlot: Partial<Record<EquipmentSlot, OwnedItemInstance>>;
  readonly activeSets: readonly {
    readonly setId: string;
    readonly equippedCount: number;
    readonly bonus2Active: boolean;
    readonly bonus4Active: boolean;
  }[];
}

import type { Rarity } from '../../shared/types';

/**
 * All 10 supported RPG equipment slots.
 */
export const EQUIPMENT_SLOTS = [
  'mainHand',
  'offHand',
  'helmet',
  'chest',
  'gloves',
  'boots',
  'necklace',
  'ring1',
  'ring2',
  'relic',
] as const;

export type EquipmentSlot = (typeof EQUIPMENT_SLOTS)[number];

/**
 * All 12 RPG combat attributes affected by equipment and set bonuses.
 * Flat integer values: hp, attack, defense.
 * Decimal ratios (0.10 = +10%): critRate, critDamage, attackSpeed,
 * skillPower, accuracy, evasion, healing, elementalDamage, resistance.
 */
export const STAT_KEYS = [
  'attack',
  'defense',
  'hp',
  'critRate',
  'critDamage',
  'attackSpeed',
  'skillPower',
  'accuracy',
  'evasion',
  'healing',
  'elementalDamage',
  'resistance',
] as const;

export type StatKey = (typeof STAT_KEYS)[number];

export const PERCENT_STAT_KEYS: ReadonlySet<StatKey> = new Set<StatKey>([
  'critRate',
  'critDamage',
  'attackSpeed',
  'skillPower',
  'accuracy',
  'evasion',
  'healing',
  'elementalDamage',
  'resistance',
]);

export type StatBundle = Partial<Record<StatKey, number>>;

export type FullStatBundle = Record<StatKey, number>;

export interface EquipmentSetBonusTier {
  readonly requiredPieces: 2 | 4;
  readonly stats: StatBundle;
}

export interface EquipmentSetDefinition {
  readonly id: string;
  readonly localeKey: string;
  readonly accentHex: string;
  readonly bonuses: readonly EquipmentSetBonusTier[];
}

export interface ActiveSetBonusInfo {
  readonly setId: string;
  readonly equippedCount: number;
  readonly activeTiers: readonly EquipmentSetBonusTier[];
}

export interface EquipmentStatModifier {
  readonly stat: StatKey;
  readonly value: number;
  readonly mode: 'flat' | 'percent';
}

export interface EquipmentInstance {
  readonly id: string;
  readonly slot: EquipmentSlot;
  readonly rarity: Rarity;
  readonly enhancementLevel: number;
  readonly equippedBy?: string;
  readonly modifiers: readonly EquipmentStatModifier[];
}

export const EMPTY_FULL_STATS: FullStatBundle = {
  attack: 0,
  defense: 0,
  hp: 0,
  critRate: 0,
  critDamage: 0,
  attackSpeed: 0,
  skillPower: 0,
  accuracy: 0,
  evasion: 0,
  healing: 0,
  elementalDamage: 0,
  resistance: 0,
};

import type { EquipmentId, HeroId } from '../../shared/ids';
import type { Rarity } from '../../shared/types';

export type EquipmentSlot = 'weapon' | 'armor' | 'helm' | 'accessory' | 'relic';

export interface EquipmentStatModifier {
  readonly stat: 'hp' | 'attack' | 'defense' | 'speed' | 'critRate';
  readonly value: number;
  readonly mode: 'flat' | 'percent';
}

export interface EquipmentInstance {
  readonly id: EquipmentId;
  readonly slot: EquipmentSlot;
  readonly rarity: Rarity;
  readonly enhancementLevel: number;
  readonly equippedBy?: HeroId;
  readonly modifiers: readonly EquipmentStatModifier[];
}

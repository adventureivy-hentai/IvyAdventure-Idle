import { createStableId } from '../../shared/ids';
import type { BossDefinition } from './types';

export const BOSS_REGISTRY: readonly BossDefinition[] = [
  {
    id: createStableId('boss', 'eclipse_warden'),
    name: 'Eclipse Warden',
    spriteKey: 'sheet_boss_warden',
    animPrefix: 'warden',
    element: 'void',
    auraHex: '#e11d6b',
    maxHp: 1150,
    attack: 44,
    walkSpeed: 28,
    scale: 2.55,
  },
  {
    id: createStableId('boss', 'sylvan_reaver'),
    name: 'Sylvan Reaver',
    spriteKey: 'sheet_boss_sylvan_reaver',
    animPrefix: 'sylvan_reaver',
    element: 'arcane',
    auraHex: '#4ade80',
    maxHp: 1080,
    attack: 42,
    walkSpeed: 30,
    scale: 2.55,
  },
  {
    id: createStableId('boss', 'cursed_monarch'),
    name: 'Cursed Monarch',
    spriteKey: 'sheet_boss_cursed_monarch',
    animPrefix: 'cursed_monarch',
    element: 'crimson',
    auraHex: '#f5c451',
    maxHp: 1380,
    attack: 52,
    walkSpeed: 27,
    scale: 2.6,
  },
  {
    id: createStableId('boss', 'abyssal_sovereign'),
    name: 'Abyssal Sovereign',
    spriteKey: 'sheet_boss_abyssal_sovereign',
    animPrefix: 'abyssal_sovereign',
    element: 'void',
    auraHex: '#f97316',
    maxHp: 1720,
    attack: 62,
    walkSpeed: 25,
    scale: 2.7,
  },
];

export function getBossById(id: string): BossDefinition | undefined {
  return BOSS_REGISTRY.find((b) => b.id === id);
}

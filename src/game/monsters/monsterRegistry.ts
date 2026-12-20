import { createStableId } from '../../shared/ids';
import type { MonsterDefinition } from './types';

export const MONSTER_REGISTRY: readonly MonsterDefinition[] = [
  {
    id: createStableId('mon', 'wisp_stalker'),
    name: 'Wisp Stalker',
    spriteKey: 'sheet_mon_wisp',
    animPrefix: 'wisp',
    element: 'astral',
    scale: 1.9,
    hoverAmplitude: 4,
    maxHp: 210,
    attack: 22,
    walkSpeed: 42,
    stopOffsetX: 345,
    isRanged: true,
  },
  {
    id: createStableId('mon', 'gloom_hound'),
    name: 'Gloom Hound',
    spriteKey: 'sheet_mon_hound',
    animPrefix: 'hound',
    element: 'shadow',
    scale: 2.0,
    hoverAmplitude: 0,
    maxHp: 260,
    attack: 26,
    walkSpeed: 54,
    stopOffsetX: 292,
  },
  {
    id: createStableId('mon', 'bone_sentinel'),
    name: 'Bone Sentinel',
    spriteKey: 'sheet_mon_sentinel',
    animPrefix: 'sentinel',
    element: 'crimson',
    scale: 2.05,
    hoverAmplitude: 0,
    maxHp: 390,
    attack: 30,
    walkSpeed: 32,
    stopOffsetX: 318,
  },
];

export function getMonsterById(id: string): MonsterDefinition | undefined {
  return MONSTER_REGISTRY.find((m) => m.id === id);
}

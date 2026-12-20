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
];

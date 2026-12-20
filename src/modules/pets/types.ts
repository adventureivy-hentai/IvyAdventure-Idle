import type { PetId } from '../../shared/ids';
import type { ElementType, Rarity } from '../../shared/types';

export interface PetCompanionDefinition {
  readonly id: PetId;
  readonly element: ElementType;
  readonly rarity: Rarity;
  readonly passiveBonusKey: string;
  readonly spriteKey: string;
}

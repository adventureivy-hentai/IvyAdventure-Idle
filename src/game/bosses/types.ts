import type { BossId } from '../../shared/ids';
import type { ElementType } from '../../shared/types';

export interface BossDefinition {
  readonly id: BossId;
  readonly name: string;
  readonly spriteKey: string;
  readonly animPrefix: string;
  readonly element: ElementType;
  readonly auraHex: string;
  readonly maxHp: number;
  readonly attack: number;
  readonly walkSpeed: number;
  readonly scale: number;
}

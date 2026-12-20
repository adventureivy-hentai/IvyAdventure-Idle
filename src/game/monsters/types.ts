import type { MonsterId } from '../../shared/ids';
import type { ElementType } from '../../shared/types';

export interface MonsterDefinition {
  readonly id: MonsterId;
  readonly name: string;
  readonly spriteKey: string;
  readonly animPrefix: string;
  readonly element: ElementType;
  readonly scale: number;
  readonly hoverAmplitude: number;
  readonly maxHp: number;
  readonly attack: number;
  readonly walkSpeed: number;
  readonly stopOffsetX: number;
  readonly isRanged?: boolean;
}

export type DamageKind = 'physical' | 'astral' | 'shadow' | 'critical';

export interface CombatPreviewEvent {
  readonly attackerId: string;
  readonly targetId: string;
  readonly damage: number;
  readonly kind: DamageKind;
  readonly timestamp: number;
}

export interface CombatUnitPosition {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly team: 'ally' | 'enemy';
}

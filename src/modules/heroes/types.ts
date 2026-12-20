import type { ElementType, Rarity } from '../../shared/types';
import type { AnimationId, HeroId } from '../../shared/ids';

export type HeroRole = 'vanguard' | 'striker' | 'arcanist' | 'support';

export type HeroLocaleKey =
  | 'hero_lyra_crimson'
  | 'hero_kael_shadow'
  | 'hero_soren_gale'
  | 'hero_mira_thorn'
  | 'hero_vael_astral';

export interface HeroStatsBaseline {
  readonly maxHp: number;
  readonly attack: number;
  readonly defense: number;
  readonly attackSpeed: number;
  readonly critRate: number;
}

export interface HeroDefinition {
  readonly id: HeroId;
  readonly localeKey: HeroLocaleKey;
  readonly role: HeroRole;
  readonly element: ElementType;
  readonly rarity: Rarity;
  readonly spriteKey: string;
  readonly accentHex: string;
  readonly attackStyle: 'melee' | 'ranged';
  readonly idleAnimationId: AnimationId;
  readonly attackAnimationId: AnimationId;
  readonly hitAnimationId: AnimationId;
  readonly baseStats: HeroStatsBaseline;
}

import type { ElementType } from '../../shared/types';

export type CombatState =
  | 'Idle'
  | 'Moving'
  | 'Attacking'
  | 'Casting'
  | 'TakingDamage'
  | 'Dead'
  | 'Victory';

export type TeamSide = 'ally' | 'enemy';

export type StatusEffectType = 'burn' | 'bleed' | 'chill' | 'curse' | 'atk_up' | 'def_up';

export interface StatusEffectSpec {
  readonly type: StatusEffectType;
  readonly durationMs: number;
  readonly tickIntervalMs?: number;
  /** Flat % or absolute potency depending on effect type. */
  readonly potency: number;
}

export interface ActiveStatusEffect {
  readonly id: string;
  readonly type: StatusEffectType;
  readonly sourceId: string;
  remainingMs: number;
  readonly tickIntervalMs: number;
  tickTimerMs: number;
  readonly potency: number;
}

export type SkillTargetMode = 'single_enemy' | 'all_enemies' | 'lowest_ally' | 'all_allies';

export interface SkillDefinition {
  readonly id: string;
  readonly name: string;
  readonly cooldownMs: number;
  readonly powerMultiplier: number;
  readonly element: ElementType;
  readonly target: SkillTargetMode;
  readonly healRatio?: number;
  readonly shieldRatio?: number;
  readonly statusEffect?: StatusEffectSpec;
}

export interface PassiveDefinition {
  readonly id: string;
  readonly name: string;
  readonly trigger: 'on_battle_start' | 'on_crit' | 'on_kill';
  readonly description: string;
  readonly partyShieldRatio?: number;
  readonly selfHealRatio?: number;
  readonly applyStatus?: StatusEffectSpec;
}

export interface HeroCombatBonus {
  readonly attack: number;
  readonly defense: number;
  readonly hp: number;
  readonly critRate: number;
  readonly critDamage: number;
  readonly attackSpeed: number;
  readonly skillPower: number;
  readonly accuracy: number;
  readonly evasion: number;
  readonly healing: number;
  readonly elementalDamage: number;
  readonly resistance: number;
}

export interface CombatUnit {
  readonly id: string;
  readonly characterId: string;
  readonly name: string;
  readonly team: TeamSide;
  readonly element: ElementType;
  readonly attackStyle: 'melee' | 'ranged';
  readonly isElite: boolean;
  readonly isBoss: boolean;
  readonly accentHex: string;

  // Base + equipment effective stats
  maxHp: number;
  hp: number;
  shield: number;
  attack: number;
  defense: number;
  attackSpeed: number;
  critRate: number;
  critDamage: number;
  resistance: number; // 0..0.75 elemental resistance
  skillPower: number; // bonus multiplier (0.15 = +15%)
  accuracy: number; // bonus hit chance ratio
  evasion: number; // bonus dodge chance ratio
  healingBonus: number; // bonus heal output ratio
  elementalDamageBonus: number; // bonus elemental dmg ratio

  // Abilities & statuses
  readonly skills: readonly SkillDefinition[];
  readonly passives: readonly PassiveDefinition[];
  readonly skillCooldowns: Record<string, number>;
  readonly statuses: ActiveStatusEffect[];

  // State machine & movement
  state: CombatState;
  stateTimerMs: number;
  attackTimerMs: number;
  positionX: number;
  positionY: number;
  readonly homeX: number;
  readonly homeY: number;
  targetX: number;
  readonly moveSpeed: number;
  readonly hoverAmplitude: number;
}

export interface DamageCalculationResult {
  readonly raw: number;
  readonly mitigated: number;
  readonly finalDamage: number;
  readonly shieldAbsorbed: number;
  readonly hpLost: number;
  readonly isCrit: boolean;
  readonly evaded?: boolean;
  readonly elementalMult: number;
}

export interface UnitDamageStats {
  readonly unitId: string;
  readonly characterId: string;
  readonly name: string;
  readonly team: TeamSide;
  damageDealt: number;
  damageTaken: number;
  healingDone: number;
  shieldsGranted: number;
  critsLanded: number;
  kills: number;
}

export type CombatLogKind =
  | 'attack'
  | 'skill'
  | 'heal'
  | 'shield'
  | 'status'
  | 'passive'
  | 'death'
  | 'wave';

export interface CombatLogEntry {
  readonly id: number;
  readonly timeSec: number;
  readonly kind: CombatLogKind;
  readonly message: string;
  readonly isCrit?: boolean;
  readonly value?: number;
  readonly templateKey?:
    | 'wave_start'
    | 'wave_start_elite'
    | 'wave_start_boss'
    | 'wave_cleared'
    | 'stage_cleared'
    | 'defeat_reset'
    | 'passive_shield'
    | 'hit'
    | 'hit_crit'
    | 'defeated'
    | 'defeated_by';
  readonly templateVars?: Readonly<Record<string, string | number>>;
}

export interface HeroHudSnapshot {
  readonly id: string;
  readonly characterId: string;
  readonly name: string;
  readonly hp: number;
  readonly maxHp: number;
  readonly shield: number;
  readonly attack: number;
  readonly defense: number;
  readonly attackSpeed: number;
  readonly critRate: number;
  readonly critDamage?: number;
  readonly skillPower?: number;
  readonly accuracy?: number;
  readonly evasion?: number;
  readonly healingBonus?: number;
  readonly elementalDamageBonus?: number;
  readonly resistance?: number;
  readonly combatPower: number;
  readonly state: CombatState;
  readonly level: number;
}

export type EncounterMode = 'campaign' | 'region_stage' | 'dungeon' | 'tower';

export interface EncounterConfig {
  readonly mode: EncounterMode;
  readonly regionId?: string;
  readonly dungeonId?: string;
  readonly difficulty?: string;
  readonly towerFloor?: number;
  readonly biomeKey: string;
  readonly stageNumber: number;
  readonly monsterPool: readonly string[];
  readonly eliteMonsterId?: string;
  readonly bossId: string;
  readonly difficultyScale: number;
  readonly wavesCount?: number;
  readonly loopOnVictory?: boolean;
}

export interface CombatHudSnapshot {
  readonly stage: number;
  readonly wave: number;
  readonly totalWaves: number;
  readonly defeatedInWave: number;
  readonly totalInWave: number;
  readonly waveTransition: boolean;
  readonly encounterMode: EncounterMode;
  readonly regionId?: string;
  readonly dungeonId?: string;
  readonly dungeonDifficulty?: string;
  readonly towerFloor?: number;
  readonly boss: {
    readonly characterId?: string;
    readonly name: string;
    readonly hp: number;
    readonly maxHp: number;
    readonly shield: number;
  } | null;
  readonly alliesAlive: number;
  readonly alliesTotal: number;
  readonly dpsEstimate: number;
  readonly heroes: readonly HeroHudSnapshot[];
  readonly stats: readonly UnitDamageStats[];
  readonly recentLogs: readonly CombatLogEntry[];
}

export type CombatEvent =
  | { type: 'state_changed'; unitId: string; prev: CombatState; next: CombatState }
  | { type: 'unit_spawned'; unit: CombatUnit }
  | { type: 'attack'; attackerId: string; targetId: string; style: 'melee' | 'ranged'; element: ElementType; accentHex: string }
  | { type: 'skill_cast'; casterId: string; skill: SkillDefinition; targetIds: readonly string[]; accentHex: string }
  | { type: 'damage'; sourceId: string; targetId: string; element: ElementType; result: DamageCalculationResult; isDoT?: boolean }
  | { type: 'heal'; sourceId: string; targetId: string; amount: number; isCrit: boolean }
  | { type: 'shield_applied'; sourceId: string; targetId: string; amount: number; totalShield: number }
  | { type: 'status_applied'; sourceId: string; targetId: string; status: StatusEffectType }
  | { type: 'status_expired'; targetId: string; status: StatusEffectType }
  | { type: 'passive_triggered'; unitId: string; passiveName: string }
  | { type: 'unit_died'; unitId: string; killerId?: string }
  | { type: 'wave_started'; stage: number; wave: number; totalWaves: number; hasElite: boolean; hasBoss: boolean }
  | { type: 'wave_cleared'; stage: number; wave: number }
  | { type: 'stage_cleared'; stage: number }
  | { type: 'defeat_reset'; stage: number }
  | {
      type: 'encounter_completed';
      victory: boolean;
      mode: EncounterMode;
      regionId?: string;
      dungeonId?: string;
      difficulty?: string;
      towerFloor?: number;
      stage: number;
      elapsedSec: number;
      bossId?: string;
      bossDefeated: boolean;
      stats: readonly UnitDamageStats[];
    };

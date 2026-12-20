import type { ElementType } from '../../shared/types';
import { getElementalMultiplier } from './elementalMatrix';
import type { CombatUnit, DamageCalculationResult } from './types';

export type RngFn = () => number;

export function getEffectiveAttack(unit: CombatUnit): number {
  let mult = 1;
  for (const s of unit.statuses) {
    if (s.type === 'atk_up') mult += s.potency;
    if (s.type === 'curse') mult -= s.potency;
  }
  return Math.max(1, unit.attack * Math.max(0.4, mult));
}

export function getEffectiveDefense(unit: CombatUnit): number {
  let mult = 1;
  for (const s of unit.statuses) {
    if (s.type === 'def_up') mult += s.potency;
    if (s.type === 'curse') mult -= s.potency * 0.5;
  }
  return Math.max(0, unit.defense * Math.max(0.3, mult));
}

export function getEffectiveAttackSpeed(unit: CombatUnit): number {
  let mult = 1;
  for (const s of unit.statuses) {
    if (s.type === 'chill') mult -= s.potency;
  }
  return Math.max(0.35, unit.attackSpeed * mult);
}

/**
 * Asymptotic armor mitigation: 100 / (100 + defense).
 * Combined with elemental resistance clamped to [0, 0.65].
 */
export function calculateMitigationFactor(defense: number, resistance: number): number {
  const armorFactor = 100 / (100 + Math.max(0, defense));
  const clampedRes = Math.max(0, Math.min(0.65, resistance));
  return armorFactor * (1 - clampedRes);
}

export function rollCritical(critRate: number, rng: RngFn): boolean {
  return rng() < Math.max(0, Math.min(1, critRate));
}

export function calculateFinalDamage(
  attacker: CombatUnit,
  defender: CombatUnit,
  powerMultiplier: number,
  element: ElementType,
  rng: RngFn = Math.random,
  isSkill = false,
): DamageCalculationResult {
  // Accuracy vs Evasion hit check (bounded so neither becomes unfair)
  const hitChance = Math.max(0.65, Math.min(1, 0.95 + attacker.accuracy - defender.evasion));
  if (rng() > hitChance) {
    return {
      raw: 0,
      mitigated: 0,
      finalDamage: 0,
      shieldAbsorbed: 0,
      hpLost: 0,
      isCrit: false,
      evaded: true,
      elementalMult: 1,
    };
  }

  const effAtk = getEffectiveAttack(attacker);
  const effDef = getEffectiveDefense(defender);
  const elementalMult = getElementalMultiplier(element, defender.element);
  const elemBonusMult = 1 + Math.max(0, attacker.elementalDamageBonus);
  const skillBonusMult = isSkill ? 1 + Math.max(0, attacker.skillPower) : 1;
  const variance = 0.94 + rng() * 0.12; // subtle +/- 6% roll

  const raw = effAtk * powerMultiplier * skillBonusMult * elementalMult * elemBonusMult * variance;
  const isCrit = rollCritical(attacker.critRate, rng);
  const critMult = isCrit ? attacker.critDamage : 1.0;

  const mitigated = raw * critMult * calculateMitigationFactor(effDef, defender.resistance);
  const finalDamage = Math.max(1, Math.round(mitigated));

  const shieldAbsorbed = Math.min(defender.shield, finalDamage);
  const hpLost = Math.max(0, finalDamage - shieldAbsorbed);

  return {
    raw: Math.round(raw),
    mitigated: Math.round(mitigated),
    finalDamage,
    shieldAbsorbed,
    hpLost,
    isCrit,
    evaded: false,
    elementalMult,
  };
}

export function calculateDotDamage(potency: number, defender: CombatUnit): DamageCalculationResult {
  const effDef = getEffectiveDefense(defender);
  const raw = Math.max(1, potency);
  const mitigated = raw * calculateMitigationFactor(effDef * 0.35, defender.resistance * 0.5);
  const finalDamage = Math.max(1, Math.round(mitigated));
  const shieldAbsorbed = Math.min(defender.shield, finalDamage);
  const hpLost = Math.max(0, finalDamage - shieldAbsorbed);

  return {
    raw: Math.round(raw),
    mitigated: Math.round(mitigated),
    finalDamage,
    shieldAbsorbed,
    hpLost,
    isCrit: false,
    elementalMult: 1,
  };
}

export function calculateHealing(
  caster: CombatUnit,
  healRatio: number,
  rng: RngFn = Math.random,
): { amount: number; isCrit: boolean } {
  const effAtk = getEffectiveAttack(caster);
  const healMult = 1 + Math.max(0, caster.healingBonus);
  const isCrit = rollCritical(caster.critRate * 0.6, rng);
  const mult = isCrit ? 1.5 : 1;
  return {
    amount: Math.max(1, Math.round(effAtk * healRatio * healMult * mult)),
    isCrit,
  };
}

export function calculateShield(caster: CombatUnit, shieldRatio: number): number {
  return Math.max(1, Math.round((caster.maxHp * shieldRatio + caster.attack * 0.4) * (1 + Math.max(0, caster.healingBonus * 0.5))));
}

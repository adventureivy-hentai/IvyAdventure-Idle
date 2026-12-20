import { CombatEngine } from '../../game/combat/CombatEngine';
import type { EncounterConfig, HeroCombatBonus, UnitDamageStats } from '../../game/combat/types';

export interface SimulatedEncounterOutcome {
  readonly victory: boolean;
  readonly elapsedSec: number;
  readonly bossDefeated: boolean;
  readonly stats: readonly UnitDamageStats[];
}

/**
 * Executes a region stage, dungeon, or tower encounter deterministically through
 * the shared CombatEngine using the player's actual hero + equipment stats.
 */
export function runHeadlessCombatEncounter(
  config: EncounterConfig,
  heroBonuses: Record<string, HeroCombatBonus>,
): SimulatedEncounterOutcome {
  const engine = new CombatEngine();
  engine.applyHeroEquipmentBonuses(heroBonuses);
  engine.configureEncounter({ ...config, loopOnVictory: false });

  let result: { victory: boolean; elapsedSec: number; bossDefeated: boolean; stats: readonly UnitDamageStats[] } | null =
    null;

  const off = engine.onEvent((ev) => {
    if (ev.type === 'encounter_completed') {
      result = {
        victory: ev.victory,
        elapsedSec: ev.elapsedSec,
        bossDefeated: ev.bossDefeated,
        stats: ev.stats,
      };
    }
  });

  // Cap simulated ticks at 180s game-time so battles always terminate deterministically
  const stepMs = 100;
  const maxSteps = 1800;
  for (let i = 0; i < maxSteps && !result; i++) {
    engine.tick(stepMs);
  }
  off();

  if (result) {
    return result;
  }

  const snap = engine.getHudSnapshot();
  return {
    victory: false,
    elapsedSec: 180,
    bossDefeated: false,
    stats: snap.stats,
  };
}

import type { EncounterConfig } from '../../game/combat/types';
import type { TowerMilestoneDefinition, WorldProgressionState } from '../world/types';
import {
  TOWER_BIOME_ROTATION,
  TOWER_BOSS_ROTATION,
  TOWER_MILESTONE_MAP,
} from './towerCatalog';
import type { TowerFloorBlueprint } from './types';

export function getTowerFloorBlueprint(floor: number): TowerFloorBlueprint {
  const safeFloor = Math.max(1, Math.floor(floor));
  const tierIdx = Math.floor((safeFloor - 1) / 5);
  const biomeKey = TOWER_BIOME_ROTATION[tierIdx % TOWER_BIOME_ROTATION.length];
  const bossId = TOWER_BOSS_ROTATION[tierIdx % TOWER_BOSS_ROTATION.length];
  const isBossFloor = safeFloor % 5 === 0;

  let monsterPool: readonly string[];
  let eliteMonsterId: string;
  if (biomeKey === 'forgotten_forest') {
    monsterPool = ['mon_thorn_treant', 'mon_wisp_stalker', 'mon_gloom_hound'];
    eliteMonsterId = 'mon_thorn_treant';
  } else if (biomeKey === 'cursed_kingdom') {
    monsterPool = ['mon_plague_wraith', 'mon_bone_sentinel', 'mon_gloom_hound'];
    eliteMonsterId = 'mon_plague_wraith';
  } else if (biomeKey === 'abyssal_fortress') {
    monsterPool = ['mon_abyssal_knight', 'mon_plague_wraith', 'mon_bone_sentinel'];
    eliteMonsterId = 'mon_abyssal_knight';
  } else {
    monsterPool = ['mon_wisp_stalker', 'mon_gloom_hound', 'mon_bone_sentinel'];
    eliteMonsterId = 'mon_bone_sentinel';
  }

  const difficultyScale =
    Math.round((0.88 + (safeFloor - 1) * 0.14 + (isBossFloor ? 0.12 : 0)) * 100) / 100;
  const recommendedPower = Math.round(1650 + (safeFloor - 1) * 235 + (isBossFloor ? 250 : 0));

  return {
    floor: safeFloor,
    biomeKey,
    isBossFloor,
    difficultyScale,
    recommendedPower,
    monsterPool,
    eliteMonsterId,
    bossId,
    goldReward: Math.round(140 + safeFloor * 52 + (isBossFloor ? 180 : 0)),
    xpReward: Math.round(110 + safeFloor * 44 + (isBossFloor ? 140 : 0)),
    milestone: TOWER_MILESTONE_MAP.get(safeFloor),
  };
}

export function buildTowerEncounterConfig(floor: number): EncounterConfig {
  const bp = getTowerFloorBlueprint(floor);
  return {
    mode: 'tower',
    towerFloor: bp.floor,
    biomeKey: bp.biomeKey,
    stageNumber: bp.floor,
    monsterPool: bp.monsterPool,
    eliteMonsterId: bp.eliteMonsterId,
    bossId: bp.bossId,
    difficultyScale: bp.difficultyScale,
    wavesCount: bp.isBossFloor ? 2 : 1,
    loopOnVictory: false,
  };
}

export function applyTowerFloorClearToState(
  state: WorldProgressionState,
  floor: number,
): WorldProgressionState {
  const cleanFloor = Math.max(1, Math.floor(floor));
  return {
    ...state,
    towerHighestClearedFloor: Math.max(state.towerHighestClearedFloor, cleanFloor),
    totalEncountersCompleted: state.totalEncountersCompleted + 1,
  };
}

export function canClaimTowerMilestone(
  state: WorldProgressionState,
  floor: number,
): { ok: true; milestone: TowerMilestoneDefinition } | { ok: false; reason: 'NOT_FOUND' | 'NOT_REACHED' | 'ALREADY_CLAIMED' } {
  const milestone = TOWER_MILESTONE_MAP.get(floor);
  if (!milestone) return { ok: false, reason: 'NOT_FOUND' };
  if (state.towerHighestClearedFloor < floor) return { ok: false, reason: 'NOT_REACHED' };
  if (state.towerClaimedMilestones.includes(floor)) return { ok: false, reason: 'ALREADY_CLAIMED' };
  return { ok: true, milestone };
}

export function applyTowerMilestoneClaimToState(
  state: WorldProgressionState,
  floor: number,
): WorldProgressionState {
  if (state.towerClaimedMilestones.includes(floor)) return state;
  return {
    ...state,
    towerClaimedMilestones: [...state.towerClaimedMilestones, floor].sort((a, b) => a - b),
  };
}

import type { EncounterConfig } from '../../game/combat/types';
import { REGION_CATALOG, getRegionById } from './worldCatalog';
import type { RegionDefinition, RegionStageDefinition, WorldProgressionState } from './types';

export function isRegionUnlocked(
  region: RegionDefinition,
  regionHighestStageCleared: Readonly<Record<string, number>>,
): boolean {
  const cond = region.unlockCondition;
  if (cond.type === 'always') return true;
  if (cond.type === 'clear_region_stage' && cond.requiredRegionId) {
    const cleared = regionHighestStageCleared[cond.requiredRegionId] ?? 0;
    return cleared >= (cond.requiredStage ?? 1);
  }
  return false;
}

export function isRegionStageUnlocked(
  region: RegionDefinition,
  stageIndex: number,
  regionHighestStageCleared: Readonly<Record<string, number>>,
): boolean {
  if (!isRegionUnlocked(region, regionHighestStageCleared)) return false;
  if (stageIndex <= 1) return true;
  const clearedInRegion = regionHighestStageCleared[region.id] ?? 0;
  return clearedInRegion >= stageIndex - 1;
}

export function getHighestUnlockedRegionStageSum(
  regionHighestStageCleared: Readonly<Record<string, number>>,
): number {
  let sum = 0;
  for (const region of REGION_CATALOG) {
    sum += regionHighestStageCleared[region.id] ?? 0;
  }
  return sum;
}

export function buildRegionEncounterConfig(
  regionId: string,
  stageIndex: number,
): EncounterConfig | null {
  const region = getRegionById(regionId);
  if (!region) return null;
  const stageDef = region.stages.find((s) => s.stageIndex === stageIndex);
  if (!stageDef) return null;

  return {
    mode: 'region_stage',
    regionId: region.id,
    biomeKey: region.biomeKey,
    stageNumber: stageDef.stageIndex,
    monsterPool: stageDef.monsterPool,
    eliteMonsterId: stageDef.eliteMonsterId,
    bossId: stageDef.bossId,
    difficultyScale: stageDef.difficultyScale,
    wavesCount: 3,
    loopOnVictory: false,
  };
}

export function computeRegionStageRewards(
  region: RegionDefinition,
  stageDef: RegionStageDefinition,
  isFirstClear: boolean,
): {
  goldEarned: number;
  xpEarned: number;
  gemsEarned: number;
  itemsGranted: Array<{ itemId: string; quantity: number }>;
} {
  const itemsGranted: Array<{ itemId: string; quantity: number }> = [
    { itemId: region.uniqueMaterialId, quantity: stageDef.materialCount },
  ];

  // Supplemental crafting materials
  if (region.order === 1) {
    itemsGranted.push({ itemId: 'item_obsidian_shard', quantity: 2 + stageDef.stageIndex });
  } else if (region.order === 2) {
    itemsGranted.push({ itemId: 'item_rose_essence', quantity: 2 + Math.floor(stageDef.stageIndex / 2) });
  } else {
    itemsGranted.push({ itemId: 'item_void_dust', quantity: 2 + Math.floor(stageDef.stageIndex / 2) });
  }

  // First clear bonus equipment drop or cyclic stage gear drop
  if (stageDef.guaranteedGearItemId && isFirstClear) {
    itemsGranted.push({ itemId: stageDef.guaranteedGearItemId, quantity: 1 });
  } else if (stageDef.stageIndex >= 3 && region.equipmentDropIds.length > 0) {
    const pick = region.equipmentDropIds[(stageDef.stageIndex - 1) % region.equipmentDropIds.length];
    itemsGranted.push({ itemId: pick, quantity: 1 });
  }

  return {
    goldEarned: isFirstClear ? Math.round(stageDef.goldReward * 1.35) : stageDef.goldReward,
    xpEarned: isFirstClear ? Math.round(stageDef.xpReward * 1.35) : stageDef.xpReward,
    gemsEarned: isFirstClear ? 15 + stageDef.stageIndex * 5 : 0,
    itemsGranted,
  };
}

export function applyRegionStageClearToState(
  state: WorldProgressionState,
  regionId: string,
  stageIndex: number,
): WorldProgressionState {
  const prevCleared = state.regionHighestStageCleared[regionId] ?? 0;
  return {
    ...state,
    regionHighestStageCleared: {
      ...state.regionHighestStageCleared,
      [regionId]: Math.max(prevCleared, stageIndex),
    },
    totalEncountersCompleted: state.totalEncountersCompleted + 1,
  };
}

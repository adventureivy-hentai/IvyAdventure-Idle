import type { HeroCombatBonus } from '../../game/combat/types';
import type { FullStatBundle } from '../equipment/types';
import type { ForgeProgressionState } from '../forge/types';
import { STARTER_HERO_REGISTRY } from '../heroes';
import { getItemDefinition } from '../inventory/itemCatalog';
import { computeHeroEquipmentSummary } from '../inventory/inventoryLogic';
import type { InventoryState } from '../inventory/types';
import { getRegionById } from '../world/worldCatalog';
import { isRegionUnlocked } from '../world/worldLogic';
import type { WorldProgressionState } from '../world/types';
import { ACHIEVEMENT_CATALOG, getAchievementById } from './achievementCatalog';
import { PET_CATALOG, getPetById } from './petCatalog';
import { QUEST_CATALOG, getQuestById } from './questCatalog';
import { DEFAULT_UNLOCKED_REWARD_IDS, getCosmeticRewardById } from './rewardCatalog';
import { STORY_CHAPTER_CATALOG } from './storyCatalog';
import type {
  AchievementDefinition,
  AchievementMetricKey,
  CosmeticRewardCategory,
  OwnedPetState,
  PetDefinition,
  PlayerProgressionState,
  ProgressionCounters,
  ProgressionReceiptPayload,
  QuestDefinitionV2,
  QuestMetricKey,
} from './types';

export const PROGRESSION_SCHEMA_VERSION = 1;

export function getUtcDateKey(ms: number = Date.now()): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Computes ISO-8601 UTC week key formatted as YYYY-Www (e.g., 2026-W51).
 */
export function getUtcIsoWeekKey(ms: number = Date.now()): string {
  const d = new Date(ms);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createInitialCounters(nowMs: number = Date.now()): ProgressionCounters {
  return {
    totalEnemiesDefeated: 0,
    totalWavesCleared: 0,
    totalBossesDefeated: 0,
    bossesDefeatedById: {},
    totalGuildTributes: 0,
    totalSocialSalutes: 0,
    dailyDateKey: getUtcDateKey(nowMs),
    dailyEnemiesDefeated: 0,
    dailyWavesCleared: 0,
    dailyForgeOps: 0,
    dailyDungeonRuns: 0,
    weeklyKey: getUtcIsoWeekKey(nowMs),
    weeklyEnemiesDefeated: 0,
    weeklyDungeonRuns: 0,
    weeklyForgeOps: 0,
    weeklyTowerClears: 0,
  };
}

export function createInitialProgressionState(nowMs: number = Date.now()): PlayerProgressionState {
  return {
    schemaVersion: PROGRESSION_SCHEMA_VERSION,
    bonusGems: 0,
    counters: createInitialCounters(nowMs),
    claimedQuestIds: [],
    claimedDailyQuestIds: [],
    claimedWeeklyQuestIds: [],
    claimedAchievementIds: [],
    unlockedRewardIds: [...DEFAULT_UNLOCKED_REWARD_IDS],
    ownedPets: {},
    activePetId: null,
    loadout: {
      activeTitleId: null,
      activeAvatarId: null,
      activeFrameId: 'reward_frame_iron',
      activeSkinId: null,
      activeEmblemId: null,
      activeEffectId: null,
    },
    lastServerSyncIso: null,
    lastServerTimestampMs: null,
  };
}

/**
 * Resets daily and/or weekly quest buckets whenever server time crosses UTC day / ISO week boundaries.
 */
export function refreshQuestResetsIfNeeded(
  state: PlayerProgressionState,
  authoritativeNowMs: number = Date.now(),
): { nextState: PlayerProgressionState; dailyReset: boolean; weeklyReset: boolean } {
  const nextDateKey = getUtcDateKey(authoritativeNowMs);
  const nextWeekKey = getUtcIsoWeekKey(authoritativeNowMs);
  const dailyReset = state.counters.dailyDateKey !== nextDateKey;
  const weeklyReset = state.counters.weeklyKey !== nextWeekKey;

  if (!dailyReset && !weeklyReset) {
    return {
      nextState: {
        ...state,
        lastServerTimestampMs: authoritativeNowMs,
        lastServerSyncIso: new Date(authoritativeNowMs).toISOString(),
      },
      dailyReset: false,
      weeklyReset: false,
    };
  }

  return {
    nextState: {
      ...state,
      counters: {
        ...state.counters,
        ...(dailyReset
          ? {
              dailyDateKey: nextDateKey,
              dailyEnemiesDefeated: 0,
              dailyWavesCleared: 0,
              dailyForgeOps: 0,
              dailyDungeonRuns: 0,
            }
          : {}),
        ...(weeklyReset
          ? {
              weeklyKey: nextWeekKey,
              weeklyEnemiesDefeated: 0,
              weeklyDungeonRuns: 0,
              weeklyForgeOps: 0,
              weeklyTowerClears: 0,
            }
          : {}),
      },
      claimedDailyQuestIds: dailyReset ? [] : state.claimedDailyQuestIds,
      claimedWeeklyQuestIds: weeklyReset ? [] : state.claimedWeeklyQuestIds,
      lastServerTimestampMs: authoritativeNowMs,
      lastServerSyncIso: new Date(authoritativeNowMs).toISOString(),
    },
    dailyReset,
    weeklyReset,
  };
}

export interface ProgressionExternalSources {
  readonly worldState: WorldProgressionState;
  readonly inventory: InventoryState;
  readonly forgeState: ForgeProgressionState;
  readonly commanderLevel: number;
  readonly hasCustomizedProfile: boolean;
}

export function getQuestMetricValue(
  metric: QuestMetricKey,
  prog: PlayerProgressionState,
  ext: ProgressionExternalSources,
): number {
  const c = prog.counters;
  const cleared = ext.worldState.regionHighestStageCleared;
  const ownedPetCount = Object.keys(prog.ownedPets).length;

  switch (metric) {
    case 'story_forest_cleared':
      return (cleared['region_forgotten_forest'] ?? 0) >= 1 ? 1 : 0;
    case 'story_sylvan_boss':
      return (c.bossesDefeatedById['boss_sylvan_reaver'] ?? 0) >= 1 ||
        (cleared['region_forgotten_forest'] ?? 0) >= 3
        ? 1
        : 0;
    case 'story_kingdom_entered':
      return (cleared['region_cursed_kingdom'] ?? 0) >= 1 ? 1 : 0;
    case 'story_monarch_boss':
      return (c.bossesDefeatedById['boss_cursed_monarch'] ?? 0) >= 1 ||
        (cleared['region_cursed_kingdom'] ?? 0) >= 3
        ? 1
        : 0;
    case 'story_fortress_entered':
      return (cleared['region_abyssal_fortress'] ?? 0) >= 1 ? 1 : 0;
    case 'story_sovereign_boss':
      return (c.bossesDefeatedById['boss_abyssal_sovereign'] ?? 0) >= 1 ||
        (cleared['region_abyssal_fortress'] ?? 0) >= 3
        ? 1
        : 0;
    case 'story_tower_5':
      return ext.worldState.towerHighestClearedFloor >= 5 ? 1 : 0;
    case 'daily_enemies_defeated':
      return c.dailyEnemiesDefeated;
    case 'daily_waves_cleared':
      return c.dailyWavesCleared;
    case 'daily_forge_ops':
      return c.dailyForgeOps;
    case 'daily_dungeon_runs':
      return c.dailyDungeonRuns;
    case 'weekly_enemies_defeated':
      return c.weeklyEnemiesDefeated;
    case 'weekly_dungeon_runs':
      return c.weeklyDungeonRuns;
    case 'weekly_forge_ops':
      return c.weeklyForgeOps;
    case 'weekly_tower_clears':
      return c.weeklyTowerClears;
    case 'exploration_total_stages':
      return Object.values(cleared).reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0);
    case 'exploration_regions_unlocked': {
      let count = 0;
      for (const rId of [
        'region_forgotten_forest',
        'region_cursed_kingdom',
        'region_abyssal_fortress',
      ]) {
        const reg = getRegionById(rId);
        if (reg && isRegionUnlocked(reg, cleared)) count += 1;
      }
      return count;
    }
    case 'hero_equipped_count':
      return ext.inventory.items.filter((i) => i.equippedBy !== null).length;
    case 'hero_commander_level':
      return Math.max(1, ext.commanderLevel);
    case 'pets_unlocked_count':
      return ownedPetCount;
    case 'forge_total_ops':
      return ext.forgeState.totalOperations;
    case 'forge_level':
      return ext.forgeState.forgeLevel;
    case 'dungeon_total_wins':
      return ext.worldState.dungeonHistory.filter((h) => h.victory).length;
    case 'guild_tributes':
      return c.totalGuildTributes;
    default:
      return 0;
  }
}

export function getAchievementMetricValue(
  metric: AchievementMetricKey,
  prog: PlayerProgressionState,
  ext: ProgressionExternalSources,
): number {
  const c = prog.counters;
  const cleared = ext.worldState.regionHighestStageCleared;

  switch (metric) {
    case 'total_enemies_defeated':
      return c.totalEnemiesDefeated;
    case 'total_waves_cleared':
      return c.totalWavesCleared;
    case 'total_bosses_defeated':
      return c.totalBossesDefeated;
    case 'hero_roster_size':
      return STARTER_HERO_REGISTRY.length;
    case 'pets_unlocked_count':
      return Object.keys(prog.ownedPets).length;
    case 'equipped_slots_count':
      return ext.inventory.items.filter((i) => i.equippedBy !== null).length;
    case 'rare_plus_items_count': {
      const rarities = new Set(['rare', 'epic', 'legendary', 'mythic']);
      return ext.inventory.items.filter((inst) => {
        const def = getItemDefinition(inst.itemId);
        return def && rarities.has(def.rarity);
      }).length;
    }
    case 'active_set_bonuses_count': {
      let active = 0;
      const equippedHeroes = new Set(
        ext.inventory.items
          .map((i) => i.equippedBy)
          .filter((id): id is string => id !== null),
      );
      for (const heroId of equippedHeroes) {
        const summary = computeHeroEquipmentSummary(ext.inventory, heroId);
        active += summary.activeSets.filter((s) => s.bonus2Active || s.bonus4Active).length;
      }
      return active;
    }
    case 'forge_level':
      return ext.forgeState.forgeLevel;
    case 'forge_total_ops':
      return ext.forgeState.totalOperations;
    case 'forge_recipes_discovered':
      return ext.forgeState.discoveredRecipeIds.length;
    case 'boss_sylvan_reaver':
      return (c.bossesDefeatedById['boss_sylvan_reaver'] ?? 0) >= 1 ||
        (cleared['region_forgotten_forest'] ?? 0) >= 3
        ? 1
        : 0;
    case 'boss_cursed_monarch':
      return (c.bossesDefeatedById['boss_cursed_monarch'] ?? 0) >= 1 ||
        (cleared['region_cursed_kingdom'] ?? 0) >= 3
        ? 1
        : 0;
    case 'boss_abyssal_sovereign':
      return (c.bossesDefeatedById['boss_abyssal_sovereign'] ?? 0) >= 1 ||
        (cleared['region_abyssal_fortress'] ?? 0) >= 3
        ? 1
        : 0;
    case 'regions_unlocked_count': {
      let count = 0;
      for (const rId of [
        'region_forgotten_forest',
        'region_cursed_kingdom',
        'region_abyssal_fortress',
      ]) {
        const reg = getRegionById(rId);
        if (reg && isRegionUnlocked(reg, cleared)) count += 1;
      }
      return count;
    }
    case 'tower_highest_floor':
      return ext.worldState.towerHighestClearedFloor;
    case 'guild_tributes_total':
      return c.totalGuildTributes;
    case 'social_salutes_sent':
      return c.totalSocialSalutes;
    case 'social_profile_customized':
      return ext.hasCustomizedProfile ||
        prog.loadout.activeTitleId !== null ||
        prog.loadout.activeFrameId !== 'reward_frame_iron' ||
        prog.loadout.activeEmblemId !== null
        ? 1
        : 0;
    default:
      return 0;
  }
}

export function isQuestClaimed(state: PlayerProgressionState, quest: QuestDefinitionV2): boolean {
  if (quest.category === 'daily') return state.claimedDailyQuestIds.includes(quest.id);
  if (quest.category === 'weekly') return state.claimedWeeklyQuestIds.includes(quest.id);
  return state.claimedQuestIds.includes(quest.id);
}

export function isQuestPrerequisiteMet(
  state: PlayerProgressionState,
  quest: QuestDefinitionV2,
): boolean {
  if (!quest.prerequisiteQuestId) return true;
  return state.claimedQuestIds.includes(quest.prerequisiteQuestId);
}

export function canClaimQuest(
  state: PlayerProgressionState,
  quest: QuestDefinitionV2,
  ext: ProgressionExternalSources,
): boolean {
  if (isQuestClaimed(state, quest)) return false;
  if (!isQuestPrerequisiteMet(state, quest)) return false;
  const val = getQuestMetricValue(quest.metric, state, ext);
  return val >= quest.targetCount;
}

export interface ClaimOutcome {
  readonly ok: boolean;
  readonly reason?: 'ALREADY_CLAIMED' | 'NOT_READY' | 'PREREQUISITE_LOCKED' | 'NOT_FOUND';
  readonly nextState: PlayerProgressionState;
  readonly goldGranted: number;
  readonly gemsGranted: number;
  readonly itemsGranted: readonly { readonly itemId: string; readonly quantity: number }[];
  readonly cosmeticUnlockedId?: string;
  readonly petUnlockedId?: string;
  readonly receipt?: ProgressionReceiptPayload;
}

function applyRewardBundleToState(
  state: PlayerProgressionState,
  cosmeticId?: string,
  unlockPetId?: string,
  gems: number = 0,
  nowIso: string = new Date().toISOString(),
): PlayerProgressionState {
  let unlockedRewards = state.unlockedRewardIds;
  if (cosmeticId && !unlockedRewards.includes(cosmeticId)) {
    unlockedRewards = [...unlockedRewards, cosmeticId];
  }

  let ownedPets = state.ownedPets;
  let activePetId = state.activePetId;
  if (unlockPetId && !ownedPets[unlockPetId]) {
    ownedPets = {
      ...ownedPets,
      [unlockPetId]: {
        petId: unlockPetId,
        level: 1,
        xp: 0,
        unlockedAtIso: nowIso,
      },
    };
    if (!activePetId) {
      activePetId = unlockPetId;
    }
  }

  return {
    ...state,
    bonusGems: state.bonusGems + Math.max(0, gems),
    unlockedRewardIds: unlockedRewards,
    ownedPets,
    activePetId,
  };
}

export function claimQuestReward(
  state: PlayerProgressionState,
  questId: string,
  ext: ProgressionExternalSources,
  nowMs: number = Date.now(),
): ClaimOutcome {
  const quest = getQuestById(questId);
  if (!quest) {
    return { ok: false, reason: 'NOT_FOUND', nextState: state, goldGranted: 0, gemsGranted: 0, itemsGranted: [] };
  }
  if (isQuestClaimed(state, quest)) {
    return { ok: false, reason: 'ALREADY_CLAIMED', nextState: state, goldGranted: 0, gemsGranted: 0, itemsGranted: [] };
  }
  if (!isQuestPrerequisiteMet(state, quest)) {
    return { ok: false, reason: 'PREREQUISITE_LOCKED', nextState: state, goldGranted: 0, gemsGranted: 0, itemsGranted: [] };
  }
  const progress = getQuestMetricValue(quest.metric, state, ext);
  if (progress < quest.targetCount) {
    return { ok: false, reason: 'NOT_READY', nextState: state, goldGranted: 0, gemsGranted: 0, itemsGranted: [] };
  }

  const nowIso = new Date(nowMs).toISOString();
  const dateKey =
    quest.category === 'daily'
      ? state.counters.dailyDateKey
      : quest.category === 'weekly'
        ? state.counters.weeklyKey
        : 'permanent';

  const goldGranted = quest.rewards.gold ?? 0;
  const gemsGranted = quest.rewards.gems ?? 0;
  const itemsGranted = quest.rewards.items ?? [];

  let next = applyRewardBundleToState(
    state,
    quest.rewards.cosmeticRewardId,
    quest.rewards.unlockPetId,
    gemsGranted,
    nowIso,
  );

  if (quest.category === 'daily') {
    next = { ...next, claimedDailyQuestIds: [...next.claimedDailyQuestIds, quest.id] };
  } else if (quest.category === 'weekly') {
    next = { ...next, claimedWeeklyQuestIds: [...next.claimedWeeklyQuestIds, quest.id] };
  } else {
    next = { ...next, claimedQuestIds: [...next.claimedQuestIds, quest.id] };
  }

  return {
    ok: true,
    nextState: next,
    goldGranted,
    gemsGranted,
    itemsGranted,
    cosmeticUnlockedId: quest.rewards.cosmeticRewardId,
    petUnlockedId: quest.rewards.unlockPetId,
    receipt: {
      receiptId: `qst_${quest.id}_${dateKey}_${nowMs}`,
      kind: 'quest_claim',
      targetId: quest.id,
      gemsDelta: gemsGranted,
      goldDelta: goldGranted,
      dateKey,
    },
  };
}

export function canClaimAchievement(
  state: PlayerProgressionState,
  ach: AchievementDefinition,
  ext: ProgressionExternalSources,
): boolean {
  if (state.claimedAchievementIds.includes(ach.id)) return false;
  return getAchievementMetricValue(ach.metric, state, ext) >= ach.targetCount;
}

export function claimAchievementReward(
  state: PlayerProgressionState,
  achievementId: string,
  ext: ProgressionExternalSources,
  nowMs: number = Date.now(),
): ClaimOutcome {
  const ach = getAchievementById(achievementId);
  if (!ach) {
    return { ok: false, reason: 'NOT_FOUND', nextState: state, goldGranted: 0, gemsGranted: 0, itemsGranted: [] };
  }
  if (state.claimedAchievementIds.includes(ach.id)) {
    return { ok: false, reason: 'ALREADY_CLAIMED', nextState: state, goldGranted: 0, gemsGranted: 0, itemsGranted: [] };
  }
  const progress = getAchievementMetricValue(ach.metric, state, ext);
  if (progress < ach.targetCount) {
    return { ok: false, reason: 'NOT_READY', nextState: state, goldGranted: 0, gemsGranted: 0, itemsGranted: [] };
  }

  const nowIso = new Date(nowMs).toISOString();
  const goldGranted = ach.rewards.gold ?? 0;
  const gemsGranted = ach.rewards.gems ?? 0;
  const itemsGranted = ach.rewards.items ?? [];

  let next = applyRewardBundleToState(
    state,
    ach.rewards.cosmeticRewardId,
    ach.rewards.unlockPetId,
    gemsGranted,
    nowIso,
  );
  next = {
    ...next,
    claimedAchievementIds: [...next.claimedAchievementIds, ach.id],
  };

  return {
    ok: true,
    nextState: next,
    goldGranted,
    gemsGranted,
    itemsGranted,
    cosmeticUnlockedId: ach.rewards.cosmeticRewardId,
    petUnlockedId: ach.rewards.unlockPetId,
    receipt: {
      receiptId: `ach_${ach.id}_${nowMs}`,
      kind: 'achievement_claim',
      targetId: ach.id,
      gemsDelta: gemsGranted,
      goldDelta: goldGranted,
      dateKey: getUtcDateKey(nowMs),
    },
  };
}

// ---------------------------------------------------------------------------
// PET PASSIVE STATS, UNLOCK, UPGRADE & COMBAT BONUS BRIDGE
// ---------------------------------------------------------------------------

export function computePetPassiveBonuses(petDef: PetDefinition, level: number): Partial<FullStatBundle> {
  const safeLv = Math.max(1, Math.min(petDef.maxLevel, Math.floor(level)));
  const extraSteps = safeLv - 1;
  const out: Partial<FullStatBundle> = {};

  const keys = new Set([
    ...Object.keys(petDef.basePassiveBonuses),
    ...Object.keys(petDef.perLevelPassiveBonuses),
  ]) as Set<keyof FullStatBundle>;

  for (const key of keys) {
    const base = petDef.basePassiveBonuses[key] ?? 0;
    const perLv = petDef.perLevelPassiveBonuses[key] ?? 0;
    const total = base + perLv * extraSteps;
    if (total > 0) {
      out[key] =
        key === 'hp' || key === 'attack' || key === 'defense'
          ? Math.round(total)
          : Math.round(total * 1000) / 1000;
    }
  }
  return out;
}

export function computeActivePetCombatBonuses(
  state: PlayerProgressionState,
): HeroCombatBonus | null {
  if (!state.activePetId) return null;
  const owned = state.ownedPets[state.activePetId];
  const def = getPetById(state.activePetId);
  if (!owned || !def) return null;
  const partial = computePetPassiveBonuses(def, owned.level);
  return {
    attack: partial.attack ?? 0,
    defense: partial.defense ?? 0,
    hp: partial.hp ?? 0,
    critRate: partial.critRate ?? 0,
    critDamage: partial.critDamage ?? 0,
    attackSpeed: partial.attackSpeed ?? 0,
    skillPower: partial.skillPower ?? 0,
    accuracy: partial.accuracy ?? 0,
    evasion: partial.evasion ?? 0,
    healing: partial.healing ?? 0,
    elementalDamage: partial.elementalDamage ?? 0,
    resistance: partial.resistance ?? 0,
  };
}

export function mergeHeroEquipmentAndPetBonuses(
  gearBonuses: Record<string, FullStatBundle>,
  petBonus: HeroCombatBonus | null,
): Record<string, HeroCombatBonus> {
  if (!petBonus) return gearBonuses;
  const merged: Record<string, HeroCombatBonus> = {};
  const allHeroIds = new Set([
    ...Object.keys(gearBonuses),
    ...STARTER_HERO_REGISTRY.map((h) => h.id),
  ]);

  for (const heroId of allHeroIds) {
    const g = gearBonuses[heroId];
    merged[heroId] = {
      hp: (g?.hp ?? 0) + (petBonus.hp ?? 0),
      attack: (g?.attack ?? 0) + (petBonus.attack ?? 0),
      defense: (g?.defense ?? 0) + (petBonus.defense ?? 0),
      attackSpeed: (g?.attackSpeed ?? 0) + (petBonus.attackSpeed ?? 0),
      critRate: (g?.critRate ?? 0) + (petBonus.critRate ?? 0),
      critDamage: (g?.critDamage ?? 0) + (petBonus.critDamage ?? 0),
      resistance: (g?.resistance ?? 0) + (petBonus.resistance ?? 0),
      skillPower: (g?.skillPower ?? 0) + (petBonus.skillPower ?? 0),
      accuracy: (g?.accuracy ?? 0) + (petBonus.accuracy ?? 0),
      evasion: (g?.evasion ?? 0) + (petBonus.evasion ?? 0),
      healing: (g?.healing ?? 0) + (petBonus.healing ?? 0),
      elementalDamage: (g?.elementalDamage ?? 0) + (petBonus.elementalDamage ?? 0),
    };
  }
  return merged;
}

export function getPetUpgradeCost(petDef: PetDefinition, currentLevel: number): {
  gold: number;
  materialId?: string;
  materialQty: number;
} {
  const rarityMult =
    petDef.rarity === 'mythic'
      ? 2.2
      : petDef.rarity === 'legendary'
        ? 1.8
        : petDef.rarity === 'epic'
          ? 1.5
          : petDef.rarity === 'rare'
            ? 1.25
            : 1;
  return {
    gold: Math.round((80 + currentLevel * 55) * rarityMult),
    materialId: petDef.unlockMaterial?.itemId,
    materialQty: petDef.unlockMaterial && currentLevel >= 3 ? Math.floor((currentLevel - 1) / 3) : 0,
  };
}

export function canUnlockPet(
  state: PlayerProgressionState,
  petId: string,
  spendableGold: number,
  inventory: InventoryState,
): { ok: true; petDef: PetDefinition } | { ok: false; reason: 'NOT_FOUND' | 'ALREADY_OWNED' | 'STORY_LOCKED' | 'INSUFFICIENT_GOLD' | 'INSUFFICIENT_MATERIALS' } {
  const petDef = getPetById(petId);
  if (!petDef) return { ok: false, reason: 'NOT_FOUND' };
  if (state.ownedPets[petId]) return { ok: false, reason: 'ALREADY_OWNED' };

  if (petDef.unlockStoryChapterReq) {
    const ch = STORY_CHAPTER_CATALOG.find((c) => c.chapterNumber === petDef.unlockStoryChapterReq);
    if (ch && !state.claimedQuestIds.includes(ch.questId)) {
      return { ok: false, reason: 'STORY_LOCKED' };
    }
  }

  if (spendableGold < petDef.unlockGoldCost) {
    return { ok: false, reason: 'INSUFFICIENT_GOLD' };
  }

  if (petDef.unlockMaterial) {
    const ownedQty = inventory.items
      .filter((i) => i.itemId === petDef.unlockMaterial!.itemId)
      .reduce((sum, i) => sum + i.quantity, 0);
    if (ownedQty < petDef.unlockMaterial.quantity) {
      return { ok: false, reason: 'INSUFFICIENT_MATERIALS' };
    }
  }

  return { ok: true, petDef };
}

export function equipCosmeticRewardInState(
  state: PlayerProgressionState,
  rewardId: string | null,
  category: CosmeticRewardCategory,
): PlayerProgressionState {
  if (rewardId !== null) {
    if (!state.unlockedRewardIds.includes(rewardId)) return state;
    const def = getCosmeticRewardById(rewardId);
    if (!def || def.category !== category) return state;
  }

  const nextLoadout = { ...state.loadout };
  switch (category) {
    case 'title':
      nextLoadout.activeTitleId = rewardId;
      break;
    case 'avatar':
      nextLoadout.activeAvatarId = rewardId;
      break;
    case 'frame':
      nextLoadout.activeFrameId = rewardId ?? 'reward_frame_iron';
      break;
    case 'skin':
      nextLoadout.activeSkinId = rewardId;
      break;
    case 'emblem':
      nextLoadout.activeEmblemId = rewardId;
      break;
    case 'effect':
      nextLoadout.activeEffectId = rewardId;
      break;
    default:
      return state;
  }

  return {
    ...state,
    loadout: nextLoadout,
  };
}

export function consumeItemQuantityFromInventory(
  inventory: InventoryState,
  itemId: string,
  quantity: number,
): InventoryState | null {
  if (quantity <= 0) return inventory;
  let remaining = quantity;
  const nextItems = [];

  for (const inst of inventory.items) {
    if (inst.itemId === itemId && remaining > 0) {
      if (inst.quantity > remaining) {
        nextItems.push({ ...inst, quantity: inst.quantity - remaining });
        remaining = 0;
      } else {
        remaining -= inst.quantity;
      }
    } else {
      nextItems.push(inst);
    }
  }

  if (remaining > 0) return null;
  return {
    ...inventory,
    items: nextItems,
  };
}

export function getStoryChapterStatus(
  state: PlayerProgressionState,
  ext: ProgressionExternalSources,
): Array<{
  chapterNumber: number;
  id: string;
  regionId: string;
  quest: QuestDefinitionV2;
  claimed: boolean;
  readyToClaim: boolean;
  prerequisiteMet: boolean;
  unlockedRewardId?: string;
}> {
  return STORY_CHAPTER_CATALOG.map((ch) => {
    const quest = getQuestById(ch.questId) ?? QUEST_CATALOG[0];
    return {
      chapterNumber: ch.chapterNumber,
      id: ch.id,
      regionId: ch.regionId,
      quest,
      claimed: isQuestClaimed(state, quest),
      readyToClaim: canClaimQuest(state, quest, ext),
      prerequisiteMet: isQuestPrerequisiteMet(state, quest),
      unlockedRewardId: ch.unlockRewardId,
    };
  });
}

export function validateOwnedPet(raw: unknown): OwnedPetState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.petId !== 'string' || !getPetById(obj.petId)) return null;
  const def = getPetById(obj.petId)!;
  const level =
    typeof obj.level === 'number' && Number.isFinite(obj.level)
      ? Math.max(1, Math.min(def.maxLevel, Math.floor(obj.level)))
      : 1;
  const xp =
    typeof obj.xp === 'number' && Number.isFinite(obj.xp) ? Math.max(0, Math.floor(obj.xp)) : 0;
  const unlockedAtIso =
    typeof obj.unlockedAtIso === 'string' ? obj.unlockedAtIso : new Date().toISOString();
  return { petId: obj.petId, level, xp, unlockedAtIso };
}

export const ALL_PETS_IDS = PET_CATALOG.map((p) => p.id);
export const ALL_ACHIEVEMENT_COUNT = ACHIEVEMENT_CATALOG.length;

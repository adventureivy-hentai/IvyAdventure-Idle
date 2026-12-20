import {
  PROGRESSION_SCHEMA_VERSION,
  createInitialCounters,
  createInitialProgressionState,
  validateOwnedPet,
} from './progressionLogic';
import { getPetById } from './petCatalog';
import { DEFAULT_UNLOCKED_REWARD_IDS, getCosmeticRewardById } from './rewardCatalog';
import type { OwnedPetState, PlayerProgressionState } from './types';

const PROGRESSION_STORAGE_PREFIX = 'ivyadventure_dil_progression_v1_';

function toNonNegInt(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.floor(val)) : fallback;
}

function toStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const v of val) {
    if (typeof v === 'string' && v.length > 0 && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

export function validateProgressionState(raw: unknown): PlayerProgressionState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const fallback = createInitialProgressionState();
  const cRaw =
    obj.counters && typeof obj.counters === 'object'
      ? (obj.counters as Record<string, unknown>)
      : {};
  const initC = createInitialCounters();

  const bossesDefeatedById: Record<string, number> = {};
  if (cRaw.bossesDefeatedById && typeof cRaw.bossesDefeatedById === 'object') {
    for (const [k, v] of Object.entries(cRaw.bossesDefeatedById as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        bossesDefeatedById[k] = Math.floor(v);
      }
    }
  }

  const ownedPets: Record<string, OwnedPetState> = {};
  if (obj.ownedPets && typeof obj.ownedPets === 'object') {
    for (const [k, v] of Object.entries(obj.ownedPets as Record<string, unknown>)) {
      const valid = validateOwnedPet(v);
      if (valid) ownedPets[k] = valid;
    }
  }

  const activePetId =
    typeof obj.activePetId === 'string' && ownedPets[obj.activePetId] && getPetById(obj.activePetId)
      ? obj.activePetId
      : null;

  const unlockedSet = new Set([
    ...DEFAULT_UNLOCKED_REWARD_IDS,
    ...toStringArray(obj.unlockedRewardIds).filter((id) => Boolean(getCosmeticRewardById(id))),
  ]);

  const lRaw =
    obj.loadout && typeof obj.loadout === 'object'
      ? (obj.loadout as Record<string, unknown>)
      : {};

  const pickUnlocked = (id: unknown): string | null =>
    typeof id === 'string' && unlockedSet.has(id) ? id : null;

  return {
    schemaVersion: PROGRESSION_SCHEMA_VERSION,
    bonusGems: toNonNegInt(obj.bonusGems, 0),
    counters: {
      totalEnemiesDefeated: toNonNegInt(cRaw.totalEnemiesDefeated),
      totalWavesCleared: toNonNegInt(cRaw.totalWavesCleared),
      totalBossesDefeated: toNonNegInt(cRaw.totalBossesDefeated),
      bossesDefeatedById,
      totalGuildTributes: toNonNegInt(cRaw.totalGuildTributes),
      totalSocialSalutes: toNonNegInt(cRaw.totalSocialSalutes),
      dailyDateKey: typeof cRaw.dailyDateKey === 'string' ? cRaw.dailyDateKey : initC.dailyDateKey,
      dailyEnemiesDefeated: toNonNegInt(cRaw.dailyEnemiesDefeated),
      dailyWavesCleared: toNonNegInt(cRaw.dailyWavesCleared),
      dailyForgeOps: toNonNegInt(cRaw.dailyForgeOps),
      dailyDungeonRuns: toNonNegInt(cRaw.dailyDungeonRuns),
      weeklyKey: typeof cRaw.weeklyKey === 'string' ? cRaw.weeklyKey : initC.weeklyKey,
      weeklyEnemiesDefeated: toNonNegInt(cRaw.weeklyEnemiesDefeated),
      weeklyDungeonRuns: toNonNegInt(cRaw.weeklyDungeonRuns),
      weeklyForgeOps: toNonNegInt(cRaw.weeklyForgeOps),
      weeklyTowerClears: toNonNegInt(cRaw.weeklyTowerClears),
    },
    claimedQuestIds: toStringArray(obj.claimedQuestIds),
    claimedDailyQuestIds: toStringArray(obj.claimedDailyQuestIds),
    claimedWeeklyQuestIds: toStringArray(obj.claimedWeeklyQuestIds),
    claimedAchievementIds: toStringArray(obj.claimedAchievementIds),
    unlockedRewardIds: Array.from(unlockedSet),
    ownedPets,
    activePetId,
    loadout: {
      activeTitleId: pickUnlocked(lRaw.activeTitleId),
      activeAvatarId: pickUnlocked(lRaw.activeAvatarId),
      activeFrameId: pickUnlocked(lRaw.activeFrameId) ?? fallback.loadout.activeFrameId,
      activeSkinId: pickUnlocked(lRaw.activeSkinId),
      activeEmblemId: pickUnlocked(lRaw.activeEmblemId),
      activeEffectId: pickUnlocked(lRaw.activeEffectId),
    },
    lastServerSyncIso: typeof obj.lastServerSyncIso === 'string' ? obj.lastServerSyncIso : null,
    lastServerTimestampMs:
      typeof obj.lastServerTimestampMs === 'number' && Number.isFinite(obj.lastServerTimestampMs)
        ? obj.lastServerTimestampMs
        : null,
  };
}

export function getProgressionStorageKey(uid: string | null): string {
  return `${PROGRESSION_STORAGE_PREFIX}${uid ?? 'guest'}`;
}

export function loadLocalProgressionState(uid: string | null): PlayerProgressionState {
  if (typeof window === 'undefined') return createInitialProgressionState();
  try {
    const raw = window.localStorage.getItem(getProgressionStorageKey(uid));
    if (!raw) return createInitialProgressionState();
    return validateProgressionState(JSON.parse(raw)) ?? createInitialProgressionState();
  } catch {
    return createInitialProgressionState();
  }
}

export function saveLocalProgressionState(uid: string | null, state: PlayerProgressionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getProgressionStorageKey(uid), JSON.stringify(state));
  } catch {
    // Ignore storage quota or restricted iframe errors
  }
}

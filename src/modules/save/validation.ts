import { CURRENT_SCHEMA_VERSION, runPendingMigrations, type DatabaseEnvelope } from '../database';
import type { BiomeKey } from '../../game/battlefield';
import type { BattleSpeed, FxIntensity, SupportedLocale } from '../../shared/types';
import {
  ALLOWED_BIOMES,
  ALLOWED_HERO_IDS,
  type CoreSaveData,
  type CoreSaveDocument,
  type PlayerVaultState,
  type RegionProgressEntry,
  type RegionProgressMap,
  type SaveableSettings,
} from './types';

export const DEFAULT_FORMATION: readonly string[] = ALLOWED_HERO_IDS.slice(0, 5);

export const DEFAULT_SAVEABLE_SETTINGS: SaveableSettings = {
  audioEnabled: false,
  scanlinesEnabled: true,
  reducedMotion: false,
  fxIntensity: 'normal',
  battleSpeed: 1,
};

export const DEFAULT_REGION_PROGRESS: RegionProgressMap = {
  ruined_village: { unlocked: true, highestStage: 1, highestWave: 1 },
};

const VALID_LOCALES = new Set<string>(['en', 'pt-BR', 'es']);
const VALID_FX = new Set<string>(['low', 'normal', 'high']);
const VALID_SPEEDS = new Set<number>([1, 2, 3]);
const VALID_BIOMES = new Set<string>(ALLOWED_BIOMES);
const VALID_HEROES = new Set<string>(ALLOWED_HERO_IDS);

const DEVICE_ID_STORAGE_KEY = 'ivyadventure_client_device_id_v1';

export function getOrCreateClientDeviceId(): string {
  if (typeof window === 'undefined') return 'node_test_device';
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    const nextId = `dev_${randomPart}`.slice(0, 48);
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, nextId);
    return nextId;
  } catch {
    return `dev_${Date.now().toString(36)}`;
  }
}

export function createInitialVaultState(uid: string): PlayerVaultState {
  const heroLevels: PlayerVaultState['heroLevels'] = {};
  for (const id of ALLOWED_HERO_IDS) {
    heroLevels[id] = { level: 1, xp: 0 };
  }
  return {
    uid,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    revision: 0,
    commanderLevel: 1,
    currencies: {
      gold: 0,
      gems: 0,
      obsidianShards: 0,
      roseEssence: 0,
      voidDust: 0,
    },
    heroCollection: [...ALLOWED_HERO_IDS],
    heroLevels,
    inventory: [],
    equipment: {},
    forge: { level: 1, totalCrafts: 0, unlockedRecipes: [] },
    quests: {},
    achievements: [],
    dungeons: { highestFloor: 0, clearedIds: [] },
    pets: { ownedIds: [], activePetId: null },
    events: { participatedIds: [], claimedMilestoneIds: [] },
    guild: null,
    claimedRewardIds: [],
    updatedAt: null,
  };
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

/**
 * Deterministic FNV-1a 32-bit checksum over canonical save JSON.
 * Used to detect corrupted payloads and skip redundant no-op cloud writes.
 */
export function computeCoreSaveChecksum(data: CoreSaveData): string {
  const input = stableStringify(data);
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function validateRegionEntry(raw: unknown): RegionProgressEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.unlocked !== 'boolean') return null;
  const highestStage = Number(obj.highestStage);
  const highestWave = Number(obj.highestWave);
  if (!Number.isInteger(highestStage) || highestStage < 1 || highestStage > 9999) return null;
  if (!Number.isInteger(highestWave) || highestWave < 1 || highestWave > 3) return null;
  return { unlocked: obj.unlocked, highestStage, highestWave };
}

/**
 * Strictly validates client-syncable CoreSaveData before any cloud write or restore.
 * Rejects empty, malformed, out-of-range, or tampered payloads so valid saves are never overwritten.
 */
export function validateCoreSaveData(
  raw: unknown,
): { valid: true; data: CoreSaveData } | { valid: false; reason: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, reason: 'EMPTY_PAYLOAD' };
  }
  const obj = raw as Record<string, unknown>;

  if (typeof obj.language !== 'string' || !VALID_LOCALES.has(obj.language)) {
    return { valid: false, reason: 'INVALID_LANGUAGE' };
  }

  if (!obj.settings || typeof obj.settings !== 'object') {
    return { valid: false, reason: 'MISSING_SETTINGS' };
  }
  const s = obj.settings as Record<string, unknown>;
  if (
    typeof s.audioEnabled !== 'boolean' ||
    typeof s.scanlinesEnabled !== 'boolean' ||
    typeof s.reducedMotion !== 'boolean' ||
    typeof s.fxIntensity !== 'string' ||
    !VALID_FX.has(s.fxIntensity) ||
    typeof s.battleSpeed !== 'number' ||
    !Number.isInteger(s.battleSpeed) ||
    !VALID_SPEEDS.has(s.battleSpeed)
  ) {
    return { valid: false, reason: 'INVALID_SETTINGS' };
  }

  if (!Array.isArray(obj.formation) || obj.formation.length !== 5) {
    return { valid: false, reason: 'INVALID_FORMATION_LENGTH' };
  }
  const uniqueHeroes = new Set<string>();
  const formation: string[] = [];
  for (const id of obj.formation) {
    if (typeof id !== 'string' || !VALID_HEROES.has(id) || uniqueHeroes.has(id)) {
      return { valid: false, reason: 'INVALID_FORMATION_HERO' };
    }
    uniqueHeroes.add(id);
    formation.push(id);
  }

  if (typeof obj.activeBiome !== 'string' || !VALID_BIOMES.has(obj.activeBiome)) {
    return { valid: false, reason: 'INVALID_BIOME' };
  }

  if (!obj.regionProgress || typeof obj.regionProgress !== 'object') {
    return { valid: false, reason: 'MISSING_REGION_PROGRESS' };
  }
  const regionMap: RegionProgressMap = {};
  const entries = Object.entries(obj.regionProgress as Record<string, unknown>);
  if (entries.length < 1 || entries.length > ALLOWED_BIOMES.length) {
    return { valid: false, reason: 'INVALID_REGION_PROGRESS_SIZE' };
  }
  for (const [biomeKey, entry] of entries) {
    if (!VALID_BIOMES.has(biomeKey)) {
      return { valid: false, reason: 'UNKNOWN_REGION_KEY' };
    }
    const validated = validateRegionEntry(entry);
    if (!validated) {
      return { valid: false, reason: 'INVALID_REGION_ENTRY' };
    }
    regionMap[biomeKey as BiomeKey] = validated;
  }

  return {
    valid: true,
    data: {
      language: obj.language as SupportedLocale,
      settings: {
        audioEnabled: s.audioEnabled,
        scanlinesEnabled: s.scanlinesEnabled,
        reducedMotion: s.reducedMotion,
        fxIntensity: s.fxIntensity as FxIntensity,
        battleSpeed: s.battleSpeed as BattleSpeed,
      },
      formation,
      activeBiome: obj.activeBiome as BiomeKey,
      regionProgress: regionMap,
    },
  };
}

/**
 * Monotonic merge for region progress so restoring or syncing never regresses a player's highest stage/wave.
 */
export function mergeRegionProgress(
  base: RegionProgressMap,
  incoming: RegionProgressMap,
): RegionProgressMap {
  const merged: RegionProgressMap = { ...base };
  for (const [k, nextEntry] of Object.entries(incoming)) {
    const key = k as BiomeKey;
    if (!nextEntry) continue;
    const prevEntry = merged[key];
    if (!prevEntry) {
      merged[key] = { ...nextEntry };
      continue;
    }
    const isHigherStage = nextEntry.highestStage > prevEntry.highestStage;
    const isSameStageHigherWave =
      nextEntry.highestStage === prevEntry.highestStage &&
      nextEntry.highestWave > prevEntry.highestWave;
    merged[key] = {
      unlocked: prevEntry.unlocked || nextEntry.unlocked,
      highestStage: Math.max(prevEntry.highestStage, nextEntry.highestStage),
      highestWave:
        isHigherStage || isSameStageHigherWave ? nextEntry.highestWave : prevEntry.highestWave,
    };
  }
  return merged;
}

/**
 * Runs ordered schema migrations on a raw Firestore core save doc and validates the result.
 * Returns null if the document is fundamentally corrupt.
 */
export function parseAndMigrateCoreSaveDoc(
  raw: Record<string, unknown>,
  toDate: (v: unknown) => Date | null,
): CoreSaveDocument | null {
  const sourceVersion =
    typeof raw.schemaVersion === 'number' && Number.isInteger(raw.schemaVersion)
      ? raw.schemaVersion
      : 1;

  const envelope: DatabaseEnvelope = {
    schemaVersion: sourceVersion,
    engine: 'firestore',
    updatedAt: new Date().toISOString(),
    payload: {
      language: raw.language ?? 'en',
      settings: raw.settings ?? DEFAULT_SAVEABLE_SETTINGS,
      formation: raw.formation ?? [...DEFAULT_FORMATION],
      activeBiome: raw.activeBiome ?? 'ruined_village',
      regionProgress: raw.regionProgress ?? DEFAULT_REGION_PROGRESS,
    },
  };

  const { envelope: migrated } = runPendingMigrations(envelope, CURRENT_SCHEMA_VERSION);
  const validation = validateCoreSaveData(migrated.payload);
  if (!validation.valid) {
    return null;
  }

  const revision =
    typeof raw.revision === 'number' && Number.isInteger(raw.revision) && raw.revision >= 1
      ? raw.revision
      : 1;

  return {
    uid: String(raw.uid ?? ''),
    schemaVersion: migrated.schemaVersion,
    revision,
    ...validation.data,
    checksum:
      typeof raw.checksum === 'string' && raw.checksum.length > 0
        ? raw.checksum
        : computeCoreSaveChecksum(validation.data),
    clientDeviceId: String(raw.clientDeviceId ?? 'unknown_device'),
    createdAt: toDate(raw.createdAt),
    updatedAt: toDate(raw.updatedAt),
  };
}

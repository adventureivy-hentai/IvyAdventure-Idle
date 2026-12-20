import type { Rarity } from '../../shared/types';
import { ALLOWED_HERO_IDS } from '../save/types';
import type {
  EquipmentCatalogKey,
  EquipmentDropItem,
  HeroXpState,
  IdleConfig,
  IdleProgressState,
  OfflineRewardSummary,
  RewardGrant,
  RewardMaterials,
} from './types';

export const DEFAULT_IDLE_CONFIG: IdleConfig = {
  minOfflineSeconds: 60, // 1 minute
  maxOfflineSeconds: 12 * 60 * 60, // 12 hours cap
  offlineEfficiency: 0.75, // Active play grants 100%, offline grants 75%
  activeEfficiency: 1.0,
  battlesPerMinuteBase: 1.5,
  maxClaimedWindowHistory: 32,
};

export const EQUIPMENT_CATALOG_KEYS: readonly EquipmentCatalogKey[] = [
  'rosebladeGreatsword',
  'nightwardLance',
  'duskTwinblades',
  'twilightLantern',
  'astralGrimoire',
  'obsidianPlate',
  'eclipseSignet',
  'voidReliquary',
] as const;

/**
 * Deterministic seeded PRNG (Mulberry32) so offline reward calculations
 * are reproducible for identical (uid, windowStart, windowEnd) windows.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStringToSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function emptyMaterials(): RewardMaterials {
  return {
    obsidianShard: 0,
    roseEssence: 0,
    voidDust: 0,
  };
}

export function xpRequiredForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(100 * Math.pow(1.28, safeLevel - 1));
}

export function applyHeroXp(
  current: HeroXpState,
  gainedXp: number,
): { next: HeroXpState; levelsGained: number } {
  const add = Math.max(0, Math.floor(gainedXp));
  let level = Math.max(1, Math.floor(current.level));
  let xp = Math.max(0, Math.floor(current.xp)) + add;
  let levelsGained = 0;

  while (level < 999) {
    const req = xpRequiredForNextLevel(level);
    if (xp < req) break;
    xp -= req;
    level += 1;
    levelsGained += 1;
  }

  return {
    next: { level, xp },
    levelsGained,
  };
}

export function createInitialIdleState(nowMs = Date.now()): IdleProgressState {
  const heroXp: Record<string, HeroXpState> = {};
  for (const id of ALLOWED_HERO_IDS) {
    heroXp[id] = { level: 1, xp: 0 };
  }
  return {
    gold: 0,
    totalXpEarned: 0,
    heroXp,
    materials: emptyMaterials(),
    equipmentDrops: [],
    totalKills: 0,
    totalWavesCleared: 0,
    totalStagesCleared: 0,
    highestStage: 1,
    lastActiveMs: nowMs,
    claimedWindowIds: [],
  };
}

function rollRarity(stage: number, rng: () => number, guaranteedMinRare = false): Rarity {
  const r = rng();
  const stageBonus = Math.min(0.25, (stage - 1) * 0.015);
  if (r < 0.015 + stageBonus * 0.12) return 'legendary';
  if (r < 0.08 + stageBonus * 0.35) return 'epic';
  if (r < 0.28 + stageBonus * 0.55 || guaranteedMinRare) return 'rare';
  if (r < 0.62) return 'uncommon';
  return 'common';
}

function rollEquipmentDrop(
  stage: number,
  rng: () => number,
  idSuffix: string,
  guaranteedMinRare = false,
): EquipmentDropItem {
  const idx = Math.floor(rng() * EQUIPMENT_CATALOG_KEYS.length);
  const catalogKey = EQUIPMENT_CATALOG_KEYS[idx];
  const rarity = rollRarity(stage, rng, guaranteedMinRare);
  return {
    id: `eq_${catalogKey}_${rarity}_s${stage}_${idSuffix}`,
    catalogKey,
    rarity,
    stageFound: stage,
    count: 1,
  };
}

export function mergeEquipmentDrops(
  existing: readonly EquipmentDropItem[],
  incoming: readonly EquipmentDropItem[],
): EquipmentDropItem[] {
  const map = new Map<string, EquipmentDropItem>();
  for (const item of existing) {
    const key = `${item.catalogKey}:${item.rarity}:${item.stageFound}`;
    const prev = map.get(key);
    if (prev) {
      map.set(key, { ...prev, count: prev.count + item.count });
    } else {
      map.set(key, { ...item });
    }
  }
  for (const item of incoming) {
    const key = `${item.catalogKey}:${item.rarity}:${item.stageFound}`;
    const prev = map.get(key);
    if (prev) {
      map.set(key, { ...prev, count: prev.count + item.count });
    } else {
      map.set(key, { ...item });
    }
  }
  return Array.from(map.values());
}

/**
 * Real reward calculated when an actual CombatEngine unit_died event fires for an enemy.
 */
export function calculateKillReward(params: {
  stage: number;
  isElite: boolean;
  isBoss: boolean;
  rng?: () => number;
}): RewardGrant {
  const stage = Math.max(1, Math.floor(params.stage));
  const rng = params.rng ?? Math.random;
  const mult = params.isBoss ? 8 : params.isElite ? 2.5 : 1;
  const stageScale = 1 + (stage - 1) * 0.22;

  const gold = Math.round(14 * stageScale * mult);
  const xp = Math.round(18 * stageScale * mult);
  const materials = emptyMaterials();
  const items: EquipmentDropItem[] = [];

  if (params.isBoss) {
    materials.obsidianShard += 2;
    materials.roseEssence += 2;
    materials.voidDust += 1;
    items.push(rollEquipmentDrop(stage, rng, `boss_${Math.floor(rng() * 10000)}`, true));
  } else if (params.isElite) {
    materials.obsidianShard += 1;
    if (rng() < 0.55) materials.roseEssence += 1;
    if (rng() < 0.28) {
      items.push(rollEquipmentDrop(stage, rng, `elite_${Math.floor(rng() * 10000)}`, false));
    }
  } else {
    if (rng() < 0.35) materials.obsidianShard += 1;
    if (rng() < 0.16) materials.roseEssence += 1;
    if (rng() < 0.06) materials.voidDust += 1;
    if (rng() < 0.08) {
      items.push(rollEquipmentDrop(stage, rng, `mob_${Math.floor(rng() * 10000)}`, false));
    }
  }

  return { gold, xp, materials, items };
}

/**
 * Bonus reward when CombatEngine emits wave_cleared.
 */
export function calculateWaveClearReward(stage: number, wave: number): RewardGrant {
  const safeStage = Math.max(1, Math.floor(stage));
  const safeWave = Math.max(1, Math.min(3, Math.floor(wave)));
  const stageScale = 1 + (safeStage - 1) * 0.22;
  return {
    gold: Math.round((25 + safeWave * 10) * stageScale),
    xp: Math.round((30 + safeWave * 12) * stageScale),
    materials: {
      obsidianShard: 1,
      roseEssence: safeWave >= 2 ? 1 : 0,
      voidDust: 0,
    },
    items: [],
  };
}

/**
 * Bonus reward when CombatEngine emits stage_cleared.
 */
export function calculateStageClearReward(stage: number, rng: () => number = Math.random): RewardGrant {
  const safeStage = Math.max(1, Math.floor(stage));
  const stageScale = 1 + (safeStage - 1) * 0.24;
  return {
    gold: Math.round(90 * stageScale),
    xp: Math.round(110 * stageScale),
    materials: {
      obsidianShard: 2 + Math.floor(safeStage / 5),
      roseEssence: 1 + Math.floor(safeStage / 8),
      voidDust: 1,
    },
    items: [rollEquipmentDrop(safeStage, rng, `stg_${Math.floor(rng() * 10000)}`, true)],
  };
}

export function estimateRatesPerMinute(stage: number, efficiency = 1.0): {
  goldPerMin: number;
  xpPerMin: number;
} {
  const safeStage = Math.max(1, Math.floor(stage));
  const stageScale = 1 + (safeStage - 1) * 0.22;
  // Base estimate aligned with 3 waves (~11 enemies including 1 boss) per stage clear
  const goldPerStage = 14 * 10 * stageScale + 14 * 8 * stageScale + 90 * stageScale + 135 * stageScale;
  const xpPerStage = 18 * 10 * stageScale + 18 * 8 * stageScale + 110 * stageScale + 162 * stageScale;
  const stagesPerMin = DEFAULT_IDLE_CONFIG.battlesPerMinuteBase / 3;
  return {
    goldPerMin: Math.round(goldPerStage * stagesPerMin * efficiency),
    xpPerMin: Math.round(xpPerStage * stagesPerMin * efficiency),
  };
}

export function buildOfflineWindowClaimId(
  uid: string,
  windowStartMs: number,
  windowEndMs: number,
): string {
  const startSec = Math.floor(windowStartMs / 1000);
  const endSec = Math.floor(windowEndMs / 1000);
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'guest';
  return `off_${safeUid}_${startSec}_${endSec}`;
}

/**
 * Pure, deterministic offline reward calculation.
 * Enforces min/max bounds, offline efficiency ratio, and rejects negative/spoofed clocks.
 */
export function calculateOfflineRewards(params: {
  uid: string;
  elapsedSeconds: number;
  stage: number;
  windowStartMs: number;
  windowEndMs: number;
  config?: IdleConfig;
  isPreview?: boolean;
}): OfflineRewardSummary | null {
  const config = params.config ?? DEFAULT_IDLE_CONFIG;
  const rawElapsedSeconds = Math.floor(params.elapsedSeconds);

  // Reject clock spoofing / backwards time / sub-minimum durations
  if (!Number.isFinite(rawElapsedSeconds) || rawElapsedSeconds < config.minOfflineSeconds) {
    return null;
  }

  const effectiveSeconds = Math.min(rawElapsedSeconds, config.maxOfflineSeconds);
  const capped = rawElapsedSeconds > config.maxOfflineSeconds;
  const fromStage = Math.max(1, Math.min(9999, Math.floor(params.stage)));
  const claimId = buildOfflineWindowClaimId(params.uid, params.windowStartMs, params.windowEndMs);
  const rng = createSeededRng(hashStringToSeed(claimId));

  const minutes = effectiveSeconds / 60;
  const battlesCompleted = Math.max(
    1,
    Math.floor(minutes * config.battlesPerMinuteBase * config.offlineEfficiency),
  );

  // Conservative stage advancement: 1 stage every ~6 offline battles, capped at +25 stages per claim
  const stagesCompleted = Math.min(25, Math.floor(battlesCompleted / 6));
  const toStage = Math.min(9999, fromStage + stagesCompleted);

  const avgStage = Math.round((fromStage + toStage) / 2);
  const rates = estimateRatesPerMinute(avgStage, config.offlineEfficiency);

  const goldEarned = Math.max(10, Math.round(rates.goldPerMin * minutes));
  const xpEarned = Math.max(12, Math.round(rates.xpPerMin * minutes));

  const materials: RewardMaterials = {
    obsidianShard: Math.max(1, Math.floor(battlesCompleted * 0.85)),
    roseEssence: Math.floor(battlesCompleted * 0.42),
    voidDust: Math.floor(battlesCompleted * 0.22),
  };

  // Up to 8 equipment drops per offline session summary to keep UI clean
  const dropCount = Math.min(8, Math.floor(stagesCompleted * 0.8 + (battlesCompleted >= 5 ? 1 : 0)));
  const items: EquipmentDropItem[] = [];
  for (let i = 0; i < dropCount; i += 1) {
    const itemStage = fromStage + Math.floor((stagesCompleted * i) / Math.max(1, dropCount));
    items.push(rollEquipmentDrop(itemStage, rng, `off_${i}`, i === dropCount - 1 && stagesCompleted >= 1));
  }

  return {
    claimId,
    windowStartMs: params.windowStartMs,
    windowEndMs: params.windowEndMs,
    rawElapsedSeconds,
    effectiveSeconds,
    capped,
    efficiency: config.offlineEfficiency,
    battlesCompleted,
    goldEarned,
    xpEarned,
    materials,
    items: mergeEquipmentDrops([], items),
    stagesCompleted,
    fromStage,
    toStage,
    isPreview: params.isPreview,
  };
}

export function validateIdleState(raw: unknown): IdleProgressState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const gold = Number(obj.gold);
  const totalXpEarned = Number(obj.totalXpEarned);
  const highestStage = Number(obj.highestStage);
  const lastActiveMs = Number(obj.lastActiveMs);
  if (
    !Number.isFinite(gold) ||
    gold < 0 ||
    !Number.isFinite(totalXpEarned) ||
    totalXpEarned < 0 ||
    !Number.isFinite(highestStage) ||
    highestStage < 1 ||
    !Number.isFinite(lastActiveMs) ||
    lastActiveMs <= 0
  ) {
    return null;
  }

  const base = createInitialIdleState(lastActiveMs);
  const rawHeroXp = (obj.heroXp ?? {}) as Record<string, unknown>;
  for (const id of ALLOWED_HERO_IDS) {
    const entry = rawHeroXp[id] as Record<string, unknown> | undefined;
    if (entry && typeof entry.level === 'number' && typeof entry.xp === 'number') {
      base.heroXp[id] = {
        level: Math.max(1, Math.min(999, Math.floor(entry.level))),
        xp: Math.max(0, Math.floor(entry.xp)),
      };
    }
  }

  const rawMats = (obj.materials ?? {}) as Record<string, unknown>;
  return {
    gold: Math.floor(gold),
    totalXpEarned: Math.floor(totalXpEarned),
    heroXp: base.heroXp,
    materials: {
      obsidianShard: Math.max(0, Math.floor(Number(rawMats.obsidianShard ?? 0))),
      roseEssence: Math.max(0, Math.floor(Number(rawMats.roseEssence ?? 0))),
      voidDust: Math.max(0, Math.floor(Number(rawMats.voidDust ?? 0))),
    },
    equipmentDrops: Array.isArray(obj.equipmentDrops)
      ? (obj.equipmentDrops as EquipmentDropItem[]).filter(
          (i) => i && typeof i.catalogKey === 'string' && typeof i.count === 'number' && i.count > 0,
        )
      : [],
    totalKills: Math.max(0, Math.floor(Number(obj.totalKills ?? 0))),
    totalWavesCleared: Math.max(0, Math.floor(Number(obj.totalWavesCleared ?? 0))),
    totalStagesCleared: Math.max(0, Math.floor(Number(obj.totalStagesCleared ?? 0))),
    highestStage: Math.max(1, Math.min(9999, Math.floor(highestStage))),
    lastActiveMs: Math.floor(lastActiveMs),
    claimedWindowIds: Array.isArray(obj.claimedWindowIds)
      ? obj.claimedWindowIds.map(String).slice(-DEFAULT_IDLE_CONFIG.maxClaimedWindowHistory)
      : [],
  };
}

export function formatElapsedDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

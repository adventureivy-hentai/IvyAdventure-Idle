import type { Rarity } from '../../shared/types';

export type IdleMaterialId = 'obsidianShard' | 'roseEssence' | 'voidDust';

export type EquipmentCatalogKey =
  | 'rosebladeGreatsword'
  | 'nightwardLance'
  | 'duskTwinblades'
  | 'twilightLantern'
  | 'astralGrimoire'
  | 'obsidianPlate'
  | 'eclipseSignet'
  | 'voidReliquary';

export interface IdleConfig {
  /** Minimum away time before an offline reward summary appears (default: 60s). */
  readonly minOfflineSeconds: number;
  /** Maximum capped away time for offline rewards (default: 12h = 43200s). */
  readonly maxOfflineSeconds: number;
  /** Offline earning rate compared to active combat (default: 0.75 = 75%). */
  readonly offlineEfficiency: number;
  /** Active play earning rate (default: 1.0 = 100%). */
  readonly activeEfficiency: number;
  /** Baseline auto-battle clears per minute at Stage 1. */
  readonly battlesPerMinuteBase: number;
  /** Max recent offline claim IDs stored for idempotency checks. */
  readonly maxClaimedWindowHistory: number;
}

export interface EquipmentDropItem {
  readonly id: string;
  readonly catalogKey: EquipmentCatalogKey;
  readonly rarity: Rarity;
  readonly stageFound: number;
  readonly count: number;
}

export interface HeroXpState {
  level: number;
  xp: number;
}

export interface RewardMaterials {
  obsidianShard: number;
  roseEssence: number;
  voidDust: number;
}

export interface IdleProgressState {
  /** Total earned gold from real combat & claimed offline summaries. */
  gold: number;
  /** Shared earned commander/hero experience pool counter. */
  totalXpEarned: number;
  /** Per-hero level & XP progress keyed by permanent hero ID. */
  heroXp: Record<string, HeroXpState>;
  /** Collected crafting material stacks. */
  materials: RewardMaterials;
  /** Equipment items dropped from real stage clears / bosses / offline runs. */
  equipmentDrops: EquipmentDropItem[];
  /** Total real enemy kills recorded in this progression state. */
  totalKills: number;
  /** Total real waves cleared. */
  totalWavesCleared: number;
  /** Total real stages cleared. */
  totalStagesCleared: number;
  /** Highest eligible stage reached through combat or offline progression. */
  highestStage: number;
  /** Active timestamp heartbeat (ms) used for guest offline estimation. */
  lastActiveMs: number;
  /** Recent claimed offline window IDs preventing duplicate claims. */
  claimedWindowIds: string[];
}

export interface CombatRewardTick {
  readonly kind: 'kill' | 'wave_clear' | 'stage_clear';
  readonly stage: number;
  readonly wave: number;
  readonly isElite?: boolean;
  readonly isBoss?: boolean;
  readonly enemyCharacterId?: string;
}

export interface RewardGrant {
  readonly gold: number;
  readonly xp: number;
  readonly materials: RewardMaterials;
  readonly items: readonly EquipmentDropItem[];
}

export interface OfflineRewardSummary {
  /** Deterministic idempotency key for this offline window. */
  readonly claimId: string;
  readonly windowStartMs: number;
  readonly windowEndMs: number;
  /** Raw away seconds before clamping. */
  readonly rawElapsedSeconds: number;
  /** Clamped away seconds used in reward math (<= maxOfflineSeconds). */
  readonly effectiveSeconds: number;
  readonly capped: boolean;
  readonly efficiency: number;
  readonly battlesCompleted: number;
  readonly goldEarned: number;
  readonly xpEarned: number;
  readonly materials: RewardMaterials;
  readonly items: readonly EquipmentDropItem[];
  readonly stagesCompleted: number;
  readonly fromStage: number;
  readonly toStage: number;
  /** True if generated via Admin preview simulator — never modifies real balances. */
  readonly isPreview?: boolean;
}

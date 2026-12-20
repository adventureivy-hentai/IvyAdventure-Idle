import type { BattleSpeed, FxIntensity, SupportedLocale } from '../../shared/types';
import type { BiomeKey } from '../../game/battlefield';

export const CORE_SAVE_SLOT = 'core';
export const VAULT_DOC_ID = 'state';

export const ALLOWED_BIOMES: readonly BiomeKey[] = [
  'ruined_village',
  'dark_castle',
  'cursed_forest',
  'ancient_ruins',
  'magical_dungeon',
  'forgotten_forest',
  'cursed_kingdom',
  'abyssal_fortress',
] as const;

export const ALLOWED_HERO_IDS = [
  'hero_lilith_vampire',
  'hero_seraphine_priestess',
  'hero_ravenna_assassin',
  'hero_morgana_witch',
  'hero_valeria_knight',
  'hero_nyx_succubus',
  'hero_evelyn_huntress',
  'hero_celestia_empress',
  'hero_akasha_berserker',
  'hero_isabella_nun',
  'hero_lyra_crimson',
  'hero_kael_shadow',
  'hero_soren_gale',
  'hero_mira_thorn',
  'hero_vael_astral',
] as const;

export type KnownHeroId = (typeof ALLOWED_HERO_IDS)[number];

export interface SaveableSettings {
  audioEnabled: boolean;
  scanlinesEnabled: boolean;
  reducedMotion: boolean;
  fxIntensity: FxIntensity;
  battleSpeed: BattleSpeed;
}

export interface RegionProgressEntry {
  unlocked: boolean;
  highestStage: number;
  highestWave: number;
}

export type RegionProgressMap = Partial<Record<BiomeKey, RegionProgressEntry>>;

/**
 * Client-syncable safe player data stored in /players/{uid}/saves/core.
 * Never contains authoritative currencies, inventory, hero levels, or rewards.
 */
export interface CoreSaveData {
  language: SupportedLocale;
  settings: SaveableSettings;
  formation: string[];
  activeBiome: BiomeKey;
  regionProgress: RegionProgressMap;
}

export interface CoreSaveDocument extends CoreSaveData {
  uid: string;
  schemaVersion: number;
  revision: number;
  checksum: string;
  clientDeviceId: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

/**
 * Strictly server-authoritative player vault stored in /players/{uid}/vault/state.
 * Clients may read their own vault document; ALL client writes are denied in firestore.rules.
 */
export interface PlayerCurrencies {
  gold: number;
  gems: number;
  obsidianShards: number;
  roseEssence: number;
  voidDust: number;
}

export interface HeroLevelEntry {
  level: number;
  xp: number;
}

export interface InventoryItemStack {
  itemId: string;
  quantity: number;
}

export interface EquippedGearEntry {
  weapon: string | null;
  armor: string | null;
  accessory: string | null;
  relic: string | null;
}

export interface ForgeProgress {
  level: number;
  totalCrafts: number;
  unlockedRecipes: string[];
}

export interface QuestProgressEntry {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface DungeonProgress {
  highestFloor: number;
  clearedIds: string[];
}

export interface PetProgress {
  ownedIds: string[];
  activePetId: string | null;
}

export interface EventParticipation {
  participatedIds: string[];
  claimedMilestoneIds: string[];
}

export interface GuildMembership {
  guildId: string;
  role: 'leader' | 'officer' | 'member';
  joinedAt: string | null;
}

export interface RewardClaimRecord {
  claimId: string;
  uid: string;
  sourceType: string;
  sourceId: string;
  rewards: Record<string, number>;
  claimedAt: Date | null;
}

export interface PlayerVaultState {
  uid: string;
  schemaVersion: number;
  revision: number;
  commanderLevel: number;
  currencies: PlayerCurrencies;
  heroCollection: string[];
  heroLevels: Record<string, HeroLevelEntry>;
  inventory: InventoryItemStack[];
  equipment: Record<string, EquippedGearEntry>;
  forge: ForgeProgress;
  quests: Record<string, QuestProgressEntry>;
  achievements: string[];
  dungeons: DungeonProgress;
  pets: PetProgress;
  events: EventParticipation;
  guild: GuildMembership | null;
  claimedRewardIds: string[];
  updatedAt: Date | null;
}

export type SaveStatus =
  | 'local_only'
  | 'loading'
  | 'idle'
  | 'dirty'
  | 'saving'
  | 'saved'
  | 'retrying'
  | 'conflict'
  | 'error';

export type SaveErrorKey =
  | 'invalidData'
  | 'offline'
  | 'permissionDenied'
  | 'conflict'
  | 'saveFailed';

export interface SaveConflictInfo {
  localData: CoreSaveData;
  remoteDoc: CoreSaveDocument;
}

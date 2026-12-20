import type { BiomeId } from '../../shared/ids';
import type { ElementType, Rarity } from '../../shared/types';
import type { FullStatBundle, StatKey } from '../equipment/types';

// Preserved legacy export for barrel compatibility
export interface ProgressionState {
  readonly chapter: number;
  readonly stage: number;
  readonly wave: number;
  readonly activeBiomeId: BiomeId;
  readonly highestClearedStage: number;
  readonly lastOfflineClaimAt?: string;
}

export type StoryRegionLink = 'region_forgotten_forest' | 'region_cursed_kingdom' | 'region_abyssal_fortress' | 'tower';

export interface StoryChapterDefinition {
  readonly id: string;
  readonly chapterNumber: number;
  readonly regionId: StoryRegionLink;
  readonly questId: string;
  readonly speakerHeroId: string;
  readonly localeKey: string;
  readonly featuredBossId?: string;
  readonly unlockRewardId?: string;
}

export type QuestCategory =
  | 'main_story'
  | 'daily'
  | 'weekly'
  | 'exploration'
  | 'hero_dev'
  | 'forge'
  | 'dungeon'
  | 'guild';

export type QuestMetricKey =
  | 'story_forest_cleared'
  | 'story_sylvan_boss'
  | 'story_kingdom_entered'
  | 'story_monarch_boss'
  | 'story_fortress_entered'
  | 'story_sovereign_boss'
  | 'story_tower_5'
  | 'daily_enemies_defeated'
  | 'daily_waves_cleared'
  | 'daily_forge_ops'
  | 'daily_dungeon_runs'
  | 'weekly_enemies_defeated'
  | 'weekly_dungeon_runs'
  | 'weekly_forge_ops'
  | 'weekly_tower_clears'
  | 'exploration_total_stages'
  | 'exploration_regions_unlocked'
  | 'hero_equipped_count'
  | 'hero_commander_level'
  | 'pets_unlocked_count'
  | 'forge_total_ops'
  | 'forge_level'
  | 'dungeon_total_wins'
  | 'guild_tributes';

export interface QuestRewardBundle {
  readonly gold?: number;
  readonly gems?: number;
  readonly items?: readonly { readonly itemId: string; readonly quantity: number }[];
  readonly cosmeticRewardId?: string;
  readonly unlockPetId?: string;
}

export interface QuestDefinitionV2 {
  readonly id: string;
  readonly category: QuestCategory;
  readonly metric: QuestMetricKey;
  readonly targetCount: number;
  readonly localeKey: string;
  readonly order: number;
  readonly prerequisiteQuestId?: string;
  readonly rewards: QuestRewardBundle;
}

export type AchievementCategory =
  | 'combat'
  | 'hero_collection'
  | 'equipment_collection'
  | 'forge'
  | 'boss'
  | 'exploration'
  | 'guild'
  | 'social';

export type AchievementMetricKey =
  | 'total_enemies_defeated'
  | 'total_waves_cleared'
  | 'total_bosses_defeated'
  | 'hero_roster_size'
  | 'pets_unlocked_count'
  | 'equipped_slots_count'
  | 'rare_plus_items_count'
  | 'active_set_bonuses_count'
  | 'forge_level'
  | 'forge_total_ops'
  | 'forge_recipes_discovered'
  | 'boss_sylvan_reaver'
  | 'boss_cursed_monarch'
  | 'boss_abyssal_sovereign'
  | 'regions_unlocked_count'
  | 'tower_highest_floor'
  | 'guild_tributes_total'
  | 'social_salutes_sent'
  | 'social_profile_customized';

export interface AchievementDefinition {
  readonly id: string;
  readonly category: AchievementCategory;
  readonly metric: AchievementMetricKey;
  readonly targetCount: number;
  readonly tier: 1 | 2 | 3;
  readonly localeKey: string;
  readonly rewards: QuestRewardBundle;
}

export type CosmeticRewardCategory =
  | 'title'
  | 'avatar'
  | 'frame'
  | 'skin'
  | 'emblem'
  | 'effect'
  | 'trophy';

export interface CosmeticRewardDefinition {
  readonly id: string;
  readonly category: CosmeticRewardCategory;
  readonly rarity: Rarity;
  readonly localeKey: string;
  readonly accentHex: string;
  readonly avatarCharacterId?: string;
  readonly badgeGlyph?: string;
}

export interface PetSkillSpec {
  readonly id: string;
  readonly localeKey: string;
  readonly cooldownSec: number;
  readonly powerBonusPct: number;
}

export interface PetDefinition {
  readonly id: string;
  readonly rarity: Rarity;
  readonly element: ElementType;
  readonly localeKey: string;
  readonly characterId: string;
  readonly hasBattlefieldSprite: boolean;
  readonly skill: PetSkillSpec;
  readonly basePassiveBonuses: Partial<FullStatBundle>;
  readonly perLevelPassiveBonuses: Partial<FullStatBundle>;
  readonly primaryStatKey: StatKey;
  readonly maxLevel: number;
  readonly unlockGoldCost: number;
  readonly unlockMaterial?: { readonly itemId: string; readonly quantity: number };
  readonly unlockStoryChapterReq?: number;
}

export interface OwnedPetState {
  readonly petId: string;
  readonly level: number;
  readonly xp: number;
  readonly unlockedAtIso: string;
}

export interface PlayerCosmeticLoadout {
  readonly activeTitleId: string | null;
  readonly activeAvatarId: string | null;
  readonly activeFrameId: string;
  readonly activeSkinId: string | null;
  readonly activeEmblemId: string | null;
  readonly activeEffectId: string | null;
}

export interface ProgressionCounters {
  readonly totalEnemiesDefeated: number;
  readonly totalWavesCleared: number;
  readonly totalBossesDefeated: number;
  readonly bossesDefeatedById: Record<string, number>;
  readonly totalGuildTributes: number;
  readonly totalSocialSalutes: number;
  readonly dailyDateKey: string;
  readonly dailyEnemiesDefeated: number;
  readonly dailyWavesCleared: number;
  readonly dailyForgeOps: number;
  readonly dailyDungeonRuns: number;
  readonly weeklyKey: string;
  readonly weeklyEnemiesDefeated: number;
  readonly weeklyDungeonRuns: number;
  readonly weeklyForgeOps: number;
  readonly weeklyTowerClears: number;
}

export interface PlayerProgressionState {
  readonly schemaVersion: number;
  readonly bonusGems: number;
  readonly counters: ProgressionCounters;
  readonly claimedQuestIds: readonly string[];
  readonly claimedDailyQuestIds: readonly string[];
  readonly claimedWeeklyQuestIds: readonly string[];
  readonly claimedAchievementIds: readonly string[];
  readonly unlockedRewardIds: readonly string[];
  readonly ownedPets: Record<string, OwnedPetState>;
  readonly activePetId: string | null;
  readonly loadout: PlayerCosmeticLoadout;
  readonly lastServerSyncIso: string | null;
  readonly lastServerTimestampMs: number | null;
}

export interface ProgressionReceiptPayload {
  readonly receiptId: string;
  readonly kind: 'quest_claim' | 'achievement_claim' | 'pet_unlock' | 'pet_upgrade' | 'daily_reset' | 'weekly_reset';
  readonly targetId: string;
  readonly gemsDelta: number;
  readonly goldDelta: number;
  readonly dateKey: string;
}

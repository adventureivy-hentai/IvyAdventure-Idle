import type { AchievementDefinition } from './types';

/**
 * Expandable Achievement Catalog covering all 8 required categories:
 * Combat Milestones, Hero Collection, Equipment Collection, Forge Progression,
 * Boss Victories, Exploration, Guild Participation, and Social Achievements.
 */
export const ACHIEVEMENT_CATALOG: readonly AchievementDefinition[] = [
  // 1. Combat Milestones
  {
    id: 'ach_combat_first_blood',
    category: 'combat',
    metric: 'total_enemies_defeated',
    targetCount: 25,
    tier: 1,
    localeKey: 'combatFirstBlood',
    rewards: { gold: 300, gems: 15, cosmeticRewardId: 'reward_avatar_ember_moth' },
  },
  {
    id: 'ach_combat_wave_breaker',
    category: 'combat',
    metric: 'total_waves_cleared',
    targetCount: 25,
    tier: 2,
    localeKey: 'combatWaveBreaker',
    rewards: { gold: 700, gems: 30 },
  },
  {
    id: 'ach_combat_reaper_hundred',
    category: 'combat',
    metric: 'total_enemies_defeated',
    targetCount: 250,
    tier: 3,
    localeKey: 'combatReaperHundred',
    rewards: { gold: 1500, gems: 60 },
  },

  // 2. Hero Collection
  {
    id: 'ach_hero_vanguard_assembled',
    category: 'hero_collection',
    metric: 'hero_roster_size',
    targetCount: 5,
    tier: 1,
    localeKey: 'heroVanguardAssembled',
    rewards: { gold: 250, gems: 15, unlockPetId: 'pet_ember_moth' },
  },
  {
    id: 'ach_hero_menagerie_keeper',
    category: 'hero_collection',
    metric: 'pets_unlocked_count',
    targetCount: 3,
    tier: 2,
    localeKey: 'heroMenagerieKeeper',
    rewards: { gold: 900, gems: 45, cosmeticRewardId: 'reward_title_beastmaster' },
  },

  // 3. Equipment Collection
  {
    id: 'ach_eqp_ready_for_war',
    category: 'equipment_collection',
    metric: 'equipped_slots_count',
    targetCount: 8,
    tier: 1,
    localeKey: 'eqpReadyForWar',
    rewards: { gold: 400, gems: 20 },
  },
  {
    id: 'ach_eqp_set_harmonist',
    category: 'equipment_collection',
    metric: 'active_set_bonuses_count',
    targetCount: 1,
    tier: 2,
    localeKey: 'eqpSetHarmonist',
    rewards: { gold: 800, gems: 40, cosmeticRewardId: 'reward_skin_crimson_oath' },
  },
  {
    id: 'ach_eqp_vault_archivist',
    category: 'equipment_collection',
    metric: 'rare_plus_items_count',
    targetCount: 6,
    tier: 3,
    localeKey: 'eqpVaultArchivist',
    rewards: { gold: 1100, gems: 50 },
  },

  // 4. Forge Progression
  {
    id: 'ach_forge_spark_starter',
    category: 'forge',
    metric: 'forge_total_ops',
    targetCount: 5,
    tier: 1,
    localeKey: 'forgeSparkStarter',
    rewards: { gold: 450, gems: 20, cosmeticRewardId: 'reward_effect_ember_sparks' },
  },
  {
    id: 'ach_forge_master_anvil',
    category: 'forge',
    metric: 'forge_total_ops',
    targetCount: 15,
    tier: 2,
    localeKey: 'forgeMasterAnvil',
    rewards: { gold: 1200, gems: 55, cosmeticRewardId: 'reward_trophy_master_hammer' },
  },
  {
    id: 'ach_forge_grand_codex',
    category: 'forge',
    metric: 'forge_recipes_discovered',
    targetCount: 8,
    tier: 3,
    localeKey: 'forgeGrandCodex',
    rewards: { gold: 1400, gems: 60, cosmeticRewardId: 'reward_title_grand_smith' },
  },

  // 5. Boss Victories
  {
    id: 'ach_boss_sylvan',
    category: 'boss',
    metric: 'boss_sylvan_reaver',
    targetCount: 1,
    tier: 1,
    localeKey: 'bossSylvan',
    rewards: { gold: 650, gems: 35, cosmeticRewardId: 'reward_trophy_sylvan_horn' },
  },
  {
    id: 'ach_boss_monarch',
    category: 'boss',
    metric: 'boss_cursed_monarch',
    targetCount: 1,
    tier: 2,
    localeKey: 'bossMonarch',
    rewards: { gold: 1100, gems: 55, cosmeticRewardId: 'reward_title_regicide' },
  },
  {
    id: 'ach_boss_sovereign',
    category: 'boss',
    metric: 'boss_abyssal_sovereign',
    targetCount: 1,
    tier: 3,
    localeKey: 'bossSovereign',
    rewards: {
      gold: 2500,
      gems: 120,
      cosmeticRewardId: 'reward_title_abyss_breaker',
    },
  },

  // 6. Exploration
  {
    id: 'ach_exp_cursed_frontiers',
    category: 'exploration',
    metric: 'regions_unlocked_count',
    targetCount: 2,
    tier: 1,
    localeKey: 'expCursedFrontiers',
    rewards: { gold: 600, gems: 30, cosmeticRewardId: 'reward_title_forest_warden' },
  },
  {
    id: 'ach_exp_spire_climber',
    category: 'exploration',
    metric: 'tower_highest_floor',
    targetCount: 5,
    tier: 2,
    localeKey: 'expSpireClimber',
    rewards: { gold: 1000, gems: 50, cosmeticRewardId: 'reward_emblem_eclipse_crown' },
  },

  // 7. Guild Participation
  {
    id: 'ach_guild_initiate',
    category: 'guild',
    metric: 'guild_tributes_total',
    targetCount: 1,
    tier: 1,
    localeKey: 'guildInitiate',
    rewards: { gold: 300, gems: 15, cosmeticRewardId: 'reward_emblem_rose_crest' },
  },
  {
    id: 'ach_guild_quartermaster',
    category: 'guild',
    metric: 'guild_tributes_total',
    targetCount: 10,
    tier: 2,
    localeKey: 'guildQuartermaster',
    rewards: { gold: 1200, gems: 60, cosmeticRewardId: 'reward_avatar_sovereign' },
  },

  // 8. Social Achievements
  {
    id: 'ach_social_banner_custom',
    category: 'social',
    metric: 'social_profile_customized',
    targetCount: 1,
    tier: 1,
    localeKey: 'socialBannerCustom',
    rewards: { gold: 300, gems: 20, cosmeticRewardId: 'reward_frame_rose_gold' },
  },
  {
    id: 'ach_social_fellowship_salute',
    category: 'social',
    metric: 'social_salutes_sent',
    targetCount: 3,
    tier: 2,
    localeKey: 'socialFellowshipSalute',
    rewards: { gold: 650, gems: 35, cosmeticRewardId: 'reward_effect_lunar_halo' },
  },
];

export function getAchievementById(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENT_CATALOG.find((a) => a.id === id);
}

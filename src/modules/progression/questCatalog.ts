import type { QuestDefinitionV2 } from './types';

/**
 * Expandable Quest Catalog covering all 8 required quest types:
 * Main Story, Daily, Weekly, Exploration, Hero Development, Forge, Dungeon, Guild.
 */
export const QUEST_CATALOG: readonly QuestDefinitionV2[] = [
  // MAIN STORY (7 sequential chapters across Regions & Tower)
  {
    id: 'quest_story_forest_entry',
    category: 'main_story',
    metric: 'story_forest_cleared',
    targetCount: 1,
    localeKey: 'storyForestEntry',
    order: 1,
    rewards: {
      gold: 300,
      gems: 20,
      cosmeticRewardId: 'reward_title_vanguard',
      unlockPetId: 'pet_ember_moth',
    },
  },
  {
    id: 'quest_story_sylvan_reaver',
    category: 'main_story',
    metric: 'story_sylvan_boss',
    targetCount: 1,
    localeKey: 'storySylvanReaver',
    order: 2,
    prerequisiteQuestId: 'quest_story_forest_entry',
    rewards: {
      gold: 600,
      gems: 35,
      items: [{ itemId: 'item_sylvan_bark', quantity: 4 }],
      cosmeticRewardId: 'reward_trophy_sylvan_horn',
    },
  },
  {
    id: 'quest_story_cursed_gates',
    category: 'main_story',
    metric: 'story_kingdom_entered',
    targetCount: 1,
    localeKey: 'storyCursedGates',
    order: 3,
    prerequisiteQuestId: 'quest_story_sylvan_reaver',
    rewards: {
      gold: 800,
      gems: 40,
      cosmeticRewardId: 'reward_frame_rose_gold',
    },
  },
  {
    id: 'quest_story_cursed_monarch',
    category: 'main_story',
    metric: 'story_monarch_boss',
    targetCount: 1,
    localeKey: 'storyCursedMonarch',
    order: 4,
    prerequisiteQuestId: 'quest_story_cursed_gates',
    rewards: {
      gold: 1200,
      gems: 60,
      items: [{ itemId: 'item_cursed_crest', quantity: 4 }],
      cosmeticRewardId: 'reward_trophy_cursed_scepter',
    },
  },
  {
    id: 'quest_story_abyssal_gates',
    category: 'main_story',
    metric: 'story_fortress_entered',
    targetCount: 1,
    localeKey: 'storyAbyssalGates',
    order: 5,
    prerequisiteQuestId: 'quest_story_cursed_monarch',
    rewards: {
      gold: 1500,
      gems: 75,
      cosmeticRewardId: 'reward_skin_void_forged',
    },
  },
  {
    id: 'quest_story_abyssal_sovereign',
    category: 'main_story',
    metric: 'story_sovereign_boss',
    targetCount: 1,
    localeKey: 'storyAbyssalSovereign',
    order: 6,
    prerequisiteQuestId: 'quest_story_abyssal_gates',
    rewards: {
      gold: 2500,
      gems: 150,
      cosmeticRewardId: 'reward_trophy_sovereign_core',
      unlockPetId: 'pet_eclipse_grimoire',
    },
  },
  {
    id: 'quest_story_eternal_vigil',
    category: 'main_story',
    metric: 'story_tower_5',
    targetCount: 1,
    localeKey: 'storyEternalVigil',
    order: 7,
    prerequisiteQuestId: 'quest_story_forest_entry',
    rewards: {
      gold: 1400,
      gems: 80,
      cosmeticRewardId: 'reward_effect_void_runes',
    },
  },

  // DAILY (Server UTC Date Reset)
  {
    id: 'quest_daily_slay_foes',
    category: 'daily',
    metric: 'daily_enemies_defeated',
    targetCount: 15,
    localeKey: 'dailySlayFoes',
    order: 1,
    rewards: { gold: 250, gems: 10 },
  },
  {
    id: 'quest_daily_clear_waves',
    category: 'daily',
    metric: 'daily_waves_cleared',
    targetCount: 4,
    localeKey: 'dailyClearWaves',
    order: 2,
    rewards: {
      gold: 300,
      gems: 12,
      items: [{ itemId: 'item_obsidian_shard', quantity: 2 }],
    },
  },
  {
    id: 'quest_daily_forge_strike',
    category: 'daily',
    metric: 'daily_forge_ops',
    targetCount: 1,
    localeKey: 'dailyForgeStrike',
    order: 3,
    rewards: {
      gold: 200,
      gems: 10,
      items: [{ itemId: 'item_iron_whetstone', quantity: 2 }],
    },
  },
  {
    id: 'quest_daily_dungeon_raid',
    category: 'daily',
    metric: 'daily_dungeon_runs',
    targetCount: 1,
    localeKey: 'dailyDungeonRaid',
    order: 4,
    rewards: { gold: 350, gems: 15 },
  },

  // WEEKLY (Server UTC ISO Week Reset)
  {
    id: 'quest_weekly_vanguard_march',
    category: 'weekly',
    metric: 'weekly_enemies_defeated',
    targetCount: 100,
    localeKey: 'weeklyVanguardMarch',
    order: 1,
    rewards: {
      gold: 1200,
      gems: 45,
      items: [{ itemId: 'item_rose_essence', quantity: 5 }],
    },
  },
  {
    id: 'quest_weekly_dungeon_delver',
    category: 'weekly',
    metric: 'weekly_dungeon_runs',
    targetCount: 5,
    localeKey: 'weeklyDungeonDelver',
    order: 2,
    rewards: {
      gold: 1500,
      gems: 60,
      cosmeticRewardId: 'reward_effect_lunar_halo',
    },
  },
  {
    id: 'quest_weekly_master_smith',
    category: 'weekly',
    metric: 'weekly_forge_ops',
    targetCount: 6,
    localeKey: 'weeklyMasterSmith',
    order: 3,
    rewards: {
      gold: 1000,
      gems: 50,
      items: [{ itemId: 'item_star_essence', quantity: 2 }],
    },
  },
  {
    id: 'quest_weekly_spire_ascent',
    category: 'weekly',
    metric: 'weekly_tower_clears',
    targetCount: 3,
    localeKey: 'weeklySpireAscent',
    order: 4,
    rewards: {
      gold: 1100,
      gems: 55,
      cosmeticRewardId: 'reward_frame_astral_cyan',
    },
  },

  // EXPLORATION
  {
    id: 'quest_exp_scout_paths',
    category: 'exploration',
    metric: 'exploration_total_stages',
    targetCount: 3,
    localeKey: 'expScoutPaths',
    order: 1,
    rewards: {
      gold: 450,
      gems: 20,
      cosmeticRewardId: 'reward_skin_sylvan_moon',
    },
  },
  {
    id: 'quest_exp_twin_realms',
    category: 'exploration',
    metric: 'exploration_regions_unlocked',
    targetCount: 2,
    localeKey: 'expTwinRealms',
    order: 2,
    rewards: {
      gold: 750,
      gems: 35,
      cosmeticRewardId: 'reward_title_forest_warden',
    },
  },

  // HERO DEVELOPMENT
  {
    id: 'quest_hero_arm_vanguard',
    category: 'hero_dev',
    metric: 'hero_equipped_count',
    targetCount: 5,
    localeKey: 'heroArmVanguard',
    order: 1,
    rewards: {
      gold: 400,
      gems: 20,
      cosmeticRewardId: 'reward_skin_crimson_oath',
    },
  },
  {
    id: 'quest_hero_commander_rank',
    category: 'hero_dev',
    metric: 'hero_commander_level',
    targetCount: 3,
    localeKey: 'heroCommanderRank',
    order: 2,
    rewards: {
      gold: 600,
      gems: 30,
      cosmeticRewardId: 'reward_emblem_rose_crest',
    },
  },
  {
    id: 'quest_hero_bond_companions',
    category: 'hero_dev',
    metric: 'pets_unlocked_count',
    targetCount: 2,
    localeKey: 'heroBondCompanions',
    order: 3,
    rewards: {
      gold: 500,
      gems: 25,
      cosmeticRewardId: 'reward_title_beastmaster',
    },
  },

  // FORGE
  {
    id: 'quest_forge_apprentice',
    category: 'forge',
    metric: 'forge_total_ops',
    targetCount: 3,
    localeKey: 'forgeApprentice',
    order: 1,
    rewards: {
      gold: 350,
      gems: 20,
      cosmeticRewardId: 'reward_effect_ember_sparks',
    },
  },
  {
    id: 'quest_forge_adept',
    category: 'forge',
    metric: 'forge_level',
    targetCount: 2,
    localeKey: 'forgeAdept',
    order: 2,
    rewards: {
      gold: 700,
      gems: 35,
      cosmeticRewardId: 'reward_emblem_anvil_sigil',
    },
  },

  // DUNGEON
  {
    id: 'quest_dng_first_raid',
    category: 'dungeon',
    metric: 'dungeon_total_wins',
    targetCount: 1,
    localeKey: 'dngFirstRaid',
    order: 1,
    rewards: {
      gold: 400,
      gems: 25,
      cosmeticRewardId: 'reward_emblem_eclipse_crown',
    },
  },
  {
    id: 'quest_dng_veteran_delver',
    category: 'dungeon',
    metric: 'dungeon_total_wins',
    targetCount: 5,
    localeKey: 'dngVeteranDelver',
    order: 2,
    rewards: {
      gold: 950,
      gems: 50,
      cosmeticRewardId: 'reward_frame_abyssal_flame',
    },
  },

  // GUILD
  {
    id: 'quest_guild_charter_oath',
    category: 'guild',
    metric: 'guild_tributes',
    targetCount: 1,
    localeKey: 'guildCharterOath',
    order: 1,
    rewards: {
      gold: 300,
      gems: 20,
      items: [{ itemId: 'item_dawn_elixir', quantity: 2 }],
    },
  },
  {
    id: 'quest_guild_war_supplies',
    category: 'guild',
    metric: 'guild_tributes',
    targetCount: 5,
    localeKey: 'guildWarSupplies',
    order: 2,
    rewards: {
      gold: 850,
      gems: 45,
      cosmeticRewardId: 'reward_avatar_briar_fox',
    },
  },
];

export function getQuestById(id: string): QuestDefinitionV2 | undefined {
  return QUEST_CATALOG.find((q) => q.id === id);
}

import type { StoryChapterDefinition } from './types';

/**
 * Original Gothic Fantasy Story Chronicle for IvyAdventure: Dark Idle Legends.
 * Connects Forgotten Forest, Cursed Kingdom, and Abyssal Fortress sequentially.
 */
export const STORY_CHAPTER_CATALOG: readonly StoryChapterDefinition[] = [
  {
    id: 'chapter_1_outer_ward',
    chapterNumber: 1,
    regionId: 'region_forgotten_forest',
    questId: 'quest_story_forest_entry',
    speakerHeroId: 'hero_lyra_crimson',
    localeKey: 'ch1',
    unlockRewardId: 'reward_title_vanguard',
  },
  {
    id: 'chapter_2_blight_roots',
    chapterNumber: 2,
    regionId: 'region_forgotten_forest',
    questId: 'quest_story_sylvan_reaver',
    speakerHeroId: 'hero_mira_thorn',
    localeKey: 'ch2',
    featuredBossId: 'boss_sylvan_reaver',
    unlockRewardId: 'reward_trophy_sylvan_horn',
  },
  {
    id: 'chapter_3_cursed_gates',
    chapterNumber: 3,
    regionId: 'region_cursed_kingdom',
    questId: 'quest_story_cursed_gates',
    speakerHeroId: 'hero_kael_shadow',
    localeKey: 'ch3',
    unlockRewardId: 'reward_frame_rose_gold',
  },
  {
    id: 'chapter_4_shattered_crown',
    chapterNumber: 4,
    regionId: 'region_cursed_kingdom',
    questId: 'quest_story_cursed_monarch',
    speakerHeroId: 'hero_soren_gale',
    localeKey: 'ch4',
    featuredBossId: 'boss_cursed_monarch',
    unlockRewardId: 'reward_trophy_cursed_scepter',
  },
  {
    id: 'chapter_5_obsidian_march',
    chapterNumber: 5,
    regionId: 'region_abyssal_fortress',
    questId: 'quest_story_abyssal_gates',
    speakerHeroId: 'hero_vael_astral',
    localeKey: 'ch5',
    unlockRewardId: 'reward_skin_void_forged',
  },
  {
    id: 'chapter_6_void_throne',
    chapterNumber: 6,
    regionId: 'region_abyssal_fortress',
    questId: 'quest_story_abyssal_sovereign',
    speakerHeroId: 'hero_lyra_crimson',
    localeKey: 'ch6',
    featuredBossId: 'boss_abyssal_sovereign',
    unlockRewardId: 'reward_trophy_sovereign_core',
  },
  {
    id: 'chapter_7_eclipse_vigil',
    chapterNumber: 7,
    regionId: 'tower',
    questId: 'quest_story_eternal_vigil',
    speakerHeroId: 'hero_vael_astral',
    localeKey: 'ch7',
    unlockRewardId: 'reward_effect_void_runes',
  },
];

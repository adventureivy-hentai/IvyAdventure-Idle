import type { CosmeticRewardDefinition } from './types';

export const COSMETIC_REWARD_CATALOG: readonly CosmeticRewardDefinition[] = [
  // Titles
  {
    id: 'reward_title_vanguard',
    category: 'title',
    rarity: 'uncommon',
    localeKey: 'titleVanguard',
    accentHex: '#4ade80',
  },
  {
    id: 'reward_title_forest_warden',
    category: 'title',
    rarity: 'rare',
    localeKey: 'titleForestWarden',
    accentHex: '#38bdf8',
  },
  {
    id: 'reward_title_regicide',
    category: 'title',
    rarity: 'epic',
    localeKey: 'titleRegicide',
    accentHex: '#c084fc',
  },
  {
    id: 'reward_title_abyss_breaker',
    category: 'title',
    rarity: 'legendary',
    localeKey: 'titleAbyssBreaker',
    accentHex: '#f5c451',
  },
  {
    id: 'reward_title_grand_smith',
    category: 'title',
    rarity: 'epic',
    localeKey: 'titleGrandSmith',
    accentHex: '#f97316',
  },
  {
    id: 'reward_title_beastmaster',
    category: 'title',
    rarity: 'rare',
    localeKey: 'titleBeastmaster',
    accentHex: '#f472b6',
  },

  // Unlockable Avatars
  {
    id: 'reward_avatar_ember_moth',
    category: 'avatar',
    rarity: 'uncommon',
    localeKey: 'avatarEmberMoth',
    accentHex: '#f97316',
    avatarCharacterId: 'pet_ember_moth',
  },
  {
    id: 'reward_avatar_briar_fox',
    category: 'avatar',
    rarity: 'rare',
    localeKey: 'avatarBriarFox',
    accentHex: '#4ade80',
    avatarCharacterId: 'pet_briar_fox',
  },
  {
    id: 'reward_avatar_sovereign',
    category: 'avatar',
    rarity: 'mythic',
    localeKey: 'avatarSovereign',
    accentHex: '#e11d6b',
    avatarCharacterId: 'boss_abyssal_sovereign',
  },

  // Profile Frames
  {
    id: 'reward_frame_iron',
    category: 'frame',
    rarity: 'common',
    localeKey: 'frameIron',
    accentHex: '#94a3b8',
  },
  {
    id: 'reward_frame_rose_gold',
    category: 'frame',
    rarity: 'rare',
    localeKey: 'frameRoseGold',
    accentHex: '#f472b6',
  },
  {
    id: 'reward_frame_astral_cyan',
    category: 'frame',
    rarity: 'epic',
    localeKey: 'frameAstralCyan',
    accentHex: '#38bdf8',
  },
  {
    id: 'reward_frame_abyssal_flame',
    category: 'frame',
    rarity: 'legendary',
    localeKey: 'frameAbyssalFlame',
    accentHex: '#f97316',
  },

  // Squad Skins
  {
    id: 'reward_skin_crimson_oath',
    category: 'skin',
    rarity: 'rare',
    localeKey: 'skinCrimsonOath',
    accentHex: '#e11d6b',
  },
  {
    id: 'reward_skin_sylvan_moon',
    category: 'skin',
    rarity: 'epic',
    localeKey: 'skinSylvanMoon',
    accentHex: '#4ade80',
  },
  {
    id: 'reward_skin_void_forged',
    category: 'skin',
    rarity: 'legendary',
    localeKey: 'skinVoidForged',
    accentHex: '#9b5de5',
  },

  // Emblems
  {
    id: 'reward_emblem_rose_crest',
    category: 'emblem',
    rarity: 'rare',
    localeKey: 'emblemRoseCrest',
    accentHex: '#f472b6',
    badgeGlyph: 'rose',
  },
  {
    id: 'reward_emblem_anvil_sigil',
    category: 'emblem',
    rarity: 'epic',
    localeKey: 'emblemAnvilSigil',
    accentHex: '#f5c451',
    badgeGlyph: 'anvil',
  },
  {
    id: 'reward_emblem_eclipse_crown',
    category: 'emblem',
    rarity: 'legendary',
    localeKey: 'emblemEclipseCrown',
    accentHex: '#38bdf8',
    badgeGlyph: 'crown',
  },

  // Decorative Effects
  {
    id: 'reward_effect_ember_sparks',
    category: 'effect',
    rarity: 'rare',
    localeKey: 'effectEmberSparks',
    accentHex: '#f97316',
  },
  {
    id: 'reward_effect_lunar_halo',
    category: 'effect',
    rarity: 'epic',
    localeKey: 'effectLunarHalo',
    accentHex: '#38bdf8',
  },
  {
    id: 'reward_effect_void_runes',
    category: 'effect',
    rarity: 'mythic',
    localeKey: 'effectVoidRunes',
    accentHex: '#c084fc',
  },

  // Trophies
  {
    id: 'reward_trophy_sylvan_horn',
    category: 'trophy',
    rarity: 'rare',
    localeKey: 'trophySylvanHorn',
    accentHex: '#4ade80',
  },
  {
    id: 'reward_trophy_cursed_scepter',
    category: 'trophy',
    rarity: 'epic',
    localeKey: 'trophyCursedScepter',
    accentHex: '#f5c451',
  },
  {
    id: 'reward_trophy_sovereign_core',
    category: 'trophy',
    rarity: 'mythic',
    localeKey: 'trophySovereignCore',
    accentHex: '#e11d6b',
  },
  {
    id: 'reward_trophy_master_hammer',
    category: 'trophy',
    rarity: 'legendary',
    localeKey: 'trophyMasterHammer',
    accentHex: '#f97316',
  },
];

export const DEFAULT_UNLOCKED_REWARD_IDS: readonly string[] = ['reward_frame_iron'];

export function getCosmeticRewardById(id: string): CosmeticRewardDefinition | undefined {
  return COSMETIC_REWARD_CATALOG.find((r) => r.id === id);
}

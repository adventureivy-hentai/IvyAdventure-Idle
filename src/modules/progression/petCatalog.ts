import type { PetDefinition } from './types';

/**
 * Config-driven Pet Collection Catalog.
 * All pets connect to the shared character animation registry and apply real passive stats
 * inside CombatEngine & headless World/Dungeon encounters.
 */
export const PET_CATALOG: readonly PetDefinition[] = [
  {
    id: 'pet_ember_moth',
    rarity: 'common',
    element: 'crimson',
    localeKey: 'emberMoth',
    characterId: 'pet_ember_moth',
    hasBattlefieldSprite: true,
    skill: {
      id: 'pet_skill_ember_dust',
      localeKey: 'emberDust',
      cooldownSec: 7,
      powerBonusPct: 8,
    },
    basePassiveBonuses: {
      attack: 12,
      hp: 65,
      critRate: 0.02,
    },
    perLevelPassiveBonuses: {
      attack: 4,
      hp: 24,
      critRate: 0.002,
    },
    primaryStatKey: 'attack',
    maxLevel: 20,
    unlockGoldCost: 150,
  },
  {
    id: 'pet_lantern_wisp',
    rarity: 'uncommon',
    element: 'astral',
    localeKey: 'lanternWisp',
    characterId: 'pet_lantern_wisp',
    hasBattlefieldSprite: true,
    skill: {
      id: 'pet_skill_soul_beacon',
      localeKey: 'soulBeacon',
      cooldownSec: 8,
      powerBonusPct: 12,
    },
    basePassiveBonuses: {
      healing: 0.06,
      skillPower: 0.05,
      hp: 95,
    },
    perLevelPassiveBonuses: {
      healing: 0.006,
      skillPower: 0.005,
      hp: 30,
    },
    primaryStatKey: 'skillPower',
    maxLevel: 20,
    unlockGoldCost: 350,
    unlockMaterial: { itemId: 'item_void_dust', quantity: 2 },
  },
  {
    id: 'pet_briar_fox',
    rarity: 'rare',
    element: 'shadow',
    localeKey: 'briarFox',
    characterId: 'pet_briar_fox',
    hasBattlefieldSprite: true,
    skill: {
      id: 'pet_skill_thorn_pounce',
      localeKey: 'thornPounce',
      cooldownSec: 6.5,
      powerBonusPct: 15,
    },
    basePassiveBonuses: {
      attackSpeed: 0.08,
      evasion: 0.04,
      critRate: 0.04,
      attack: 18,
    },
    perLevelPassiveBonuses: {
      attackSpeed: 0.006,
      evasion: 0.003,
      critRate: 0.003,
      attack: 6,
    },
    primaryStatKey: 'attackSpeed',
    maxLevel: 20,
    unlockGoldCost: 650,
    unlockMaterial: { itemId: 'item_sylvan_bark', quantity: 3 },
  },
  {
    id: 'pet_gargoyle_cub',
    rarity: 'epic',
    element: 'arcane',
    localeKey: 'gargoyleCub',
    characterId: 'pet_gargoyle_cub',
    hasBattlefieldSprite: true,
    skill: {
      id: 'pet_skill_stone_aegis',
      localeKey: 'stoneAegis',
      cooldownSec: 9,
      powerBonusPct: 18,
    },
    basePassiveBonuses: {
      defense: 22,
      hp: 180,
      resistance: 0.05,
    },
    perLevelPassiveBonuses: {
      defense: 7,
      hp: 48,
      resistance: 0.004,
    },
    primaryStatKey: 'defense',
    maxLevel: 20,
    unlockGoldCost: 1100,
    unlockMaterial: { itemId: 'item_cursed_crest', quantity: 3 },
  },
  {
    id: 'pet_void_serpent',
    rarity: 'legendary',
    element: 'void',
    localeKey: 'voidSerpent',
    characterId: 'pet_void_serpent',
    hasBattlefieldSprite: true,
    skill: {
      id: 'pet_skill_abyssal_coil',
      localeKey: 'abyssalCoil',
      cooldownSec: 7.5,
      powerBonusPct: 24,
    },
    basePassiveBonuses: {
      attack: 34,
      elementalDamage: 0.1,
      critDamage: 0.18,
      accuracy: 0.06,
    },
    perLevelPassiveBonuses: {
      attack: 9,
      elementalDamage: 0.008,
      critDamage: 0.015,
      accuracy: 0.005,
    },
    primaryStatKey: 'elementalDamage',
    maxLevel: 20,
    unlockGoldCost: 1800,
    unlockMaterial: { itemId: 'item_abyssal_core', quantity: 2 },
  },
  {
    id: 'pet_eclipse_grimoire',
    rarity: 'mythic',
    element: 'astral',
    localeKey: 'eclipseGrimoire',
    characterId: 'pet_eclipse_grimoire',
    hasBattlefieldSprite: false,
    skill: {
      id: 'pet_skill_sovereign_verse',
      localeKey: 'sovereignVerse',
      cooldownSec: 10,
      powerBonusPct: 30,
    },
    basePassiveBonuses: {
      attack: 40,
      defense: 24,
      hp: 220,
      skillPower: 0.12,
      elementalDamage: 0.12,
    },
    perLevelPassiveBonuses: {
      attack: 10,
      defense: 6,
      hp: 55,
      skillPower: 0.01,
      elementalDamage: 0.01,
    },
    primaryStatKey: 'skillPower',
    maxLevel: 20,
    unlockGoldCost: 2600,
    unlockMaterial: { itemId: 'item_obsidian_shard', quantity: 6 },
    unlockStoryChapterReq: 6,
  },
];

export function getPetById(id: string): PetDefinition | undefined {
  return PET_CATALOG.find((p) => p.id === id);
}

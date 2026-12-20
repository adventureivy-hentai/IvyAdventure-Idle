import type { BiomeKey } from '../../game/battlefield/types';
import type { TowerMilestoneDefinition } from '../world/types';

export const TOWER_BIOME_ROTATION: readonly BiomeKey[] = [
  'forgotten_forest',
  'cursed_kingdom',
  'dark_castle',
  'magical_dungeon',
  'abyssal_fortress',
];

export const TOWER_BOSS_ROTATION: readonly string[] = [
  'boss_sylvan_reaver',
  'boss_cursed_monarch',
  'boss_eclipse_warden',
  'boss_abyssal_sovereign',
];

export const TOWER_MILESTONE_CATALOG: readonly TowerMilestoneDefinition[] = [
  {
    floor: 5,
    localeKey: 'floor5',
    goldReward: 650,
    gemsReward: 30,
    itemGrants: [
      { itemId: 'item_sylvan_bark', quantity: 4 },
      { itemId: 'item_iron_whetstone', quantity: 3 },
    ],
  },
  {
    floor: 10,
    localeKey: 'floor10',
    goldReward: 1200,
    gemsReward: 50,
    itemGrants: [
      { itemId: 'item_nightward_cuirass', quantity: 1 },
      { itemId: 'item_rose_essence', quantity: 4 },
    ],
  },
  {
    floor: 15,
    localeKey: 'floor15',
    goldReward: 1850,
    gemsReward: 75,
    itemGrants: [
      { itemId: 'item_cursed_crest', quantity: 5 },
      { itemId: 'item_astral_grimoire', quantity: 1 },
    ],
  },
  {
    floor: 20,
    localeKey: 'floor20',
    goldReward: 2600,
    gemsReward: 100,
    itemGrants: [
      { itemId: 'item_crimson_talisman', quantity: 1 },
      { itemId: 'item_star_essence', quantity: 2 },
    ],
  },
  {
    floor: 25,
    localeKey: 'floor25',
    goldReward: 3600,
    gemsReward: 135,
    itemGrants: [
      { itemId: 'item_roseblade_greatsword', quantity: 1 },
      { itemId: 'item_abyssal_core', quantity: 3 },
    ],
  },
  {
    floor: 30,
    localeKey: 'floor30',
    goldReward: 4800,
    gemsReward: 175,
    itemGrants: [
      { itemId: 'item_obsidian_plate', quantity: 1 },
      { itemId: 'item_star_essence', quantity: 3 },
    ],
  },
  {
    floor: 40,
    localeKey: 'floor40',
    goldReward: 6800,
    gemsReward: 240,
    itemGrants: [
      { itemId: 'item_eclipse_crown', quantity: 1 },
      { itemId: 'item_warden_seal', quantity: 1 },
    ],
  },
  {
    floor: 50,
    localeKey: 'floor50',
    goldReward: 9500,
    gemsReward: 320,
    itemGrants: [
      { itemId: 'item_duskweaver_ring', quantity: 1 },
      { itemId: 'item_abyssal_core', quantity: 6 },
    ],
  },
  {
    floor: 75,
    localeKey: 'floor75',
    goldReward: 14500,
    gemsReward: 500,
    itemGrants: [
      { itemId: 'item_void_reliquary', quantity: 1 },
      { itemId: 'item_sovereign_sigil', quantity: 1 },
    ],
  },
  {
    floor: 100,
    localeKey: 'floor100',
    goldReward: 25000,
    gemsReward: 850,
    itemGrants: [
      { itemId: 'item_void_reliquary', quantity: 1 },
      { itemId: 'item_duskweaver_ring', quantity: 1 },
      { itemId: 'item_star_essence', quantity: 6 },
    ],
  },
];

export const TOWER_MILESTONE_MAP: ReadonlyMap<number, TowerMilestoneDefinition> = new Map(
  TOWER_MILESTONE_CATALOG.map((m) => [m.floor, m]),
);

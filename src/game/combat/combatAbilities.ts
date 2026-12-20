import type { PassiveDefinition, SkillDefinition } from './types';

export const HERO_SKILLS: Readonly<Record<string, readonly SkillDefinition[]>> = {
  hero_lilith_vampire: [
    {
      id: 'skill_lilith_crimson_bite',
      name: 'Vampiric Slash',
      cooldownMs: 5000,
      powerMultiplier: 2.1,
      element: 'crimson',
      target: 'single_enemy',
      statusEffect: { type: 'bleed', durationMs: 4000, tickIntervalMs: 1300, potency: 20 },
    },
  ],
  hero_seraphine_priestess: [
    {
      id: 'skill_seraphine_twilight_hymn',
      name: 'Twilight Hymn',
      cooldownMs: 5600,
      powerMultiplier: 0,
      element: 'arcane',
      target: 'lowest_ally',
      healRatio: 2.8,
      statusEffect: { type: 'def_up', durationMs: 4000, potency: 0.2 },
    },
  ],
  hero_ravenna_assassin: [
    {
      id: 'skill_ravenna_shadow_strike',
      name: 'Shadow Flurry',
      cooldownMs: 4400,
      powerMultiplier: 1.8,
      element: 'shadow',
      target: 'single_enemy',
      statusEffect: { type: 'bleed', durationMs: 3500, tickIntervalMs: 1000, potency: 22 },
    },
  ],
  hero_morgana_witch: [
    {
      id: 'skill_morgana_hellfire',
      name: 'Hellfire Hex',
      cooldownMs: 5200,
      powerMultiplier: 1.7,
      element: 'crimson',
      target: 'all_enemies',
      statusEffect: { type: 'burn', durationMs: 4000, tickIntervalMs: 1000, potency: 25 },
    },
  ],
  hero_valeria_knight: [
    {
      id: 'skill_valeria_aegis',
      name: 'Obsidian Bulwark',
      cooldownMs: 6500,
      powerMultiplier: 0,
      element: 'astral',
      target: 'all_allies',
      shieldRatio: 0.2,
      statusEffect: { type: 'def_up', durationMs: 5000, potency: 0.3 },
    },
  ],
  hero_nyx_succubus: [
    {
      id: 'skill_nyx_curse',
      name: 'Abyssal Kiss',
      cooldownMs: 5000,
      powerMultiplier: 1.6,
      element: 'void',
      target: 'single_enemy',
      statusEffect: { type: 'curse', durationMs: 4500, potency: 0.25 },
    },
  ],
  hero_evelyn_huntress: [
    {
      id: 'skill_evelyn_arrow',
      name: 'Moonlit Shot',
      cooldownMs: 4600,
      powerMultiplier: 1.75,
      element: 'void',
      target: 'single_enemy',
      statusEffect: { type: 'chill', durationMs: 3500, potency: 0.2 },
    },
  ],
  hero_celestia_empress: [
    {
      id: 'skill_celestia_blizzard',
      name: 'Starlight Blizzard',
      cooldownMs: 5500,
      powerMultiplier: 1.85,
      element: 'astral',
      target: 'all_enemies',
      statusEffect: { type: 'chill', durationMs: 4200, potency: 0.28 },
    },
  ],
  hero_akasha_berserker: [
    {
      id: 'skill_akasha_frenzy',
      name: 'Bloodlust Slam',
      cooldownMs: 4800,
      powerMultiplier: 2.0,
      element: 'crimson',
      target: 'single_enemy',
      statusEffect: { type: 'bleed', durationMs: 3800, tickIntervalMs: 1200, potency: 18 },
    },
  ],
  hero_isabella_nun: [
    {
      id: 'skill_isabella_sanctuary',
      name: 'Sacred Benediction',
      cooldownMs: 6000,
      powerMultiplier: 0,
      element: 'shadow',
      target: 'lowest_ally',
      healRatio: 3.0,
      statusEffect: { type: 'atk_up', durationMs: 4000, potency: 0.22 },
    },
  ],
};

export const HERO_PASSIVES: Readonly<Record<string, readonly PassiveDefinition[]>> = {
  hero_lilith_vampire: [
    {
      id: 'pas_lilith_harvest',
      name: 'Blood Pact',
      trigger: 'on_kill',
      description: 'Restores 15% max HP when defeating an enemy.',
      selfHealRatio: 0.15,
    },
  ],
  hero_seraphine_priestess: [
    {
      id: 'pas_seraphine_ward',
      name: 'Twilight Aura',
      trigger: 'on_battle_start',
      description: 'Grants ward shields to allies at wave start.',
      partyShieldRatio: 0.1,
    },
  ],
  hero_ravenna_assassin: [
    {
      id: 'pas_ravenna_serrate',
      name: 'Venom Edge',
      trigger: 'on_crit',
      description: 'Critical hits apply Bleed.',
      applyStatus: { type: 'bleed', durationMs: 3600, tickIntervalMs: 1200, potency: 16 },
    },
  ],
  hero_morgana_witch: [
    {
      id: 'pas_morgana_ignite',
      name: 'Pyromancy',
      trigger: 'on_crit',
      description: 'Critical hits apply Burn.',
      applyStatus: { type: 'burn', durationMs: 3600, tickIntervalMs: 1200, potency: 20 },
    },
  ],
  hero_valeria_knight: [
    {
      id: 'pas_valeria_bastion',
      name: 'Steel Bastion',
      trigger: 'on_battle_start',
      description: 'Grants all allies starting ward armor.',
      partyShieldRatio: 0.14,
    },
  ],
  hero_nyx_succubus: [
    {
      id: 'pas_nyx_seduction',
      name: 'Abyssal Seduction',
      trigger: 'on_crit',
      description: 'Critical hits curse the target reducing their damage.',
      applyStatus: { type: 'curse', durationMs: 4000, potency: 0.2 },
    },
  ],
  hero_evelyn_huntress: [
    {
      id: 'pas_evelyn_frost_stalker',
      name: 'Moonlight Grace',
      trigger: 'on_crit',
      description: 'Critical hits chill enemies slowing their attacks.',
      applyStatus: { type: 'chill', durationMs: 3500, potency: 0.18 },
    },
  ],
  hero_celestia_empress: [
    {
      id: 'pas_celestia_permafrost',
      name: 'Glacial Dominion',
      trigger: 'on_battle_start',
      description: 'At battle start, grants all allies protective ice shields.',
      partyShieldRatio: 0.12,
    },
  ],
  hero_akasha_berserker: [
    {
      id: 'pas_akasha_carnage',
      name: 'Bloodthirst',
      trigger: 'on_kill',
      description: 'Restores 18% max HP when defeating an enemy.',
      selfHealRatio: 0.18,
    },
  ],
  hero_isabella_nun: [
    {
      id: 'pas_isabella_penance',
      name: 'Dark Communion',
      trigger: 'on_battle_start',
      description: 'Blesses all allies at battle start with ward shields.',
      partyShieldRatio: 0.12,
    },
  ],
};

export const BOSS_SKILLS: readonly SkillDefinition[] = [
  {
    id: 'skill_warden_eclipse_nova',
    name: 'Eclipse Nova',
    cooldownMs: 6500,
    powerMultiplier: 1.25,
    element: 'void',
    target: 'all_enemies',
    statusEffect: { type: 'curse', durationMs: 4000, potency: 0.2 },
  },
];

export const BOSS_SKILLS_BY_ID: Readonly<Record<string, readonly SkillDefinition[]>> = {
  boss_eclipse_warden: BOSS_SKILLS,
  boss_sylvan_reaver: [
    {
      id: 'skill_sylvan_thorn_tempest',
      name: 'Thorn Tempest',
      cooldownMs: 6000,
      powerMultiplier: 1.2,
      element: 'arcane',
      target: 'all_enemies',
      statusEffect: { type: 'bleed', durationMs: 4200, tickIntervalMs: 1400, potency: 16 },
    },
  ],
  boss_cursed_monarch: [
    {
      id: 'skill_monarch_crimson_decree',
      name: 'Crimson Decree',
      cooldownMs: 6200,
      powerMultiplier: 1.32,
      element: 'crimson',
      target: 'all_enemies',
      statusEffect: { type: 'curse', durationMs: 4500, potency: 0.24 },
    },
  ],
  boss_abyssal_sovereign: [
    {
      id: 'skill_sovereign_void_cataclysm',
      name: 'Void Cataclysm',
      cooldownMs: 5800,
      powerMultiplier: 1.42,
      element: 'void',
      target: 'all_enemies',
      statusEffect: { type: 'burn', durationMs: 4000, tickIntervalMs: 1000, potency: 24 },
    },
  ],
};

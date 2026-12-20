import type { TranslationDictionary } from '../types';

export const enCatalog: Pick<
  TranslationDictionary,
  | 'heroes'
  | 'skills'
  | 'passives'
  | 'monsters'
  | 'bosses'
  | 'statuses'
  | 'combatStates'
  | 'combatLogTemplates'
> = {
  heroes: {
    heading: 'Heroes',
    subtitle: 'Ten adult female pixel-art gothic heroines driving live battlefield animations and automatic combat.',
    idLabel: 'ID',
    roleLabel: 'Role',
    elementLabel: 'Element',
    rarityLabel: 'Tier',
    roles: {
      vanguard: 'Vanguard',
      striker: 'Striker',
      arcanist: 'Arcanist',
      support: 'Support',
    },
    elements: {
      crimson: 'Crimson',
      astral: 'Astral',
      shadow: 'Shadow',
      arcane: 'Arcane',
      void: 'Void',
    },
    rarities: {
      common: 'Common',
      uncommon: 'Uncommon',
      rare: 'Rare',
      epic: 'Epic',
      legendary: 'Legendary',
      mythic: 'Mythic',
    },
    roster: {
      hero_lilith_vampire: {
        name: 'Lilith',
        title: 'Vampire Queen',
        summary: 'Vampire sovereign of the eternal night wielding crimson shadow blades.',
      },
      hero_seraphine_priestess: {
        name: 'Seraphine',
        title: 'Dark Priestess',
        summary: 'Cloaked gothic priestess channeling twilight prayers and arcane restoration.',
      },
      hero_ravenna_assassin: {
        name: 'Ravenna',
        title: 'Shadow Assassin',
        summary: 'Silent obsidian stalker striking from velvet shadows with poison daggers.',
      },
      hero_morgana_witch: {
        name: 'Morgana',
        title: 'Crimson Witch',
        summary: 'Sorceress of the blood moon summoning scorching flame hexes.',
      },
      hero_valeria_knight: {
        name: 'Valeria',
        title: 'Obsidian Knight',
        summary: 'Impenetrable vanguard clad in heavy black steel armor and astral light.',
      },
      hero_nyx_succubus: {
        name: 'Nyx',
        title: 'Abyss Succubus',
        summary: 'Seductive demon of the void casting charming and devastating curses.',
      },
      hero_evelyn_huntress: {
        name: 'Evelyn',
        title: 'Moon Huntress',
        summary: 'Fierce woodland archer tracking prey with silver moonlit arrows.',
      },
      hero_celestia_empress: {
        name: 'Celestia',
        title: 'Frost Empress',
        summary: 'Regal ruler of eternal winter freezing enemies with starlight frost.',
      },
      hero_akasha_berserker: {
        name: 'Akasha',
        title: 'Demon Berserker',
        summary: 'Frenzied horned warrior tearing through enemy ranks with bloodlust.',
      },
      hero_isabella_nun: {
        name: 'Isabella',
        title: 'Fallen Nun',
        summary: 'Pietistic yet tormented zealot sanctifying allies with sacred hymns.',
      },
    },
    foundationNote: 'Character IDs stay permanent across all languages. Spritesheets can be replaced under public/assets/characters/{id}/.',
  },
  skills: {
    skill_lyra_crimson_cleave: {
      name: 'Crimson Crescent',
      description: 'Heavy single-target slash that inflicts Bleed.',
    },
    skill_kael_nightward_aegis: {
      name: 'Nightward Aegis',
      description: 'Grants a ward shield and Defense Up to all allies.',
    },
    skill_soren_dusk_flurry: {
      name: 'Dusk Flurry',
      description: 'Strikes all enemies and applies Chill.',
    },
    skill_mira_twilight_hymn: {
      name: 'Twilight Hymn',
      description: 'Heals the lowest-HP ally and grants Attack Up.',
    },
    skill_vael_starfall: {
      name: 'Astral Starfall',
      description: 'Calls down starlight on all enemies and applies Burn.',
    },
    skill_warden_eclipse_nova: {
      name: 'Eclipse Nova',
      description: 'Boss blast hitting all heroes and applying Curse.',
    },
    skill_sylvan_thorn_tempest: {
      name: 'Thorn Tempest',
      description: 'Sweeping bramble storm hitting all heroes and inflicting Bleed.',
    },
    skill_monarch_crimson_decree: {
      name: 'Crimson Decree',
      description: 'Royal curse decree damaging all enemies and reducing armor.',
    },
    skill_sovereign_void_cataclysm: {
      name: 'Void Cataclysm',
      description: 'Abyssal eruption striking the squad with Burn and Curse.',
    },
  },
  passives: {
    pas_lyra_harvest: {
      name: 'Blood Harvest',
      description: 'Restores 14% max HP when defeating an enemy.',
    },
    pas_kael_bastion: {
      name: 'Obsidian Oath',
      description: 'Grants all allies a starting ward shield at the start of every wave.',
    },
    pas_soren_serrate: {
      name: 'Serrated Dusk',
      description: 'Critical strikes inflict Bleed.',
    },
  },
  monsters: {
    elitePrefix: 'Elite',
    names: {
      mon_wisp_stalker: 'Wisp Stalker',
      mon_gloom_hound: 'Gloom Hound',
      mon_bone_sentinel: 'Bone Sentinel',
      mon_thorn_treant: 'Thorn Treant',
      mon_plague_wraith: 'Plague Wraith',
      mon_abyssal_knight: 'Abyssal Knight',
    },
  },
  bosses: {
    names: {
      boss_eclipse_warden: 'Eclipse Warden',
      boss_sylvan_reaver: 'Sylvan Reaver',
      boss_cursed_monarch: 'Cursed Monarch',
      boss_abyssal_sovereign: 'Abyssal Sovereign',
    },
  },
  statuses: {
    burn: 'Burn',
    bleed: 'Bleed',
    chill: 'Chill',
    curse: 'Curse',
    atk_up: 'ATK Up',
    def_up: 'DEF Up',
  },
  combatStates: {
    Idle: 'Idle',
    Moving: 'Moving',
    Attacking: 'Attacking',
    Casting: 'Casting',
    TakingDamage: 'Hurt',
    Dead: 'KO',
    Victory: 'Victory',
  },
  combatLogTemplates: {
    wave_start: 'Stage {stage} · Wave {wave}',
    wave_start_elite: 'Stage {stage} · Wave {wave} (Elite)',
    wave_start_boss: 'Stage {stage} · Wave {wave} (BOSS)',
    wave_cleared: 'Wave {wave} cleared!',
    stage_cleared: 'Stage {stage} cleared!',
    defeat_reset: 'Vanguard fallen — regrouping at wave start',
    passive_shield: '{unit} triggered {passive} (+{amount} shield)',
    hit: '{source} hit {target} for {damage}',
    hit_crit: '{source} crit {target} for {damage}',
    defeated: '{target} defeated',
    defeated_by: '{target} defeated by {killer}',
  },
};

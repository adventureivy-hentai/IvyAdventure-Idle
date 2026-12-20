import type { TranslationDictionary } from '../types';

export const esCatalog: Pick<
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
    heading: 'Héroes',
    subtitle: 'Diez heroínas góticas en pixel art adulto que impulsan las animaciones de batalla y el combate automático.',
    idLabel: 'ID',
    roleLabel: 'Rol',
    elementLabel: 'Elemento',
    rarityLabel: 'Tier',
    roles: {
      vanguard: 'Vanguardia',
      striker: 'Atacante',
      arcanist: 'Arcanista',
      support: 'Soporte',
    },
    elements: {
      crimson: 'Carmesí',
      astral: 'Astral',
      shadow: 'Sombra',
      arcane: 'Arcano',
      void: 'Vacío',
    },
    rarities: {
      common: 'Común',
      uncommon: 'Poco común',
      rare: 'Raro',
      epic: 'Épico',
      legendary: 'Legendario',
      mythic: 'Mítico',
    },
    roster: {
      hero_lilith_vampire: {
        name: 'Lilith',
        title: 'Reina Vampiro',
        summary: 'Soberana vampírica de la noche eterna que empuña cuchillas de sombra carmesí.',
      },
      hero_seraphine_priestess: {
        name: 'Seraphine',
        title: 'Sacerdotisa Oscura',
        summary: 'Sacerdotisa gótica encapuchada que canaliza oraciones crepusculares y restauración arcana.',
      },
      hero_ravenna_assassin: {
        name: 'Ravenna',
        title: 'Asesina de las Sombras',
        summary: 'Acechadora silenciosa de obsidiana que ataca desde las sombras con dagas envenenadas.',
      },
      hero_morgana_witch: {
        name: 'Morgana',
        title: 'Bruja Carmesí',
        summary: 'Hechicera de la luna de sangre que convoca maleficios de fuego abrasador.',
      },
      hero_valeria_knight: {
        name: 'Valeria',
        title: 'Caballero de Obsidiana',
        summary: 'Vanguardia impenetrable vestida con pesada armadura de acero negro y luz astral.',
      },
      hero_nyx_succubus: {
        name: 'Nyx',
        title: 'Súcubo del Abismo',
        summary: 'Demonio seductor del vacío que lanza maldiciones encantadoras y devastadoras.',
      },
      hero_evelyn_huntress: {
        name: 'Evelyn',
        title: 'Cazadora de la Luna',
        summary: 'Feroz arquera del bosque que rastrea presas con flechas lunares plateadas.',
      },
      hero_celestia_empress: {
        name: 'Celestia',
        title: 'Emperatriz de Escarcha',
        summary: 'Soberana del invierno eterno que congela a los enemigos con escarcha estelar.',
      },
      hero_akasha_berserker: {
        name: 'Akasha',
        title: 'Berserker Demoníaca',
        summary: 'Guerrera enfurecida que destroza las filas enemigas con sed de sangre.',
      },
      hero_isabella_nun: {
        name: 'Isabella',
        title: 'Monja Caída',
        summary: 'Zelote piadosa pero atormentada que santifica a los aliados con himnos sagrados.',
      },
    },
    foundationNote: 'IDs permanentes en todos los idiomas. Los spritesheets se reemplazan en public/assets/characters/{id}/.',
  },
  skills: {
    skill_lyra_crimson_cleave: {
      name: 'Creciente Carmesí',
      description: 'Tajo potente a un solo objetivo que aplica Sangrado.',
    },
    skill_kael_nightward_aegis: {
      name: 'Égide Nocturna',
      description: 'Concede un escudo de protección y Defensa Aumentada a todos los aliados.',
    },
    skill_soren_dusk_flurry: {
      name: 'Ráfaga del Ocaso',
      description: 'Ataca a todos los enemigos aplicando Escalofriante.',
    },
    skill_mira_twilight_hymn: {
      name: 'Himno del Crepúsculo',
      description: 'Cura al aliado con menor PS y otorga Ataque Aumentado.',
    },
    skill_vael_starfall: {
      name: 'Lluvia Estelar Astral',
      description: 'Invoca luz estelar sobre todos los enemigos aplicando Quemadura.',
    },
    skill_warden_eclipse_nova: {
      name: 'Nova del Eclipse',
      description: 'Explosión del jefe que golpea a todos los héroes aplicando Maldición.',
    },
    skill_sylvan_thorn_tempest: {
      name: 'Tempestad de Espinas',
      description: 'Tormenta de zarzas que golpea a todos los héroes infligiendo Sangrado.',
    },
    skill_monarch_crimson_decree: {
      name: 'Decreto Carmesí',
      description: 'Decreto maldito real que daña a los enemigos y reduce armadura.',
    },
    skill_sovereign_void_cataclysm: {
      name: 'Cataclismo del Vacío',
      description: 'Erupción abisal que golpea al escuadrón con Quemadura y Maldición.',
    },
  },
  passives: {
    pas_lyra_harvest: {
      name: 'Cosecha de Sangre',
      description: 'Restaura el 14% de PS máximos al derrotar a un enemigo.',
    },
    pas_kael_bastion: {
      name: 'Juramento de Obsidiana',
      description: 'Concede un escudo protector a los aliados al inicio de cada oleada.',
    },
    pas_soren_serrate: {
      name: 'Ocaso Aserrado',
      description: 'Los golpes críticos infligen Sangrado.',
    },
  },
  monsters: {
    elitePrefix: 'Élite',
    names: {
      mon_wisp_stalker: 'Acechador Fatuo',
      mon_gloom_hound: 'Sabueso de las Sombras',
      mon_bone_sentinel: 'Centinela de Hueso',
      mon_thorn_treant: 'Ent Espinoso',
      mon_plague_wraith: 'Espectro de Plaga',
      mon_abyssal_knight: 'Caballero Abisal',
    },
  },
  bosses: {
    names: {
      boss_eclipse_warden: 'Guardián del Eclipse',
      boss_sylvan_reaver: 'Saqueador Silvestre',
      boss_cursed_monarch: 'Monarca Maldito',
      boss_abyssal_sovereign: 'Soberano Abisales',
    },
  },
  statuses: {
    burn: 'Quemadura',
    bleed: 'Sangrado',
    chill: 'Escalofrío',
    curse: 'Maldición',
    atk_up: 'ATK Arriba',
    def_up: 'DEF Arriba',
  },
  combatStates: {
    Idle: 'Inactivo',
    Moving: 'Moviéndose',
    Attacking: 'Atacando',
    Casting: 'Lanzando',
    TakingDamage: 'Herido',
    Dead: 'KO',
    Victory: 'Victoria',
  },
  combatLogTemplates: {
    wave_start: 'Etapa {stage} · Oleada {wave}',
    wave_start_elite: 'Etapa {stage} · Oleada {wave} (Élite)',
    wave_start_boss: 'Etapa {stage} · Oleada {wave} (JEFE)',
    wave_cleared: '¡Oleada {wave} superada!',
    stage_cleared: '¡Etapa {stage} superada!',
    defeat_reset: 'Vanguardia caída — reagrupando al inicio de oleada',
    passive_shield: '{unit} activó {passive} (+{amount} escudo)',
    hit: '{source} golpeó a {target} por {damage}',
    hit_crit: '{source} criticó a {target} por {damage}',
    defeated: '{target} derrotado',
    defeated_by: '{target} derrotado por {killer}',
  },
};

import type { TranslationDictionary } from '../types';

export const ptBRCatalog: Pick<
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
    heading: 'Heróis',
    subtitle: 'Dez heroínas góticas em pixel art adulto conduzem as animações de batalha e o combate automático.',
    idLabel: 'ID',
    roleLabel: 'Função',
    elementLabel: 'Elemento',
    rarityLabel: 'Tier',
    roles: {
      vanguard: 'Vanguarda',
      striker: 'Atacante',
      arcanist: 'Arcanista',
      support: 'Suporte',
    },
    elements: {
      crimson: 'Carmesim',
      astral: 'Astral',
      shadow: 'Sombra',
      arcane: 'Arcano',
      void: 'Vazio',
    },
    rarities: {
      common: 'Comum',
      uncommon: 'Incomum',
      rare: 'Raro',
      epic: 'Épico',
      legendary: 'Lendário',
      mythic: 'Mítico',
    },
    roster: {
      hero_lilith_vampire: {
        name: 'Lilith',
        title: 'Rainha Vampira',
        summary: 'Soberana vampírica da noite eterna empunhando lâminas de sombra carmesim.',
      },
      hero_seraphine_priestess: {
        name: 'Seraphine',
        title: 'Sacerdotisa Sombria',
        summary: 'Sacerdotisa gótica encapuzada canalizando preces crepusculares e restauração arcana.',
      },
      hero_ravenna_assassin: {
        name: 'Ravenna',
        title: 'Assassina das Sombras',
        summary: 'Espiã de obsidiana que ataca das sombras com adagas venenosas.',
      },
      hero_morgana_witch: {
        name: 'Morgana',
        title: 'Bruxa Carmesim',
        summary: 'Feiticeira da lua de sangue conjurando chamas abrasadoras.',
      },
      hero_valeria_knight: {
        name: 'Valeria',
        title: 'Cavaleira de Obsidiana',
        summary: 'Vanguarda impenetrável em pesada armadura de aço negro e luz astral.',
      },
      hero_nyx_succubus: {
        name: 'Nyx',
        title: 'Súcubo do Abismo',
        summary: 'Demônia sedutora do vazio lançando maldições encantadoras e devastadoras.',
      },
      hero_evelyn_huntress: {
        name: 'Evelyn',
        title: 'Caçadora da Lua',
        summary: 'Arqueira feroz rastreando presas com flechas prateadas lunares.',
      },
      hero_celestia_empress: {
        name: 'Celestia',
        title: 'Imperatriz do Gelo',
        summary: 'Soberana do inverno eterno congelando inimigos com geada estelar.',
      },
      hero_akasha_berserker: {
        name: 'Akasha',
        title: 'Berserker Demoníaca',
        summary: 'Guerreira enfurecida rasgando fileiras inimigas com sede de sangue.',
      },
      hero_isabella_nun: {
        name: 'Isabella',
        title: 'Freira Caída',
        summary: 'Zelota piedosa e atormentada santificando aliados com hinos sagrados.',
      },
    },
    foundationNote: 'IDs permanentes em todos os idiomas. Spritesheets substituíveis em public/assets/characters/{id}/.',
  },
  skills: {
    skill_lyra_crimson_cleave: {
      name: 'Crescente Carmesim',
      description: 'Golpe pesado em alvo único que aplica Sangramento.',
    },
    skill_kael_nightward_aegis: {
      name: 'Égide Noturna',
      description: 'Concede escudo de proteção e Defesa Aumentada aos aliados.',
    },
    skill_soren_dusk_flurry: {
      name: 'Rajada do Crepúsculo',
      description: 'Ataca todos os inimigos aplicando Lentidão.',
    },
    skill_mira_twilight_hymn: {
      name: 'Hino do Crepúsculo',
      description: 'Cura o aliado com menos HP e concede Ataque Aumentado.',
    },
    skill_vael_starfall: {
      name: 'Queda Estelar Astral',
      description: 'Invoca luz estelar em todos os inimigos aplicando Queimadura.',
    },
    skill_warden_eclipse_nova: {
      name: 'Nova do Eclipse',
      description: 'Explosão do chefe atingindo todos os heróis com Maldição.',
    },
    skill_sylvan_thorn_tempest: {
      name: 'Tempestade de Espinhos',
      description: 'Rajada de espinhos atingindo todos os heróis com Sangramento.',
    },
    skill_monarch_crimson_decree: {
      name: 'Decreto Carmesim',
      description: 'Maldição real que danifica inimigos e reduz armadura.',
    },
    skill_sovereign_void_cataclysm: {
      name: 'Cataclismo do Vazio',
      description: 'Erupção abissal atingindo o esquadrão com Queimadura e Maldição.',
    },
  },
  passives: {
    pas_lyra_harvest: {
      name: 'Colheita de Sangue',
      description: 'Restaura 14% do HP máximo ao derrotar um inimigo.',
    },
    pas_kael_bastion: {
      name: 'Juramento de Obsidiana',
      description: 'Concede escudo protetor aos aliados no início de cada onda.',
    },
    pas_soren_serrate: {
      name: 'Crepúsculo Serrilhado',
      description: 'Golpes críticos aplicam Sangramento.',
    },
  },
  monsters: {
    elitePrefix: 'Elite',
    names: {
      mon_wisp_stalker: 'Espectro Fervoroso',
      mon_gloom_hound: 'Cão da Penumbra',
      mon_bone_sentinel: 'Sentinela de Osso',
      mon_thorn_treant: 'Ent Espinhoso',
      mon_plague_wraith: 'Aparição da Peste',
      mon_abyssal_knight: 'Cavaleiro Abissal',
    },
  },
  bosses: {
    names: {
      boss_eclipse_warden: 'Guardião do Eclipse',
      boss_sylvan_reaver: 'Saqueador Silvestre',
      boss_cursed_monarch: 'Monarca Amaldiçoado',
      boss_abyssal_sovereign: 'Soberano Abissal',
    },
  },
  statuses: {
    burn: 'Queimadura',
    bleed: 'Sangramento',
    chill: 'Gelo',
    curse: 'Maldição',
    atk_up: 'ATK Cima',
    def_up: 'DEF Cima',
  },
  combatStates: {
    Idle: 'Parado',
    Moving: 'Movendo',
    Attacking: 'Atacando',
    Casting: 'Conjurando',
    TakingDamage: 'Ferido',
    Dead: 'KO',
    Victory: 'Vitória',
  },
  combatLogTemplates: {
    wave_start: 'Estágio {stage} · Onda {wave}',
    wave_start_elite: 'Estágio {stage} · Onda {wave} (Elite)',
    wave_start_boss: 'Estágio {stage} · Onda {wave} (CHEFE)',
    wave_cleared: 'Onda {wave} limpa!',
    stage_cleared: 'Estágio {stage} limpo!',
    defeat_reset: 'Vanguarda caída — reagrupando no início da onda',
    passive_shield: '{unit} ativou {passive} (+{amount} escudo)',
    hit: '{source} atingiu {target} por {damage}',
    hit_crit: '{source} criticou {target} por {damage}',
    defeated: '{target} derrotado',
    defeated_by: '{target} derrotado por {killer}',
  },
};

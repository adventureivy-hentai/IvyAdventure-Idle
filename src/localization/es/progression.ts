import type { TranslationDictionary } from '../types';

export const esProgression: Pick<
  TranslationDictionary,
  'storyUi' | 'questsUi' | 'achievementsUi' | 'petsUi'
> = {
  storyUi: {
    heading: 'Crónica del Abismo',
    subtitle:
      'La Comandante IvyAdventure guía a la vanguardia carmesí desde las ramas corruptas del Bosque Olvidado hasta el trono quebrado del Soberano Abisal.',
    commanderLabel: 'Comandante IvyAdventure',
    chapterLabel: 'Capítulo {num}',
    completedBadge: 'CRÓNICA SELLADA',
    readyBadge: 'RECOMPENSA LISTA',
    lockedBadge: 'SELLADO',
    inProgressBadge: 'CAMPAÑA ACTIVA',
    goToRegionCta: 'Marchar a Región',
    claimChapterCta: 'Sellar Capítulo',
    rewardLabel: 'Recompensa del Capítulo',
    speakerPrefix: 'Informe de',
    regionNames: {
      region_forgotten_forest: 'Bosque Olvidado',
      region_cursed_kingdom: 'Reino Maldito',
      region_abyssal_fortress: 'Fortaleza Abisal',
      tower: 'Torre Infinita',
    },
    chapters: {
      ch1: {
        title: 'Brasas Bajo las Ramas',
        chronicle:
          'El crepúsculo corrupto se infiltró en el Bosque Olvidado. La Comandante IvyAdventure reunió a Lyra y a los cinco héroes para abrir paso entre zarzas malditas.',
      },
      ch2: {
        title: 'Corazón del Segador Silvano',
        chronicle:
          'Zarcillos antiguos rodean un tótem abisal. Derrota al Segador Silvano para despejar la senda hacia el Reino Maldito.',
      },
      ch3: {
        title: 'Puertas de la Corona Cenicienta',
        chronicle:
          'Más allá del bosque se alzan las agujas góticas en ruinas del Reino Maldito. Rompe sus murallas infectadas y recupera un bastión para los vivos.',
      },
      ch4: {
        title: 'Caída del Monarca Maldito',
        chronicle:
          'Antaño un rey noble, hoy atado por juramentos escarlatas al Abismo. Derroca al Monarca Maldito para reclamar el blasón real del paso volcánico.',
      },
      ch5: {
        title: 'Bastión de Llama Obsidiana',
        chronicle:
          'Vientos de azufre aúllan sobre la Fortaleza Abisal. Guía a tus héroes forjados por los puentes de magma hacia la ciudadela interior del vacío.',
      },
      ch6: {
        title: 'Trono del Soberano Abisal',
        chronicle:
          'Enfrenta al Soberano Abisal en el corazón del Eclipse Oscuro. Destruye su dominio y reclama el Núcleo del Soberano para el reino.',
      },
      ch7: {
        title: 'Vigilia de la Torre Infinita',
        chronicle:
          'Aunque la fortaleza tiembla, ecos del vacío se reúnen en la Torre Infinita. Asciende más allá del Piso 5 para mantener guardia eterna en los cielos.',
      },
    },
  },
  questsUi: {
    heading: 'Historia y Tablón de Misiones',
    subtitle:
      'Ocho categorías sagradas sincronizadas con la hora UTC del servidor para reinicios Diarios y Semanales.',
    serverClockVerified: 'Reloj UTC del Servidor Verificado',
    guestClockLocal: 'Reloj UTC Local (Invitado — inicia sesión para validación del servidor)',
    syncClockCta: 'Sincronizar Servidor',
    dailyResetLabel: 'Clave Diaria: {key}',
    weeklyResetLabel: 'Clave Semanal: {key}',
    utcCountdownTemplate: 'Próximo Reinicio UTC: {hms}',
    progressLabel: 'Progreso',
    prerequisiteLockedTemplate: 'Requiere Capítulo / Misión: {name}',
    claimCta: 'Reclamar',
    claimedBadge: 'RECLAMADA',
    rewardsLabel: 'Recompensas',
    guildTributeTitle: 'Registro de Suministros del Gremio',
    guildTributeBody:
      'Envía 50 de Oro en suministros bélicos para reforzar estandartes aliados y avanzar contratos de Gremio.',
    guildTributeCta: 'Enviar Tributo (50 Oro)',
    guildTributeSuccess: 'Tributo de gremio enviado (+1 Tributo de Gremio).',
    insufficientGoldError: 'No hay suficiente Oro para completar esta acción.',
    claimSuccessNotice: 'Misión reclamada: {title}',
    categories: {
      main_story: 'Historia',
      daily: 'Diarias',
      weekly: 'Semanales',
      exploration: 'Exploración',
      hero_dev: 'Héroes',
      forge: 'Forja',
      dungeon: 'Mazmorra',
      guild: 'Gremio',
    },
    items: {
      storyForestEntry: {
        title: 'Cruzar el Bosque Olvidado',
        description: 'Completa la Etapa 1 del Bosque Olvidado en el Mapa Mundial.',
      },
      storySylvanReaver: {
        title: 'Abatir al Segador Silvano',
        description: 'Derrota al Segador Silvano o completa la Etapa 3 del Bosque Olvidado.',
      },
      storyCursedGates: {
        title: 'Cruzar las Puertas Malditas',
        description: 'Entra y completa la Etapa 1 del Reino Maldito.',
      },
      storyCursedMonarch: {
        title: 'Destronar al Monarca Maldito',
        description: 'Derrota al Monarca Maldito o completa la Etapa 3 del Reino Maldito.',
      },
      storyAbyssalGates: {
        title: 'Asaltar el Puente Obsidiana',
        description: 'Entra y completa la Etapa 1 de la Fortaleza Abisal.',
      },
      storyAbyssalSovereign: {
        title: 'Destruir al Soberano Abisal',
        description: 'Derrota al Soberano Abisal o completa la Etapa 3 de la Fortaleza Abisal.',
      },
      storyEternalVigil: {
        title: 'Atalaya del Eclipse',
        description: 'Alcanza y supera el Piso 5 de la Torre Infinita.',
      },
      dailySlayFoes: {
        title: 'Diaria: Mermar la Horda',
        description: 'Derrota 15 enemigos en combates hoy (UTC).',
      },
      dailyClearWaves: {
        title: 'Diaria: Rompeoleadas',
        description: 'Supera 4 oleadas de combate hoy (UTC).',
      },
      dailyForgeStrike: {
        title: 'Diaria: Bendición del Yunque',
        description: 'Realiza 1 operación en la Forja del Herrero hoy (UTC).',
      },
      dailyDungeonRaid: {
        title: 'Diaria: Incursión en Bóveda',
        description: 'Gana 1 desafío de Mazmorra hoy (UTC).',
      },
      weeklyVanguardMarch: {
        title: 'Semanal: Marcha Carmesí',
        description: 'Derrota 100 enemigos esta semana ISO (UTC).',
      },
      weeklyDungeonDelver: {
        title: 'Semanal: Guardián de Criptas',
        description: 'Logra 5 victorias en Mazmorras esta semana ISO (UTC).',
      },
      weeklyMasterSmith: {
        title: 'Semanal: Juramento del Martillo',
        description: 'Completa 6 operaciones de Forja esta semana ISO (UTC).',
      },
      weeklySpireAscent: {
        title: 'Semanal: Ascenso de la Torre',
        description: 'Supera 3 pisos de la Torre Infinita esta semana ISO (UTC).',
      },
      expScoutPaths: {
        title: 'Trazar Sendas Exteriores',
        description: 'Completa 3 etapas regionales en el Mapa Mundial.',
      },
      expTwinRealms: {
        title: 'Cartógrafo entre Reinos',
        description: 'Desbloquea 2 regiones en el Mapa Mundial.',
      },
      heroArmVanguard: {
        title: 'Acero para la Vanguardia',
        description: 'Equipa al menos 5 piezas de equipo entre tus héroes.',
      },
      heroCommanderRank: {
        title: 'Estandarte de Mando',
        description: 'Alcanza el Nivel de Comandante 3.',
      },
      heroBondCompanions: {
        title: 'Guardianes del Santuario',
        description: 'Desbloquea 2 mascotas en el Santuario de Mascotas.',
      },
      forgeApprentice: {
        title: 'Chispas en Obsidiana',
        description: 'Completa 3 operaciones en la Forja.',
      },
      forgeAdept: {
        title: 'Herrero Veterano',
        description: 'Eleva tu Maestría de Herrería al Nivel 2.',
      },
      dngFirstRaid: {
        title: 'Hacia las Bóvedas',
        description: 'Obtén tu primera victoria en Mazmorra.',
      },
      dngVeteranDelver: {
        title: 'Maestro de Seis Bóvedas',
        description: 'Obtén 5 victorias totales en Mazmorras.',
      },
      guildCharterOath: {
        title: 'Firmar el Acta del Gremio',
        description: 'Envía 1 Tributo de Suministros del Gremio.',
      },
      guildWarSupplies: {
        title: 'Carga del Intendente',
        description: 'Envía 5 Tributos de Suministros del Gremio.',
      },
    },
  },
  achievementsUi: {
    heading: 'Logros y Vestidor',
    subtitle:
      'Hitos permanentes en 8 disciplinas que otorgan Títulos, Avatares, Marcos, Aspectos, Emblemas, Efectos y Trofeos.',
    tabAchievements: 'Logros',
    tabWardrobe: 'Vestidor y Trofeos',
    summaryCompletedTemplate: '{count}/{total} Reclamados',
    tierTemplate: 'Grado {tier}',
    claimCta: 'Reclamar',
    claimedBadge: 'RECLAMADO',
    lockedBadge: 'EN PROGRESO',
    socialSaluteTitle: 'Saludo de Antorcha Aliada',
    socialSaluteBody:
      'Alza un saludo luminoso en los campamentos aliados para reforzar la hermandad y avanzar hitos Sociales.',
    socialSaluteCta: 'Enviar Saludo Aliado',
    saluteSentNotice: 'Saludo aliado enviado por el campamento de vanguardia.',
    wardrobeSubtitle:
      'Equipa Títulos, Avatares, Marcos de Perfil, Aspectos de Escuadrón, Emblemas y Efectos Decorativos desbloqueados. Los Trofeos lucen en tu Salón.',
    equippedBadge: 'EQUIPADO',
    unlockedBadge: 'DESBLOQUEADO',
    cosmeticLockedBadge: 'BLOQUEADO',
    equipCta: 'Equipar',
    unequipCta: 'Quitar',
    activeLoadoutTitle: 'Equipamiento Cosmético Activo',
    emptySlotLabel: 'Sin Equipar',
    trophyDisplayNote: 'Trofeo de Exhibición',
    claimSuccessNotice: 'Logro reclamado: {title}',
    categories: {
      combat: 'Combate',
      hero_collection: 'Héroes',
      equipment_collection: 'Equipo',
      forge: 'Forja',
      boss: 'Jefes',
      exploration: 'Exploración',
      guild: 'Gremio',
      social: 'Social',
    },
    rewardCategories: {
      title: 'Títulos',
      avatar: 'Avatares',
      frame: 'Marcos',
      skin: 'Aspectos',
      emblem: 'Emblemas',
      effect: 'Efectos',
      trophy: 'Trofeos',
    },
    items: {
      combatFirstBlood: {
        title: 'Primera Sangre del Eclipse',
        description: 'Derrota 25 enemigos en combate.',
      },
      combatWaveBreaker: {
        title: 'Rompeoleadas Implacable',
        description: 'Supera 25 oleadas enemigas.',
      },
      combatReaperHundred: {
        title: 'Guadaña de IvyAdventure',
        description: 'Derrota 250 enemigos a lo largo de las campañas.',
      },
      heroVanguardAssembled: {
        title: 'Los Cinco Juramentos',
        description: 'Dirige una vanguardia completa de 5 héroes.',
      },
      heroMenagerieKeeper: {
        title: 'Cuidador del Santuario',
        description: 'Reúne 3 mascotas compañeras.',
      },
      eqpReadyForWar: {
        title: 'Vanguardia Blindada',
        description: 'Mantén 8 piezas de equipo equipadas entre tus héroes.',
      },
      eqpSetHarmonist: {
        title: 'Armonista de Conjuntos',
        description: 'Activa al menos 1 bono de conjunto de equipo.',
      },
      eqpVaultArchivist: {
        title: 'Archivista de Armería Rara',
        description: 'Posee 6 piezas de rareza Rara o superior.',
      },
      forgeSparkStarter: {
        title: 'Primer Golpe en el Yunque',
        description: 'Completa 5 operaciones en la Forja del Herrero.',
      },
      forgeMasterAnvil: {
        title: 'Herrero Rúnico del Abismo',
        description: 'Completa 15 operaciones en la Forja del Herrero.',
      },
      forgeGrandCodex: {
        title: 'Gran Códice de Recetas',
        description: 'Descubre 8 recetas de Forja.',
      },
      bossSylvan: {
        title: 'Segador Vencido',
        description: 'Derrota al Segador Silvano del Bosque Olvidado.',
      },
      bossMonarch: {
        title: 'Rompecoronas',
        description: 'Derrota al Monarca Maldito del Reino Maldito.',
      },
      bossSovereign: {
        title: 'Fin del Eclipse Abisal',
        description: 'Derrota al Soberano Abisal de la Fortaleza Abisal.',
      },
      expCursedFrontiers: {
        title: 'Más Allá del Velo',
        description: 'Desbloquea 2 regiones en el Mapa Mundial.',
      },
      expSpireClimber: {
        title: 'Ascendente de la Torre',
        description: 'Supera el Piso 5 en la Torre Infinita.',
      },
      guildInitiate: {
        title: 'Iniciado del Estandarte',
        description: 'Entrega tu primer Tributo de Gremio.',
      },
      guildQuartermaster: {
        title: 'Intendente de Vanguardia',
        description: 'Entrega 10 Tributos de Gremio.',
      },
      socialBannerCustom: {
        title: 'Identidad Heráldica',
        description: 'Personaliza tu avatar, título, marco o emblema.',
      },
      socialFellowshipSalute: {
        title: 'Faro de Hermandad',
        description: 'Envía 3 Saludos Aliados desde la pestaña Social.',
      },
    },
    rewards: {
      titleVanguard: {
        name: 'Vanguardia Carmesí',
        description: 'Título otorgado a comandantes que abren senda por el Bosque Olvidado.',
      },
      titleForestWarden: {
        name: 'Guardián Silvano',
        description: 'Título para exploradores que desbloquearon múltiples fronteras del reino.',
      },
      titleRegicide: {
        name: 'Regicida Cenizo',
        description: 'Título ganado al romper la corona del Monarca Maldito.',
      },
      titleAbyssBreaker: {
        name: 'Rompeabismos',
        description: 'Título legendario otorgado a los vencedores del Soberano Abisal.',
      },
      titleGrandSmith: {
        name: 'Gran Herrero de Obsidiana',
        description: 'Título para eruditos de ocho o más recetas de herrería.',
      },
      titleBeastmaster: {
        name: 'Señor del Santuario',
        description: 'Título para comandantes vinculados a una leal colección de mascotas.',
      },
      avatarEmberMoth: {
        name: 'Retrato Polilla de Brasa',
        description: 'Emblema animado desbloqueable de la Polilla de Brasa para tu perfil.',
      },
      avatarBriarFox: {
        name: 'Retrato Zorro de Zarza',
        description: 'Retrato espectral esmeralda desbloqueable para tu Comandante.',
      },
      avatarSovereign: {
        name: 'Blasón del Soberano Abisal',
        description: 'Retrato mítico forjado a imagen del Soberano del Vacío.',
      },
      frameIron: {
        name: 'Marco de Hierro Nocturno',
        description: 'Borde estándar de hierro ennegrecido usado por todos los reclutas.',
      },
      frameRoseGold: {
        name: 'Marco Filigrana Oro-Rosa',
        description: 'Delicado borde gótico reluciente con runas oro-rosa.',
      },
      frameAstralCyan: {
        name: 'Marco Prisma Astral',
        description: 'Borde estelar azul eléctrico obtenido en la Torre Infinita.',
      },
      frameAbyssalFlame: {
        name: 'Marco Ceniza Abisal',
        description: 'Borde dorado volcánico templado en mazmorras abisales.',
      },
      skinCrimsonOath: {
        name: 'Atuendo Juramento Carmesí',
        description: 'Manto ceremonial que tiñe los estandartes de tu escuadrón en rosa sangre.',
      },
      skinSylvanMoon: {
        name: 'Manto Luna Silvana',
        description: 'Vestidura esmeralda tejida con seda encantada del bosque.',
      },
      skinVoidForged: {
        name: 'Placa Forjada en el Vacío',
        description: 'Indumentaria amatista ganada en el umbral de la Fortaleza Abisal.',
      },
      emblemRoseCrest: {
        name: 'Emblema de la Rosa Espinosa',
        description: 'Sello de Comandante que simboliza el juramento intacto de IvyAdventure.',
      },
      emblemAnvilSigil: {
        name: 'Sigilo del Yunque Dorado',
        description: 'Sello de maestro artesano lucido en tu placa de Comandante.',
      },
      emblemEclipseCrown: {
        name: 'Emblema Corona del Eclipse',
        description: 'Insignia astral creciente otorgada a exploradores veteranos.',
      },
      effectEmberSparks: {
        name: 'Aura de Brasas de Forja',
        description: 'Aura decorativa de ascuas rodeando tu placa de Comandante.',
      },
      effectLunarHalo: {
        name: 'Halo Lunar Destellante',
        description: 'Resplandor astral decorativo rodeando el perfil del Comandante.',
      },
      effectVoidRunes: {
        name: 'Órbita de Runas del Vacío',
        description: 'Anillo rúnico violeta mítico orbitando tu insignia de Comandante.',
      },
      trophySylvanHorn: {
        name: 'Cuerno del Segador Silvano',
        description: 'Trofeo tallado arrebatado a la bestia del Bosque Olvidado.',
      },
      trophyCursedScepter: {
        name: 'Cetro Quebrado del Monarca',
        description: 'Reliquia real tomada de la catedral en ruinas del Reino Maldito.',
      },
      trophySovereignCore: {
        name: 'Núcleo del Eclipse Oscuro',
        description: 'Trofeo mítico que late con el corazón extinguido del Soberano.',
      },
      trophyMasterHammer: {
        name: 'Martillo Rúnico del Yunque',
        description: 'Trofeo legendario de herrero que honra una maestría incansable.',
      },
    },
  },
  petsUi: {
    heading: 'Santuario de Mascotas',
    subtitle:
      'Colecciona, sube de nivel y despliega compañeros en pixel art animados. Las mascotas activas aplican bonos pasivos reales a los 5 héroes en combate.',
    activeCompanionTitle: 'Compañero Activo en Batalla',
    noActiveCompanion: 'Ninguna mascota desplegada — invoca y despliega una mascota abajo.',
    squadBonusSummaryTitle: 'Bono Pasivo Activo del Escuadrón',
    battlefieldSpriteBadge: 'Compañero de Campo',
    sanctumRelicBadge: 'Espíritu del Santuario',
    levelTemplate: 'Nv. {level}/{max}',
    maxLevelBadge: 'NIVEL MÁX.',
    passiveBonusesTitle: 'Bonos Pasivos del Escuadrón',
    nextLevelBonusLabel: 'Sig. Nv.',
    activeSkillTitle: 'Habilidad de Apoyo',
    cooldownTemplate: 'Rec. {sec}s',
    powerBonusTemplate: '+{pct}% Efecto',
    unlockCostLabel: 'Costo Invocación',
    upgradeCostLabel: 'Costo Subida',
    storyReqTemplate: 'Requiere Cap. {chapter} de Historia',
    unlockCta: 'Invocar Mascota',
    upgradeCta: 'Entrenar Nv.+1',
    deployCta: 'Desplegar en Batalla',
    recallCta: 'Retirar',
    deployedBadge: 'DESPLEGADA',
    ownedBadge: 'ADQUIRIDA',
    lockedBadge: 'SELLADA',
    unlockedNotice: '¡Mascota invocada a tu Santuario!',
    upgradedNotice: '¡Mascota entrenada y bonos pasivos de combate mejorados!',
    errors: {
      NOT_FOUND: 'Definición de mascota no encontrada.',
      ALREADY_OWNED: 'Ya posees esta mascota.',
      STORY_LOCKED: 'Completa primero el capítulo de Historia requerido.',
      INSUFFICIENT_GOLD: 'No hay suficiente Oro para invocar o entrenar.',
      INSUFFICIENT_MATERIALS: 'Faltan materiales necesarios para invocar o entrenar.',
      NOT_OWNED: 'Invoca primero esta mascota.',
      MAX_LEVEL: 'Esta mascota ya alcanzó el nivel máximo.',
    },
    pets: {
      emberMoth: {
        name: 'Polilla de Brasa',
        title: 'Familiar Alas-de-Ceniza',
        description:
          'Polilla carmesí brillante nacida junto al hogar del herrero. Esparce polvo ardiente que afila los golpes aliados.',
      },
      lanternWisp: {
        name: 'Fuego de Linterna',
        title: 'Guía Astral de Almas',
        description:
          'Llama violeta flotante que recorre ruinas góticas, aliviando a los heridos y potenciando la magia.',
      },
      briarFox: {
        name: 'Zorro de Zarza',
        title: 'Acechador de Copas',
        description:
          'Ágil espíritu esmeralda del Bosque Olvidado cuyos saltos aceleran los reflejos de la vanguardia.',
      },
      gargoyleCub: {
        name: 'Cría Gárgola',
        title: 'Centinela de Catedral',
        description:
          'Tallada en piedra de muralla maldita, refuerza la armadura frontal y la resistencia elemental.',
      },
      voidSerpent: {
        name: 'Sierpe del Vacío',
        title: 'Sierpe Obsidiana',
        description:
          'Pequeño draco abisal envuelto en veneno ultravioleta que potencia el daño crítico y elemental.',
      },
      eclipseGrimoire: {
        name: 'Grimorio del Eclipse',
        title: 'Tomo Soberano del Santuario',
        description:
          'Tomo mítico levitante sellado con runas del Soberano. Canaliza enormes bonos pasivos desde el Santuario sin ocupar línea de combate.',
      },
    },
    skills: {
      emberDust: {
        name: 'Polen de Brasa',
        description: 'Imbuye las hojas con chispas para aumentar ATQ y Crítico del escuadrón.',
      },
      soulBeacon: {
        name: 'Faro Crepuscular',
        description: 'Baña a los aliados heridos en luz restauradora de linterna.',
      },
      thornPounce: {
        name: 'Salto de Espino',
        description: 'Acelera la velocidad de ataque y evasión de la vanguardia.',
      },
      stoneAegis: {
        name: 'Égida de Muralla',
        description: 'Endurece la armadura grupal y mitiga maldiciones.',
      },
      abyssalCoil: {
        name: 'Resonancia del Vacío',
        description: 'Amplifica golpes elementales y daño crítico letal.',
      },
      sovereignVerse: {
        name: 'Decreto del Eclipse',
        description: 'Resuena en todos los héroes elevando PV, ATQ, DEF y Poder de Habilidad.',
      },
    },
  },
};

import type { TranslationDictionary } from '../types';

export const ptBRProgression: Pick<
  TranslationDictionary,
  'storyUi' | 'questsUi' | 'achievementsUi' | 'petsUi'
> = {
  storyUi: {
    heading: 'Crônica do Abismo',
    subtitle:
      'A Comandante IvyAdventure conduz a vanguarda carmesim dos galhos corrompidos da Floresta Esquecida até o trono estilhaçado do Soberano Abissal.',
    commanderLabel: 'Comandante IvyAdventure',
    chapterLabel: 'Capítulo {num}',
    completedBadge: 'CRÔNICA SELADA',
    readyBadge: 'RECOMPENSA PRONTA',
    lockedBadge: 'SELADO',
    inProgressBadge: 'CAMPANHA ATIVA',
    goToRegionCta: 'Marchar p/ Região',
    claimChapterCta: 'Selar Capítulo',
    rewardLabel: 'Recompensa do Capítulo',
    speakerPrefix: 'Relato de',
    regionNames: {
      region_forgotten_forest: 'Floresta Esquecida',
      region_cursed_kingdom: 'Reino Amaldiçoado',
      region_abyssal_fortress: 'Fortaleza Abissal',
      tower: 'Torre Infinita',
    },
    chapters: {
      ch1: {
        title: 'Brasas Sob os Galhos',
        chronicle:
          'O crepúsculo corrompido invadiu a Floresta Esquecida. A Comandante IvyAdventure reuniu Lyra e a vanguarda de cinco heróis para abrir caminho pelos espinheiros.',
      },
      ch2: {
        title: 'Coração do Ceifador Silvestre',
        chronicle:
          'Espinheiros antigos se retorcem ao redor de um totem abissal. Derrote o Ceifador Silvestre para liberar a passagem rumo ao Reino Amaldiçoado.',
      },
      ch3: {
        title: 'Portões da Coroa Cinzenta',
        chronicle:
          'Além da floresta erguem-se as torres góticas arruinadas do Reino Amaldiçoado. Rompa suas muralhas empestadas e recupere um bastião para os vivos.',
      },
      ch4: {
        title: 'Queda do Monarca Amaldiçoado',
        chronicle:
          'Outrora um rei guardião, hoje preso por juramentos escarlates ao Abismo. Derrote o Monarca Amaldiçoado para tomar o brasão real da passagem vulcânica.',
      },
      ch5: {
        title: 'Bastião da Chama de Obsidiana',
        chronicle:
          'Ventos de enxofre uivam sobre a Fortaleza Abissal. Conduza seus heróis forjados pelas pontes de magma até a cidadela interior do vazio.',
      },
      ch6: {
        title: 'Trono do Soberano Abissal',
        chronicle:
          'Enfrente o Soberano Abissal no coração do Eclipse Sombrio. Despedace seu domínio e reclame o Núcleo do Soberano para o reino.',
      },
      ch7: {
        title: 'Vigília da Torre Infinita',
        chronicle:
          'Mesmo com a fortaleza abalada, ecos do vazio se reúnem na Torre Infinita. Escale além do Andar 5 para manter vigília eterna nos céus.',
      },
    },
  },
  questsUi: {
    heading: 'História e Quadro de Missões',
    subtitle:
      'Oito categorias sagradas sincronizadas ao horário UTC do servidor para reinícios Diários e Semanais.',
    serverClockVerified: 'Relógio UTC do Servidor Verificado',
    guestClockLocal: 'Relógio UTC Local (Visitante — entre na conta para validar no servidor)',
    syncClockCta: 'Sincronizar Servidor',
    dailyResetLabel: 'Chave Diária: {key}',
    weeklyResetLabel: 'Chave Semanal: {key}',
    utcCountdownTemplate: 'Próximo Reset UTC: {hms}',
    progressLabel: 'Progresso',
    prerequisiteLockedTemplate: 'Requer Capítulo / Missão: {name}',
    claimCta: 'Resgatar',
    claimedBadge: 'RESGATADA',
    rewardsLabel: 'Recompensas',
    guildTributeTitle: 'Livro de Suprimentos da Guilda',
    guildTributeBody:
      'Envie 50 de Ouro em suprimentos de guerra para reforçar os estandartes aliados e avançar contratos de Guilda.',
    guildTributeCta: 'Enviar Tributo (50 Ouro)',
    guildTributeSuccess: 'Tributo de guilda enviado (+1 Tributo de Guilda).',
    insufficientGoldError: 'Ouro insuficiente para concluir esta ação.',
    claimSuccessNotice: 'Missão concluída: {title}',
    categories: {
      main_story: 'História',
      daily: 'Diárias',
      weekly: 'Semanais',
      exploration: 'Exploração',
      hero_dev: 'Heróis',
      forge: 'Forja',
      dungeon: 'Masmorra',
      guild: 'Guilda',
    },
    items: {
      storyForestEntry: {
        title: 'Romper a Floresta Esquecida',
        description: 'Conclua o Estágio 1 da Floresta Esquecida no Mapa-Múndi.',
      },
      storySylvanReaver: {
        title: 'Abater o Ceifador Silvestre',
        description: 'Derrote o Ceifador Silvestre ou conclua o Estágio 3 da Floresta Esquecida.',
      },
      storyCursedGates: {
        title: 'Cruzar os Portões Amaldiçoados',
        description: 'Entre e conclua o Estágio 1 do Reino Amaldiçoado.',
      },
      storyCursedMonarch: {
        title: 'Destronar o Monarca Amaldiçoado',
        description: 'Derrote o Monarca Amaldiçoado ou conclua o Estágio 3 do Reino Amaldiçoado.',
      },
      storyAbyssalGates: {
        title: 'Tomar a Ponte de Obsidiana',
        description: 'Entre e conclua o Estágio 1 da Fortaleza Abissal.',
      },
      storyAbyssalSovereign: {
        title: 'Destruir o Soberano Abissal',
        description: 'Derrote o Soberano Abissal ou conclua o Estágio 3 da Fortaleza Abissal.',
      },
      storyEternalVigil: {
        title: 'Atalaia do Eclipse',
        description: 'Alcance e conclua o Andar 5 da Torre Infinita.',
      },
      dailySlayFoes: {
        title: 'Diária: Conter a Horda',
        description: 'Derrote 15 inimigos em combates hoje (UTC).',
      },
      dailyClearWaves: {
        title: 'Diária: Quebra-Ondas',
        description: 'Conclua 4 ondas de combate hoje (UTC).',
      },
      dailyForgeStrike: {
        title: 'Diária: Bênção da Bigorna',
        description: 'Realize 1 operação na Forja do Ferreiro hoje (UTC).',
      },
      dailyDungeonRaid: {
        title: 'Diária: Incursão na Masmorra',
        description: 'Vença 1 desafio de Masmorra hoje (UTC).',
      },
      weeklyVanguardMarch: {
        title: 'Semanal: Marcha Carmesim',
        description: 'Derrote 100 inimigos nesta semana ISO (UTC).',
      },
      weeklyDungeonDelver: {
        title: 'Semanal: Guardião das Criptas',
        description: 'Conquiste 5 vitórias em Masmorras nesta semana ISO (UTC).',
      },
      weeklyMasterSmith: {
        title: 'Semanal: Juramento do Martelo',
        description: 'Realize 6 operações de Forja nesta semana ISO (UTC).',
      },
      weeklySpireAscent: {
        title: 'Semanal: Ascensão da Torre',
        description: 'Conclua 3 andares da Torre Infinita nesta semana ISO (UTC).',
      },
      expScoutPaths: {
        title: 'Desbravar Trilhas Externas',
        description: 'Conclua 3 estágios regionais no Mapa-Múndi.',
      },
      expTwinRealms: {
        title: 'Cartógrafo de Reinos',
        description: 'Desbloqueie 2 regiões no Mapa-Múndi.',
      },
      heroArmVanguard: {
        title: 'Aço para a Vanguarda',
        description: 'Equipe pelo menos 5 peças de equipamento nos heróis.',
      },
      heroCommanderRank: {
        title: 'Estandarte de Comando',
        description: 'Alcance o Nível de Comandante 3.',
      },
      heroBondCompanions: {
        title: 'Guardiões do Santuário',
        description: 'Desbloqueie 2 mascotes no Santuário de Mascotes.',
      },
      forgeApprentice: {
        title: 'Faíscas na Obsidiana',
        description: 'Conclua 3 operações na Forja.',
      },
      forgeAdept: {
        title: 'Ferreiro Veterano',
        description: 'Eleve sua Maestria de Forja ao Nível 2.',
      },
      dngFirstRaid: {
        title: 'Adentrar os Cofres',
        description: 'Conquiste sua primeira vitória em Masmorra.',
      },
      dngVeteranDelver: {
        title: 'Mestre dos Seis Cofres',
        description: 'Conquiste 5 vitórias totais em Masmorras.',
      },
      guildCharterOath: {
        title: 'Assinar a Carta da Guilda',
        description: 'Envie 1 Tributo de Suprimentos de Guilda.',
      },
      guildWarSupplies: {
        title: 'Fardo do Intendente',
        description: 'Envie 5 Tributos de Suprimentos de Guilda.',
      },
    },
  },
  achievementsUi: {
    heading: 'Conquistas e Vestiário',
    subtitle:
      'Marcos permanentes em 8 disciplinas que concedem Títulos, Avatares, Molduras, Visuais, Emblemas, Efeitos e Troféus.',
    tabAchievements: 'Conquistas',
    tabWardrobe: 'Vestiário e Troféus',
    summaryCompletedTemplate: '{count}/{total} Resgatadas',
    tierTemplate: 'Grau {tier}',
    claimCta: 'Resgatar',
    claimedBadge: 'RESGATADA',
    lockedBadge: 'EM PROGRESSO',
    socialSaluteTitle: 'Saudação da Tocha Aliada',
    socialSaluteBody:
      'Ergue uma saudação luminosa entre os acampamentos aliados para fortalecer a irmandade e avançar marcos Sociais.',
    socialSaluteCta: 'Enviar Saudação Aliada',
    saluteSentNotice: 'Saudação aliada enviada ao acampamento da vanguarda.',
    wardrobeSubtitle:
      'Equipe Títulos, Avatares, Molduras de Perfil, Visuais de Equipe, Emblemas e Efeitos Decorativos desbloqueados. Troféus ficam expostos em sua Galeria.',
    equippedBadge: 'EQUIPADO',
    unlockedBadge: 'DESBLOQUEADO',
    cosmeticLockedBadge: 'BLOQUEADO',
    equipCta: 'Equipar',
    unequipCta: 'Remover',
    activeLoadoutTitle: 'Equipamento Cosmético Ativo',
    emptySlotLabel: 'Nenhum Equipado',
    trophyDisplayNote: 'Troféu de Exibição',
    claimSuccessNotice: 'Conquista resgatada: {title}',
    categories: {
      combat: 'Combate',
      hero_collection: 'Heróis',
      equipment_collection: 'Equipamentos',
      forge: 'Forja',
      boss: 'Chefes',
      exploration: 'Exploração',
      guild: 'Guilda',
      social: 'Social',
    },
    rewardCategories: {
      title: 'Títulos',
      avatar: 'Avatares',
      frame: 'Molduras',
      skin: 'Visuais',
      emblem: 'Emblemas',
      effect: 'Efeitos',
      trophy: 'Troféus',
    },
    items: {
      combatFirstBlood: {
        title: 'Primeiro Sangue do Eclipse',
        description: 'Derrote 25 inimigos em combate.',
      },
      combatWaveBreaker: {
        title: 'Quebra-Ondas Implacável',
        description: 'Conclua 25 ondas de inimigos.',
      },
      combatReaperHundred: {
        title: 'Foice de IvyAdventure',
        description: 'Derrote 250 inimigos ao longo das campanhas.',
      },
      heroVanguardAssembled: {
        title: 'Os Cinco Juramentos',
        description: 'Lidere um esquadrão completo com 5 heróis.',
      },
      heroMenagerieKeeper: {
        title: 'Guardião do Santuário',
        description: 'Colecione 3 mascotes companheiros.',
      },
      eqpReadyForWar: {
        title: 'Vanguarda Blindada',
        description: 'Mantenha 8 equipamentos equipados entre seus heróis.',
      },
      eqpSetHarmonist: {
        title: 'Harmonista de Conjuntos',
        description: 'Ative pelo menos 1 bônus de conjunto de equipamentos.',
      },
      eqpVaultArchivist: {
        title: 'Arquivista do Arsenal Raro',
        description: 'Possua 6 peças de raridade Rara ou superior.',
      },
      forgeSparkStarter: {
        title: 'Primeiro Golpe na Bigorna',
        description: 'Conclua 5 operações na Forja do Ferreiro.',
      },
      forgeMasterAnvil: {
        title: 'Ferreiro Rúnico do Abismo',
        description: 'Conclua 15 operações na Forja do Ferreiro.',
      },
      forgeGrandCodex: {
        title: 'Grande Códice de Receitas',
        description: 'Descubra 8 receitas de Forja.',
      },
      bossSylvan: {
        title: 'Ceifador Derrotado',
        description: 'Derrote o Ceifador Silvestre da Floresta Esquecida.',
      },
      bossMonarch: {
        title: 'Quebra-Coroas',
        description: 'Derrote o Monarca Amaldiçoado do Reino Amaldiçoado.',
      },
      bossSovereign: {
        title: 'Fim do Eclipse Abissal',
        description: 'Derrote o Soberano Abissal da Fortaleza Abissal.',
      },
      expCursedFrontiers: {
        title: 'Além do Véu',
        description: 'Desbloqueie 2 regiões no Mapa-Múndi.',
      },
      expSpireClimber: {
        title: 'Ascendente da Torre',
        description: 'Conclua o Andar 5 na Torre Infinita.',
      },
      guildInitiate: {
        title: 'Iniciado do Estandarte',
        description: 'Envie seu primeiro Tributo de Guilda.',
      },
      guildQuartermaster: {
        title: 'Intendente da Vanguarda',
        description: 'Envie 10 Tributos de Guilda.',
      },
      socialBannerCustom: {
        title: 'Identidade Heráldica',
        description: 'Personalize seu avatar, título, moldura ou emblema.',
      },
      socialFellowshipSalute: {
        title: 'Farol da Irmandade',
        description: 'Envie 3 Saudações Aliadas na aba Social.',
      },
    },
    rewards: {
      titleVanguard: {
        name: 'Vanguarda Carmesim',
        description: 'Título concedido a comandantes que abrem caminho pela Floresta Esquecida.',
      },
      titleForestWarden: {
        name: 'Guardião Silvestre',
        description: 'Título para batedores que desbravam múltiplas fronteiras do reino.',
      },
      titleRegicide: {
        name: 'Regicida Cinzento',
        description: 'Título ganho ao estilhaçar a coroa do Monarca Amaldiçoado.',
      },
      titleAbyssBreaker: {
        name: 'Quebra-Abismo',
        description: 'Título lendário concedido aos conquistadores do Soberano Abissal.',
      },
      titleGrandSmith: {
        name: 'Grão-Ferreiro de Obsidiana',
        description: 'Título para mestres que dominam oito ou mais receitas da forja.',
      },
      titleBeastmaster: {
        name: 'Mestre do Santuário',
        description: 'Título para comandantes ligados a uma leal coleção de mascotes.',
      },
      avatarEmberMoth: {
        name: 'Retrato Traça de Brasa',
        description: 'Brasão animado desbloqueável da Traça de Brasa para seu perfil.',
      },
      avatarBriarFox: {
        name: 'Retrato Raposa de Espinho',
        description: 'Retrato espectral esmeralda desbloqueável para seu Comandante.',
      },
      avatarSovereign: {
        name: 'Brasão do Soberano Abissal',
        description: 'Retrato mítico forjado à imagem do Soberano do Vazio.',
      },
      frameIron: {
        name: 'Moldura de Ferro Noturno',
        description: 'Borda padrão em ferro escurecido usada por todos os recrutas.',
      },
      frameRoseGold: {
        name: 'Moldura Filigrana Ouro-Rosa',
        description: 'Borda gótica delicada reluzindo com runas ouro-rosa.',
      },
      frameAstralCyan: {
        name: 'Moldura Prisma Astral',
        description: 'Borda estelar azul-elétrica conquistada na Torre Infinita.',
      },
      frameAbyssalFlame: {
        name: 'Moldura Cinza Abissal',
        description: 'Borda dourado-vulcânica temperada em masmorras abissais.',
      },
      skinCrimsonOath: {
        name: 'Traje Juramento Carmesim',
        description: 'Manto cerimonial que tinge os estandartes do esquadrão em rosa-sangue.',
      },
      skinSylvanMoon: {
        name: 'Manto Lua Silvestre',
        description: 'Vestimenta esmeralda tecida com seda encantada da floresta.',
      },
      skinVoidForged: {
        name: 'Placa Forjada no Vazio',
        description: 'Armadura ametista conquistada no limiar da Fortaleza Abissal.',
      },
      emblemRoseCrest: {
        name: 'Emblema da Rosa Espinhosa',
        description: 'Selo de Comandante simbolizando o juramento inabalável de IvyAdventure.',
      },
      emblemAnvilSigil: {
        name: 'Sigilo da Bigorna Dourada',
        description: 'Selo de mestre artesão exibido na placa do Comandante.',
      },
      emblemEclipseCrown: {
        name: 'Emblema Coroa do Eclipse',
        description: 'Insígnia astral crescente concedida a exploradores veteranos.',
      },
      effectEmberSparks: {
        name: 'Aura de Brasas da Forja',
        description: 'Aura decorativa de centelhas envolvendo seu cartão de Comandante.',
      },
      effectLunarHalo: {
        name: 'Halo Lunar Cintilante',
        description: 'Radiância astral decorativa cercando o perfil do Comandante.',
      },
      effectVoidRunes: {
        name: 'Órbita de Runas do Vazio',
        description: 'Anel rúnico violeta mítico orbitando o emblema do Comandante.',
      },
      trophySylvanHorn: {
        name: 'Chifre do Ceifador Silvestre',
        description: 'Troféu entalhado tomado da fera da Floresta Esquecida.',
      },
      trophyCursedScepter: {
        name: 'Cetro Partido do Monarca',
        description: 'Relíquia real tomada da catedral arruinada do Reino Amaldiçoado.',
      },
      trophySovereignCore: {
        name: 'Núcleo do Eclipse Sombrio',
        description: 'Troféu mítico pulsando com o coração extinto do Soberano.',
      },
      trophyMasterHammer: {
        name: 'Martelo Rúnico da Bigorna',
        description: 'Troféu lendário de ferreiro honrando maestria incansável.',
      },
    },
  },
  petsUi: {
    heading: 'Santuário de Mascotes',
    subtitle:
      'Colecione, evolua e envie mascotes em pixel art animados. Mascotes ativos aplicam bônus passivos reais diretamente nos 5 heróis em combate.',
    activeCompanionTitle: 'Companheiro Ativo em Batalha',
    noActiveCompanion: 'Nenhum mascote implantado — invoque e envie um mascote abaixo.',
    squadBonusSummaryTitle: 'Bônus Passivo Ativo no Esquadrão',
    battlefieldSpriteBadge: 'Companheiro de Campo',
    sanctumRelicBadge: 'Espírito do Santuário',
    levelTemplate: 'Nv. {level}/{max}',
    maxLevelBadge: 'NÍVEL MÁX.',
    passiveBonusesTitle: 'Bônus Passivos do Esquadrão',
    nextLevelBonusLabel: 'Próx. Nv.',
    activeSkillTitle: 'Habilidade de Apoio',
    cooldownTemplate: 'Rec. {sec}s',
    powerBonusTemplate: '+{pct}% Efeito',
    unlockCostLabel: 'Custo p/ Invocar',
    upgradeCostLabel: 'Custo p/ Evoluir',
    storyReqTemplate: 'Requer Cap. {chapter} da História',
    unlockCta: 'Invocar Mascote',
    upgradeCta: 'Treinar Nv.+1',
    deployCta: 'Enviar à Batalha',
    recallCta: 'Recolher',
    deployedBadge: 'EM BATALHA',
    ownedBadge: 'ADQUIRIDO',
    lockedBadge: 'SELADO',
    unlockedNotice: 'Mascote invocado para o seu Santuário!',
    upgradedNotice: 'Mascote treinado e bônus passivos de combate aumentados!',
    errors: {
      NOT_FOUND: 'Definição do mascote não encontrada.',
      ALREADY_OWNED: 'Você já possui este mascote.',
      STORY_LOCKED: 'Conclua primeiro o capítulo da História exigido.',
      INSUFFICIENT_GOLD: 'Ouro insuficiente para invocar ou treinar este mascote.',
      INSUFFICIENT_MATERIALS: 'Faltam materiais necessários para invocar ou treinar.',
      NOT_OWNED: 'Invoque este mascote primeiro.',
      MAX_LEVEL: 'Este mascote já alcançou o nível máximo.',
    },
    pets: {
      emberMoth: {
        name: 'Traça de Brasa',
        title: 'Familiar Asas-de-Cinza',
        description:
          'Mariposa de asas carmesins nascida junto à fornalha do ferreiro. Espalha pó incandescente que fortalece os golpes aliados.',
      },
      lanternWisp: {
        name: 'Fogo-Fátuo Lanterna',
        title: 'Guia Astral de Almas',
        description:
          'Chama violeta flutuante que vaga pelas ruínas góticas, restaurando feridos e ampliando feitiços.',
      },
      briarFox: {
        name: 'Raposa de Espinho',
        title: 'Caçadora da Copa',
        description:
          'Espírito esmeralda ágil da Floresta Esquecida cujos saltos aceleram os reflexos da vanguarda.',
      },
      gargoyleCub: {
        name: 'Filhote Gárgula',
        title: 'Sentinela da Catedral',
        description:
          'Esculpido em pedra amaldiçoada, reforça a armadura da linha de frente e a resistência elemental.',
      },
      voidSerpent: {
        name: 'Serpente do Vazio',
        title: 'Serpe de Obsidiana',
        description:
          'Pequeno dragão abissal envolto em veneno ultravioleta que amplia dano crítico e poder elemental.',
      },
      eclipseGrimoire: {
        name: 'Grimório do Eclipse',
        title: 'Tomo Soberano do Santuário',
        description:
          'Tomo mítico flutuante selado com runas do Soberano. Canaliza atributos passivos enormes do Santuário sem ocupar espaço na arena.',
      },
    },
    skills: {
      emberDust: {
        name: 'Pólen de Brasa',
        description: 'Imbui lâminas com centelhas para elevar o ATQ e Crítico do esquadrão.',
      },
      soulBeacon: {
        name: 'Farol Crepuscular',
        description: 'Banha aliados feridos na luz restauradora da lanterna.',
      },
      thornPounce: {
        name: 'Salto de Sarça',
        description: 'Acelera a velocidade de ataque e esquiva da vanguarda.',
      },
      stoneAegis: {
        name: 'Égide da Muralha',
        description: 'Endurece a armadura do grupo e atenua maldições.',
      },
      abyssalCoil: {
        name: 'Ressonância do Vazio',
        description: 'Amplifica ataques elementais e dano crítico letal.',
      },
      sovereignVerse: {
        name: 'Decreto do Eclipse',
        description: 'Ressoa por todos os heróis, elevando PV, ATQ, DEF e Poder de Habilidade.',
      },
    },
  },
};

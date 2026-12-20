import type { TranslationDictionary } from '../types';

export const enProgression: Pick<
  TranslationDictionary,
  'storyUi' | 'questsUi' | 'achievementsUi' | 'petsUi'
> = {
  storyUi: {
    heading: 'Chronicle of the Abyss',
    subtitle:
      'Commander IvyAdventure leads the crimson vanguard from the blighted boughs of Forgotten Forest to the shattering throne of the Abyssal Sovereign.',
    commanderLabel: 'Commander IvyAdventure',
    chapterLabel: 'Chapter {num}',
    completedBadge: 'CHRONICLE SEALED',
    readyBadge: 'REWARD READY',
    lockedBadge: 'SEALED',
    inProgressBadge: 'ACTIVE CAMPAIGN',
    goToRegionCta: 'March to Region',
    claimChapterCta: 'Seal Chapter',
    rewardLabel: 'Chapter Reward',
    speakerPrefix: 'Report from',
    regionNames: {
      region_forgotten_forest: 'Forgotten Forest',
      region_cursed_kingdom: 'Cursed Kingdom',
      region_abyssal_fortress: 'Abyssal Fortress',
      tower: 'Endless Tower',
    },
    chapters: {
      ch1: {
        title: 'Embers Beneath the Boughs',
        chronicle:
          'Corrupted twilight seeped into Forgotten Forest. Commander IvyAdventure rallied Lyra and the five-hero vanguard to carve a foothold through the outer thornwoods.',
      },
      ch2: {
        title: 'Heart of the Sylvan Reaver',
        chronicle:
          'Ancient brambles twisted around an abyssal totem. Slay the Sylvan Reaver so the vanguard may pass into the shattered roads of the Cursed Kingdom.',
      },
      ch3: {
        title: 'Gates of the Ashen Crown',
        chronicle:
          'Beyond the forest rise the ruined gothic spires of the Cursed Kingdom. Break through its plagued ramparts and reclaim a bastion for the living.',
      },
      ch4: {
        title: 'Fall of the Cursed Monarch',
        chronicle:
          'Once a noble guardian king, now bound by scarlet oaths to the Abyss. Topple the Cursed Monarch to seize the royal crest guarding the volcanic pass.',
      },
      ch5: {
        title: 'Bastion of Obsidian Flame',
        chronicle:
          'Sulfur winds howl above Abyssal Fortress. Lead your tempered heroes across the magma bridges into the inner citadel of the void.',
      },
      ch6: {
        title: 'Throne of the Abyssal Sovereign',
        chronicle:
          'Face the Abyssal Sovereign at the heart of the Dark Eclipse. Shatter its void dominion and claim the Sovereign Core for the realm.',
      },
      ch7: {
        title: 'The Endless Spire Vigil',
        chronicle:
          'Though the fortress trembles, void echoes gather within the Endless Tower. Ascend past Floor 5 to stand eternal watch over the sky.',
      },
    },
  },
  questsUi: {
    heading: 'Story & Quest Board',
    subtitle:
      'Eight sacred contract tiers synchronized to UTC server time for Daily and Weekly resets.',
    serverClockVerified: 'Server UTC Clock Verified',
    guestClockLocal: 'Guest Local UTC Clock (Sign in for server verification)',
    syncClockCta: 'Sync Server Clock',
    dailyResetLabel: 'Daily Key: {key}',
    weeklyResetLabel: 'Weekly Key: {key}',
    utcCountdownTemplate: 'Next UTC Reset: {hms}',
    progressLabel: 'Progress',
    prerequisiteLockedTemplate: 'Requires Chapter / Quest: {name}',
    claimCta: 'Claim Reward',
    claimedBadge: 'CLAIMED',
    rewardsLabel: 'Rewards',
    guildTributeTitle: 'Vanguard Guild Supply Ledger',
    guildTributeBody:
      'Dispatch 50 Gold in war supplies to reinforce allied garrison banners and advance Guild contracts.',
    guildTributeCta: 'Send Tribute (50 Gold)',
    guildTributeSuccess: 'Guild tribute dispatched (+1 Guild Tribute).',
    insufficientGoldError: 'Not enough Gold to complete this action.',
    claimSuccessNotice: 'Quest claimed: {title}',
    categories: {
      main_story: 'Main Story',
      daily: 'Daily',
      weekly: 'Weekly',
      exploration: 'Exploration',
      hero_dev: 'Hero Dev',
      forge: 'Forge',
      dungeon: 'Dungeon',
      guild: 'Guild',
    },
    items: {
      storyForestEntry: {
        title: 'Breach the Forgotten Woods',
        description: 'Clear Stage 1 of Forgotten Forest on the World Map.',
      },
      storySylvanReaver: {
        title: 'Fell the Sylvan Reaver',
        description: 'Defeat the Sylvan Reaver or clear Stage 3 of Forgotten Forest.',
      },
      storyCursedGates: {
        title: 'Cross the Cursed Gates',
        description: 'Enter and clear Stage 1 of Cursed Kingdom.',
      },
      storyCursedMonarch: {
        title: 'Dethrone the Cursed Monarch',
        description: 'Defeat the Cursed Monarch or clear Stage 3 of Cursed Kingdom.',
      },
      storyAbyssalGates: {
        title: 'Storm the Obsidian Bridge',
        description: 'Enter and clear Stage 1 of Abyssal Fortress.',
      },
      storyAbyssalSovereign: {
        title: 'Shatter the Abyssal Sovereign',
        description: 'Defeat the Abyssal Sovereign or clear Stage 3 of Abyssal Fortress.',
      },
      storyEternalVigil: {
        title: 'Watchtower of the Eclipse',
        description: 'Reach and clear Floor 5 of the Endless Tower.',
      },
      dailySlayFoes: {
        title: 'Daily Thin the Horde',
        description: 'Defeat 15 enemies in active battlefield encounters today (UTC).',
      },
      dailyClearWaves: {
        title: 'Daily Wave Breaker',
        description: 'Clear 4 combat waves today (UTC).',
      },
      dailyForgeStrike: {
        title: 'Daily Anvil Blessing',
        description: 'Perform 1 Forge operation at the Blacksmith today (UTC).',
      },
      dailyDungeonRaid: {
        title: 'Daily Vault Delve',
        description: 'Win 1 Dungeon challenge today (UTC).',
      },
      weeklyVanguardMarch: {
        title: 'Weekly Crimson March',
        description: 'Defeat 100 enemies this ISO week (UTC).',
      },
      weeklyDungeonDelver: {
        title: 'Weekly Crypt Warden',
        description: 'Complete 5 Dungeon victories this ISO week (UTC).',
      },
      weeklyMasterSmith: {
        title: 'Weekly Hammer Oath',
        description: 'Complete 6 Forge operations this ISO week (UTC).',
      },
      weeklySpireAscent: {
        title: 'Weekly Spire Ascent',
        description: 'Clear 3 Endless Tower floors this ISO week (UTC).',
      },
      expScoutPaths: {
        title: 'Chart the Outer Trails',
        description: 'Clear a total of 3 regional stages across the World Map.',
      },
      expTwinRealms: {
        title: 'Cross-Realm Cartographer',
        description: 'Unlock 2 regions on the World Map.',
      },
      heroArmVanguard: {
        title: 'Steel for the Vanguard',
        description: 'Equip at least 5 gear items across your squad.',
      },
      heroCommanderRank: {
        title: 'Banner of Command',
        description: 'Reach Commander Level 3.',
      },
      heroBondCompanions: {
        title: 'Keepers of the Sanctum',
        description: 'Unlock 2 companion pets in the Pet Sanctuary.',
      },
      forgeApprentice: {
        title: 'Sparks on Obsidian',
        description: 'Complete 3 Forge operations.',
      },
      forgeAdept: {
        title: 'Journeyman Blacksmith',
        description: 'Raise your Blacksmith Mastery to Level 2.',
      },
      dngFirstRaid: {
        title: 'Into the Vaults',
        description: 'Achieve your first Dungeon victory.',
      },
      dngVeteranDelver: {
        title: 'Master of Six Vaults',
        description: 'Achieve 5 total Dungeon victories.',
      },
      guildCharterOath: {
        title: 'Sign the Guild Charter',
        description: 'Send 1 Guild Supply Tribute.',
      },
      guildWarSupplies: {
        title: 'Quartermaster’s Burden',
        description: 'Dispatch 5 Guild Supply Tributes.',
      },
    },
  },
  achievementsUi: {
    heading: 'Achievements & Wardrobe',
    subtitle:
      'Permanent milestones across 8 disciplines rewarding Titles, Avatars, Frames, Skins, Emblems, Effects, and Trophies.',
    tabAchievements: 'Achievements',
    tabWardrobe: 'Wardrobe & Trophies',
    summaryCompletedTemplate: '{count}/{total} Claimed',
    tierTemplate: 'Tier {tier}',
    claimCta: 'Claim',
    claimedBadge: 'CLAIMED',
    lockedBadge: 'IN PROGRESS',
    socialSaluteTitle: 'Alliance Torch Salute',
    socialSaluteBody:
      'Raise a beacon salute across the allied camps to build camaraderie and complete Social milestones.',
    socialSaluteCta: 'Send Alliance Salute',
    saluteSentNotice: 'Alliance salute transmitted across the vanguard camp.',
    wardrobeSubtitle:
      'Equip unlocked Titles, Avatars, Profile Frames, Squad Skins, Emblems, and Decorative Effects. Trophies remain displayed in your Hall of Relics.',
    equippedBadge: 'EQUIPPED',
    unlockedBadge: 'UNLOCKED',
    cosmeticLockedBadge: 'LOCKED',
    equipCta: 'Equip',
    unequipCta: 'Unequip',
    activeLoadoutTitle: 'Active Commander Loadout',
    emptySlotLabel: 'None Equipped',
    trophyDisplayNote: 'Display Trophy',
    claimSuccessNotice: 'Achievement claimed: {title}',
    categories: {
      combat: 'Combat',
      hero_collection: 'Heroes',
      equipment_collection: 'Equipment',
      forge: 'Forge',
      boss: 'Bosses',
      exploration: 'Exploration',
      guild: 'Guild',
      social: 'Social',
    },
    rewardCategories: {
      title: 'Titles',
      avatar: 'Avatars',
      frame: 'Frames',
      skin: 'Squad Skins',
      emblem: 'Emblems',
      effect: 'Effects',
      trophy: 'Trophies',
    },
    items: {
      combatFirstBlood: {
        title: 'First Blood of the Eclipse',
        description: 'Defeat 25 enemies in combat.',
      },
      combatWaveBreaker: {
        title: 'Relentless Wavebreaker',
        description: 'Clear 25 enemy waves.',
      },
      combatReaperHundred: {
        title: 'Scythe of IvyAdventure',
        description: 'Defeat 250 enemies across all campaigns.',
      },
      heroVanguardAssembled: {
        title: 'The Five Oaths',
        description: 'Lead a full 5-hero vanguard roster.',
      },
      heroMenagerieKeeper: {
        title: 'Sanctum Caretaker',
        description: 'Collect 3 companion pets.',
      },
      eqpReadyForWar: {
        title: 'Armored Vanguard',
        description: 'Hold 8 equipped gear pieces across your heroes.',
      },
      eqpSetHarmonist: {
        title: 'Set Harmonist',
        description: 'Activate at least 1 multi-piece equipment set bonus.',
      },
      eqpVaultArchivist: {
        title: 'Rare Armory Archivist',
        description: 'Own 6 Rare or higher rarity equipment pieces.',
      },
      forgeSparkStarter: {
        title: 'First Strike on the Anvil',
        description: 'Complete 5 Blacksmith Forge operations.',
      },
      forgeMasterAnvil: {
        title: 'Runesmith of the Abyss',
        description: 'Complete 15 Blacksmith Forge operations.',
      },
      forgeGrandCodex: {
        title: 'Grand Recipe Codex',
        description: 'Discover 8 Forge recipes.',
      },
      bossSylvan: {
        title: 'Reaver Vanquished',
        description: 'Defeat the Sylvan Reaver of Forgotten Forest.',
      },
      bossMonarch: {
        title: 'Crownbreaker',
        description: 'Defeat the Cursed Monarch of Cursed Kingdom.',
      },
      bossSovereign: {
        title: 'Abyssal Eclipse End',
        description: 'Defeat the Abyssal Sovereign of Abyssal Fortress.',
      },
      expCursedFrontiers: {
        title: 'Beyond the Veil',
        description: 'Unlock 2 regions on the World Map.',
      },
      expSpireClimber: {
        title: 'Spire Ascendant',
        description: 'Clear Floor 5 in the Endless Tower.',
      },
      guildInitiate: {
        title: 'Banner Initiate',
        description: 'Deliver your first Guild Supply Tribute.',
      },
      guildQuartermaster: {
        title: 'Vanguard Quartermaster',
        description: 'Deliver 10 Guild Supply Tributes.',
      },
      socialBannerCustom: {
        title: 'Heraldic Identity',
        description: 'Customize your avatar, title, frame, or emblem.',
      },
      socialFellowshipSalute: {
        title: 'Beacon of Fellowship',
        description: 'Send 3 Alliance Salutes from the Social tab.',
      },
    },
    rewards: {
      titleVanguard: {
        name: 'Crimson Vanguard',
        description: 'Title awarded to commanders who carve a path through Forgotten Forest.',
      },
      titleForestWarden: {
        name: 'Sylvan Warden',
        description: 'Title recognizing scouts who unlocked multiple realm frontiers.',
      },
      titleRegicide: {
        name: 'Ashen Regicide',
        description: 'Title earned by breaking the Cursed Monarch’s crown.',
      },
      titleAbyssBreaker: {
        name: 'Abyss Breaker',
        description: 'Legendary title bestowed upon conquerors of the Abyssal Sovereign.',
      },
      titleGrandSmith: {
        name: 'Obsidian Grand Smith',
        description: 'Title for scholars of eight or more blacksmith recipes.',
      },
      titleBeastmaster: {
        name: 'Sanctum Beastkeeper',
        description: 'Title for commanders bonded with a loyal menagerie of pets.',
      },
      avatarEmberMoth: {
        name: 'Ember Moth Portrait',
        description: 'Unlockable animated moth crest for your Commander profile.',
      },
      avatarBriarFox: {
        name: 'Briar Fox Portrait',
        description: 'Unlockable spectral emerald fox portrait.',
      },
      avatarSovereign: {
        name: 'Abyssal Sovereign Crest',
        description: 'Mythic portrait forged from the likeness of the Void Sovereign.',
      },
      frameIron: {
        name: 'Nightward Iron Frame',
        description: 'Standard blackened-iron profile border worn by all recruits.',
      },
      frameRoseGold: {
        name: 'Rose Gold Filigree Frame',
        description: 'Delicate gothic filigree border gleaming with rose-gold runes.',
      },
      frameAstralCyan: {
        name: 'Astral Prism Frame',
        description: 'Electric-blue starlight profile border from the Endless Tower.',
      },
      frameAbyssalFlame: {
        name: 'Abyssal Cinder Frame',
        description: 'Molten orange-gold profile border tempered in volcanic dungeons.',
      },
      skinCrimsonOath: {
        name: 'Crimson Oath Regalia',
        description: 'Squad ceremonial mantle tinting your formation banners in blood rose.',
      },
      skinSylvanMoon: {
        name: 'Sylvan Moonweave',
        description: 'Emerald woodland mantle woven from enchanted canopy silk.',
      },
      skinVoidForged: {
        name: 'Void-Forged Plate',
        description: 'Amethyst abyssal regalia earned at the threshold of Abyssal Fortress.',
      },
      emblemRoseCrest: {
        name: 'Emblem of the Thorn Rose',
        description: 'Commander seal symbolizing IvyAdventure’s unbroken oath.',
      },
      emblemAnvilSigil: {
        name: 'Golden Anvil Sigil',
        description: 'Master craftsman’s seal worn on your Commander plate.',
      },
      emblemEclipseCrown: {
        name: 'Eclipse Crown Emblem',
        description: 'Astral crescent insignia granted to veteran delvers.',
      },
      effectEmberSparks: {
        name: 'Forge Ember Aura',
        description: 'Decorative glowing cinder aura rimming your Commander nameplate.',
      },
      effectLunarHalo: {
        name: 'Lunar Halo Shimmer',
        description: 'Decorative astral radiance surrounding your Commander profile.',
      },
      effectVoidRunes: {
        name: 'Void Rune Orbit',
        description: 'Mythic violet runic ring circling your Commander badge.',
      },
      trophySylvanHorn: {
        name: 'Horn of the Sylvan Reaver',
        description: 'Carved wooden trophy taken from the beast of Forgotten Forest.',
      },
      trophyCursedScepter: {
        name: 'Shattered Monarch Scepter',
        description: 'Royal relic seized from the ruined cathedral of Cursed Kingdom.',
      },
      trophySovereignCore: {
        name: 'Core of the Dark Eclipse',
        description: 'Mythic trophy pulsing with the extinguished heart of the Sovereign.',
      },
      trophyMasterHammer: {
        name: 'Runeforged Anvil Hammer',
        description: 'Legendary blacksmith trophy honoring relentless craftsmanship.',
      },
    },
  },
  petsUi: {
    heading: 'Pet Sanctuary',
    subtitle:
      'Collect, level, and deploy animated pixel-art companions. Active pets inject real passive combat bonuses directly into all 5 squad heroes.',
    activeCompanionTitle: 'Active Deployed Companion',
    noActiveCompanion: 'No companion deployed — unlock and deploy a pet below.',
    squadBonusSummaryTitle: 'Live Squad Passive Bonus',
    battlefieldSpriteBadge: 'Battlefield Companion',
    sanctumRelicBadge: 'Sanctum Spirit',
    levelTemplate: 'Lv. {level}/{max}',
    maxLevelBadge: 'MAX LEVEL',
    passiveBonusesTitle: 'Passive Squad Bonuses',
    nextLevelBonusLabel: 'Next Lv.',
    activeSkillTitle: 'Companion Support Skill',
    cooldownTemplate: 'CD {sec}s',
    powerBonusTemplate: '+{pct}% Effect',
    unlockCostLabel: 'Unlock Cost',
    upgradeCostLabel: 'Level Up Cost',
    storyReqTemplate: 'Requires Story Ch. {chapter}',
    unlockCta: 'Summon Pet',
    upgradeCta: 'Train Lv.+1',
    deployCta: 'Deploy to Battle',
    recallCta: 'Recall',
    deployedBadge: 'DEPLOYED',
    ownedBadge: 'OWNED',
    lockedBadge: 'SEALED',
    unlockedNotice: 'Companion summoned to your Pet Sanctuary!',
    upgradedNotice: 'Companion trained and passive combat bonuses increased!',
    errors: {
      NOT_FOUND: 'Companion definition not found.',
      ALREADY_OWNED: 'You already own this companion.',
      STORY_LOCKED: 'Complete the required Story chapter first.',
      INSUFFICIENT_GOLD: 'Not enough Gold to summon or train this companion.',
      INSUFFICIENT_MATERIALS: 'Missing required summoning or training materials.',
      NOT_OWNED: 'Summon this companion first.',
      MAX_LEVEL: 'This companion has already reached maximum level.',
    },
    pets: {
      emberMoth: {
        name: 'Ember Moth',
        title: 'Cinderwing Familiar',
        description:
          'A glowing crimson-winged moth hatched near the blacksmith’s hearth. Scatters warm ember dust that sharpens allied strikes.',
      },
      lanternWisp: {
        name: 'Lantern Wisp',
        title: 'Astral Soul-Guide',
        description:
          'A floating violet flame drifting through gothic ruins, soothing wounded heroes and amplifying spellcraft.',
      },
      briarFox: {
        name: 'Briar Fox',
        title: 'Canopy Stalker',
        description:
          'Swift emerald-furred spirit of Forgotten Forest whose thorny leaps quicken the vanguard’s reflexes.',
      },
      gargoyleCub: {
        name: 'Gargoyle Cub',
        title: 'Cathedral Sentinel',
        description:
          'Chiseled from cursed rampart stone, reinforcing frontline armor and elemental ward resistance.',
      },
      voidSerpent: {
        name: 'Void Serpent',
        title: 'Obsidian Wyrmling',
        description:
          'A coiled abyssal drake shimmering with ultraviolet venom that empowers critical damage and elemental force.',
      },
      eclipseGrimoire: {
        name: 'Eclipse Grimoire',
        title: 'Sovereign Sanctum Tome',
        description:
          'A mythic levitating tome sealed with Sovereign runes. Channels vast passive stats from the Sanctum without needing a battlefield lane.',
      },
    },
    skills: {
      emberDust: {
        name: 'Cinder Pollen',
        description: 'Infuses weapon blades with cinder sparks to boost squad ATK and Crit Chance.',
      },
      soulBeacon: {
        name: 'Twilight Beacon',
        description: 'Bathes injured allies in restorative lantern light.',
      },
      thornPounce: {
        name: 'Bramble Dash',
        description: 'Accelerates vanguard attack speed and evasion maneuvers.',
      },
      stoneAegis: {
        name: 'Rampart Ward',
        description: 'Hardens squad armor and dampens incoming curses.',
      },
      abyssalCoil: {
        name: 'Void Resonance',
        description: 'Amplifies elemental strikes and lethal critical damage.',
      },
      sovereignVerse: {
        name: 'Decree of the Eclipse',
        description: 'Resonates across every hero, boosting HP, ATK, DEF, and Skill Power.',
      },
    },
  },
};

import type { SupportedLocale } from '../../shared/types';

export interface TranslationDictionary {
  meta: {
    localeName: string;
    shortCode: string;
  };
  app: {
    title: string;
    subtitle: string;
    loadingTitle: string;
    loadingStepInit: string;
    loadingStepSprites: string;
    loadingStepEnvironments: string;
    loadingStepAnimations: string;
    loadingStepReady: string;
    skipToMenu: string;
  };
  menu: {
    tagline: string;
    play: string;
    heroes: string;
    settings: string;
    languageLabel: string;
    footerNote: string;
  };
  nav: {
    battlefield: string;
    heroes: string;
    inventory: string;
    forge: string;
    shop: string;
    quests: string;
    dungeons: string;
    guilds: string;
    sprite_lab: string;
    settings: string;
    admin: string;
    mainMenu: string;
    openMenu: string;
    closeMenu: string;
  };
  battlefield: {
    heading: string;
    description: string;
    biomeLabel: string;
    pause: string;
    resume: string;
    speed1x: string;
    speed2x: string;
    speed3x: string;
    nextWave: string;
    resetView: string;
    stageLabel: string;
    waveLabel: string;
    progressLabel: string;
    bossLabel: string;
    waveCleared: string;
    pausedNotice: string;
    biomes: {
      ruined_village: string;
      dark_castle: string;
      cursed_forest: string;
      ancient_ruins: string;
      magical_dungeon: string;
    };
    biomeDescriptions: {
      ruined_village: string;
      dark_castle: string;
      cursed_forest: string;
      ancient_ruins: string;
      magical_dungeon: string;
    };
  };
  heroes: {
    heading: string;
    subtitle: string;
    idLabel: string;
    roleLabel: string;
    elementLabel: string;
    rarityLabel: string;
    roles: {
      vanguard: string;
      striker: string;
      arcanist: string;
      support: string;
    };
    elements: {
      crimson: string;
      astral: string;
      shadow: string;
      arcane: string;
      void: string;
    };
    rarities: {
      common: string;
      uncommon: string;
      rare: string;
      epic: string;
      legendary: string;
      mythic: string;
    };
    roster: {
      hero_lyra_crimson: { name: string; title: string; summary: string };
      hero_kael_shadow: { name: string; title: string; summary: string };
      hero_soren_gale: { name: string; title: string; summary: string };
      hero_mira_thorn: { name: string; title: string; summary: string };
      hero_vael_astral: { name: string; title: string; summary: string };
    };
    foundationNote: string;
  };
  settings: {
    heading: string;
    subtitle: string;
    languageTitle: string;
    languageHint: string;
    audioTitle: string;
    audioHint: string;
    scanlinesTitle: string;
    scanlinesHint: string;
    reducedMotionTitle: string;
    reducedMotionHint: string;
    fxTitle: string;
    fxHint: string;
    fxLow: string;
    fxNormal: string;
    fxHigh: string;
    enabled: string;
    disabled: string;
    resetDefaults: string;
    schemaTitle: string;
    schemaVersionLabel: string;
    storageEngineLabel: string;
    storageLocalValue: string;
  };
  admin: {
    heading: string;
    subtitle: string;
    registryTitle: string;
    registeredHeroes: string;
    registeredMonsters: string;
    registeredBosses: string;
    registeredBiomes: string;
    registeredAnimations: string;
    manifestTitle: string;
    manifestKeyCol: string;
    manifestOriginCol: string;
    manifestFramesCol: string;
    manifestStatusCol: string;
    manifestTempBadge: string;
    schemaTitle: string;
    collectionsLabel: string;
    migrationsLabel: string;
    pendingBackendsNote: string;
  };
  spriteLab: {
    heading: string;
    subtitle: string;
    characterLabel: string;
    frameSizeLabel: string;
    spacingLabel: string;
    sheetSizeLabel: string;
    totalFramesLabel: string;
    assetPathLabel: string;
    validatorTitle: string;
    statusValid: string;
    statusInvalid: string;
    noIssues: string;
    reloadDisk: string;
    testReplace: string;
    reloadedNotice: string;
    replacedNotice: string;
    fallbackNotice: string;
    prevFrame: string;
    nextFrame: string;
    speedLabel: string;
    currentFrameLabel: string;
    rangeLabel: string;
    coordsLabel: string;
    inspectorTitle: string;
    inspectorHint: string;
    states: {
      idle: string;
      walk: string;
      attack: string;
      skill: string;
      hurt: string;
      death: string;
      victory: string;
    };
  };
  modules: {
    scheduledBadge: string;
    collectionLabel: string;
    entitiesLabel: string;
    returnToBattlefield: string;
    inventory: { heading: string; description: string };
    forge: { heading: string; description: string };
    shop: { heading: string; description: string };
    quests: { heading: string; description: string };
    dungeons: { heading: string; description: string };
    guilds: { heading: string; description: string };
  };
}

export interface I18nContextValue {
  locale: SupportedLocale;
  dict: TranslationDictionary;
  setLocale: (locale: SupportedLocale) => void;
  locales: readonly { code: SupportedLocale; label: string; short: string }[];
}

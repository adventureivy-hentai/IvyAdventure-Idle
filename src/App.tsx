import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  type AppScreen,
  type BattleSpeed,
  type GameSettings,
  type NavSection,
  type SupportedLocale,
} from './shared';
import {
  CURRENT_SCHEMA_VERSION,
  runPendingMigrations,
  type DatabaseEnvelope,
} from './modules/database';
import { STARTER_HERO_REGISTRY, getHeroById } from './modules/heroes';
import { I18nProvider } from './modules/localization';
import { AuthProvider, useAuth } from './modules/auth';
import {
  DEFAULT_REGION_PROGRESS,
  SaveProvider,
  mergeRegionProgress,
  validateCoreSaveData,
  type CoreSaveData,
  type RegionProgressMap,
} from './modules/save';
import { IdleProvider, useIdle } from './modules/idle';
import { InventoryProvider } from './modules/inventory';
import { ForgeProvider } from './modules/forge';
import { WorldProvider, useWorld } from './modules/world';
import { ProgressionProvider } from './modules/progression';
import {
  gameEngine,
  gameEventBus,
  type LoadingStepKey,
} from './game/engine';
import type { CombatHudSnapshot, EncounterConfig } from './game/combat';
import type { BiomeKey } from './game/battlefield';
import { soundFX } from './game/audio';
import {
  AccountView,
  AdminView,
  BattlefieldHud,
  BestEquipModal,
  CollectionAchievementsView,
  CombatStatsPanel,
  DungeonsView,
  EncounterOutcomeModal,
  FormationModal,
  GameContainer,
  HeroDetailsModal,
  HeroSquadBar,
  HeroesPreviewView,
  InventoryView,
  ForgeView,
  LoadingScreen,
  MainMenu,
  ModuleOverviewView,
  NavigationShell,
  OfflineRewardModal,
  PetsView,
  SettingsView,
  SpriteLabView,
  StoryQuestsView,
  TowerView,
  WorldMapView,
  FriendsView,
  GuildsView,
  ChatView,
  RankingView,
  MarketplaceView,
  WorldBossView,
  ShopView,
  GlobalEventsView,
  SeasonsView,
} from './ui';

const DEFAULT_FORMATION = STARTER_HERO_REGISTRY.slice(0, 5).map((h) => h.id);

const INITIAL_HUD: CombatHudSnapshot = {
  stage: 1,
  wave: 1,
  totalWaves: 3,
  defeatedInWave: 0,
  totalInWave: 3,
  waveTransition: false,
  encounterMode: 'campaign',
  boss: null,
  alliesAlive: 5,
  alliesTotal: 5,
  dpsEstimate: 0,
  heroes: STARTER_HERO_REGISTRY.slice(0, 5).map((h) => ({
    id: h.id,
    characterId: h.id,
    name: h.localeKey.split('_')[1]?.replace(/^./, (c) => c.toUpperCase()) ?? h.id,
    hp: h.baseStats.maxHp,
    maxHp: h.baseStats.maxHp,
    shield: 0,
    attack: h.baseStats.attack,
    defense: h.baseStats.defense,
    attackSpeed: h.baseStats.attackSpeed,
    critRate: h.baseStats.critRate,
    combatPower: Math.round(
      h.baseStats.maxHp * 0.45 +
        h.baseStats.attack * 6.5 +
        h.baseStats.defense * 4.2 +
        h.baseStats.attackSpeed * 85 +
        h.baseStats.critRate * 420,
    ),
    state: 'Idle',
    level: 1,
  })),
  stats: [],
  recentLogs: [],
};

interface LocalLoadedState {
  settings: GameSettings;
  formation: string[];
  activeBiome: BiomeKey;
  regionProgress: RegionProgressMap;
}

function loadInitialLocalState(): LocalLoadedState {
  const fallback: LocalLoadedState = {
    settings: DEFAULT_SETTINGS,
    formation: [...DEFAULT_FORMATION],
    activeBiome: 'ruined_village',
    regionProgress: { ...DEFAULT_REGION_PROGRESS },
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DatabaseEnvelope<Record<string, unknown>>>;
    const envelope: DatabaseEnvelope = {
      schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 0,
      engine: 'local',
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      payload: (parsed.payload as Record<string, unknown>) ?? { settings: {} },
    };
    const { envelope: migrated } = runPendingMigrations(envelope, CURRENT_SCHEMA_VERSION);
    const savedSettings = (migrated.payload.settings ?? {}) as Partial<GameSettings>;
    const mergedSettings: GameSettings = { ...DEFAULT_SETTINGS, ...savedSettings };

    const candidateCore = {
      language: mergedSettings.locale,
      settings: {
        audioEnabled: mergedSettings.audioEnabled,
        scanlinesEnabled: mergedSettings.scanlinesEnabled,
        reducedMotion: mergedSettings.reducedMotion,
        fxIntensity: mergedSettings.fxIntensity,
        battleSpeed: mergedSettings.battleSpeed,
      },
      formation: migrated.payload.formation ?? fallback.formation,
      activeBiome: migrated.payload.activeBiome ?? fallback.activeBiome,
      regionProgress: migrated.payload.regionProgress ?? fallback.regionProgress,
    };
    const validated = validateCoreSaveData(candidateCore);
    if (!validated.valid) {
      return { ...fallback, settings: mergedSettings };
    }
    const formation = (validated.data.formation || []).map((id, idx) =>
      getHeroById(id) ? id : DEFAULT_FORMATION[idx] ?? DEFAULT_FORMATION[0],
    );
    return {
      settings: { ...validated.data.settings, locale: validated.data.language },
      formation,
      activeBiome: validated.data.activeBiome,
      regionProgress: validated.data.regionProgress,
    };
  } catch {
    return fallback;
  }
}

function persistLocalState(state: LocalLoadedState): void {
  if (typeof window === 'undefined') return;
  const envelope: DatabaseEnvelope<LocalLoadedState> = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    engine: 'local',
    updatedAt: new Date().toISOString(),
    payload: state,
  };
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function OfflineRewardHost({ reducedMotion }: { reducedMotion: boolean }) {
  const {
    pendingOfflineReward,
    isClaimingOffline,
    offlineClaimError,
    serverClockVerified,
    claimOfflineReward,
    dismissOfflineReward,
  } = useIdle();

  if (!pendingOfflineReward) return null;

  return (
    <OfflineRewardModal
      summary={pendingOfflineReward}
      reducedMotion={reducedMotion}
      isClaiming={isClaimingOffline}
      serverClockVerified={serverClockVerified}
      claimError={offlineClaimError}
      onClaim={claimOfflineReward}
      onDismiss={dismissOfflineReward}
    />
  );
}

function ArenaOutcomeHost() {
  const { lastOutcome, dismissOutcome } = useWorld();
  if (!lastOutcome) return null;
  return <EncounterOutcomeModal outcome={lastOutcome} onClose={dismissOutcome} />;
}

function AppContent({
  settings,
  setSettings,
  initialLocal,
}: {
  settings: GameSettings;
  setSettings: Dispatch<SetStateAction<GameSettings>>;
  initialLocal: LocalLoadedState;
}) {
  const { user, saveLanguage } = useAuth();
  const [screen, setScreen] = useState<AppScreen>('loading');
  const [activeSection, setActiveSection] = useState<NavSection>('battlefield');
  const [loadingProgress, setLoadingProgress] = useState<number>(8);
  const [loadingStep, setLoadingStep] = useState<LoadingStepKey>('loadingStepInit');
  const [activeBiome, setActiveBiome] = useState<BiomeKey>(initialLocal.activeBiome);
  const [paused, setPaused] = useState<boolean>(false);
  const [showCombatPanel, setShowCombatPanel] = useState<boolean>(false);
  const [heroBarCollapsed, setHeroBarCollapsed] = useState<boolean>(false);
  const [formationOrder, setFormationOrder] = useState<string[]>(initialLocal.formation);
  const [regionProgress, setRegionProgress] = useState<RegionProgressMap>(initialLocal.regionProgress);
  const [selectedHero, setSelectedHero] = useState<{ characterId: string; focusEquip: boolean } | null>(null);
  const [showFormation, setShowFormation] = useState<boolean>(false);
  const [showBestEquip, setShowBestEquip] = useState<boolean>(false);
  const [hud, setHud] = useState<CombatHudSnapshot>(INITIAL_HUD);
  const settingsRef = useRef<GameSettings>(settings);
  const activeBiomeRef = useRef<BiomeKey>(activeBiome);

  useEffect(() => {
    activeBiomeRef.current = activeBiome;
  }, [activeBiome]);

  useEffect(() => {
    settingsRef.current = settings;
    persistLocalState({
      settings,
      formation: formationOrder,
      activeBiome,
      regionProgress,
    });
    soundFX.setEnabled(settings.audioEnabled);
    gameEngine.setFxSettings(settings.fxIntensity, settings.reducedMotion);
    gameEngine.setSpeed(settings.battleSpeed);
  }, [settings, formationOrder, activeBiome, regionProgress]);

  useEffect(() => {
    const offProgress = gameEventBus.on('boot:progress', ({ progress, stepKey }) => {
      setLoadingProgress(progress);
      setLoadingStep(stepKey);
    });
    const offComplete = gameEventBus.on('boot:complete', () => {
      setLoadingProgress(100);
      setLoadingStep('loadingStepReady');
      setScreen('menu');
    });
    const offSceneReady = gameEventBus.on('scene:ready', ({ biome }) => {
      setActiveBiome(biome);
      const latest = settingsRef.current;
      gameEngine.setFxSettings(latest.fxIntensity, latest.reducedMotion);
      gameEngine.setSpeed(latest.battleSpeed);
    });
    const offHud = gameEventBus.on('battle:hud', (snapshot) => {
      setHud(snapshot);
      if (snapshot.encounterMode !== 'campaign' && snapshot.encounterMode !== 'region_stage') {
        return;
      }
      const biome = activeBiomeRef.current;
      const safeStage = Math.max(1, Math.min(9999, Math.floor(snapshot.stage)));
      const safeWave = Math.max(1, Math.min(3, Math.floor(snapshot.wave)));
      setRegionProgress((prev) => {
        const cur = prev[biome];
        if (
          cur &&
          (cur.highestStage > safeStage ||
            (cur.highestStage === safeStage && cur.highestWave >= safeWave))
        ) {
          return prev;
        }
        return mergeRegionProgress(prev, {
          [biome]: { unlocked: true, highestStage: safeStage, highestWave: safeWave },
        });
      });
    });

    return () => {
      offProgress();
      offComplete();
      offSceneReady();
      offHud();
    };
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [screen, activeSection, heroBarCollapsed]);

  const updateSettings = useCallback((partial: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleChangeLocale = useCallback(
    (locale: SupportedLocale) => {
      updateSettings({ locale });
      if (user) {
        void saveLanguage(locale).catch(() => {
          // Non-fatal: local preference is already updated
        });
      }
    },
    [updateSettings, user, saveLanguage],
  );

  const handleResetDefaults = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const handleSelectBiome = useCallback((biome: BiomeKey) => {
    setActiveBiome(biome);
    gameEngine.setBiome(biome);
  }, []);

  const handleTogglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      gameEngine.setPaused(next);
      return next;
    });
  }, []);

  const handleCycleSpeed = useCallback(() => {
    setSettings((prev) => {
      const nextSpeed: BattleSpeed = prev.battleSpeed === 1 ? 2 : prev.battleSpeed === 2 ? 3 : 1;
      gameEngine.setSpeed(nextSpeed);
      return { ...prev, battleSpeed: nextSpeed };
    });
  }, []);

  const handleNextWave = useCallback(() => {
    gameEngine.nextWave();
  }, []);

  const handleResetScene = useCallback(() => {
    setPaused(false);
    gameEngine.setPaused(false);
    gameEngine.resetScene();
  }, []);

  const handleMoveFormationSlot = useCallback((fromIdx: number, toIdx: number) => {
    setFormationOrder((prev) => {
      if (toIdx < 0 || toIdx >= prev.length || fromIdx === toIdx) return prev;
      const next = prev.slice();
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  const handleOpenAppSection = useCallback((section: NavSection) => {
    setActiveSection(section);
    setScreen('app');
  }, []);

  const handleLaunchArenaEncounter = useCallback((config: EncounterConfig) => {
    const biome = config.biomeKey as BiomeKey;
    setActiveBiome(biome);
    setPaused(false);
    gameEngine.setPaused(false);
    gameEngine.launchEncounter(config);
    setActiveSection('battlefield');
    setScreen('app');
  }, []);

  const handleExitArenaEncounter = useCallback(() => {
    setPaused(false);
    gameEngine.setPaused(false);
    gameEngine.launchEncounter(null);
  }, []);

  const squadPower = useMemo(
    () => hud.heroes.reduce((sum, h) => sum + h.combatPower, 0),
    [hud.heroes],
  );

  const activeHeroDetail = useMemo(
    () =>
      selectedHero
        ? hud.heroes.find((h) => h.characterId === selectedHero.characterId) ?? null
        : null,
    [selectedHero, hud.heroes],
  );

  const showCanvasBackdrop = screen === 'loading' || screen === 'menu';
  const showCanvasInBattlefield = screen === 'app' && activeSection === 'battlefield';

  const bottomDockClass = heroBarCollapsed ? 'h-11' : 'h-[164px] sm:h-[158px]';
  const canvasBottomClass = heroBarCollapsed ? 'bottom-11' : 'bottom-[164px] sm:bottom-[158px]';

  const containerClassName = showCanvasBackdrop
    ? 'fixed inset-0 z-0 w-screen h-screen'
    : showCanvasInBattlefield
      ? `fixed top-14 left-0 lg:left-52 right-0 ${canvasBottomClass} z-10 border-b-2 border-[#2f2250]`
      : 'fixed inset-0 -z-20 opacity-0 pointer-events-none';

  const coreSaveData = useMemo<CoreSaveData>(
    () => ({
      language: settings.locale,
      settings: {
        audioEnabled: settings.audioEnabled,
        scanlinesEnabled: settings.scanlinesEnabled,
        reducedMotion: settings.reducedMotion,
        fxIntensity: settings.fxIntensity,
        battleSpeed: settings.battleSpeed,
      },
      formation: formationOrder,
      activeBiome,
      regionProgress,
    }),
    [settings, formationOrder, activeBiome, regionProgress],
  );

  const handleRestoreCloudData = useCallback(
    (data: CoreSaveData) => {
      setSettings({
        locale: data.language,
        audioEnabled: data.settings.audioEnabled,
        scanlinesEnabled: data.settings.scanlinesEnabled,
        reducedMotion: data.settings.reducedMotion,
        fxIntensity: data.settings.fxIntensity,
        battleSpeed: data.settings.battleSpeed,
      });
      setFormationOrder(data.formation);
      setActiveBiome(data.activeBiome);
      setRegionProgress((prev) => mergeRegionProgress(prev, data.regionProgress));
      gameEngine.setBiome(data.activeBiome);
    },
    [setSettings],
  );

  return (
    <SaveProvider currentData={coreSaveData} onRestoreCloudData={handleRestoreCloudData}>
      <ProgressionProvider>
        <I18nProvider locale={settings.locale} onChangeLocale={handleChangeLocale}>
      <GameContainer
        scanlinesEnabled={settings.scanlinesEnabled}
        className={containerClassName}
      />

      {/* Live HUD overlay strictly positioned above the active fight area */}
      {showCanvasInBattlefield && (
        <div className="fixed top-14 left-0 lg:left-52 right-0 z-20 pointer-events-none">
          <BattlefieldHud hud={hud} paused={paused} />
        </div>
      )}

      {/* Optional toggleable Combat Stats & Log drawer */}
      {showCanvasInBattlefield && showCombatPanel && (
        <div
          className={`fixed top-32 sm:top-28 right-3 sm:right-5 ${
            heroBarCollapsed ? 'bottom-14' : 'bottom-[174px] sm:bottom-[168px]'
          } z-30 flex flex-col justify-start pointer-events-auto`}
        >
          <CombatStatsPanel hud={hud} onClose={() => setShowCombatPanel(false)} />
        </div>
      )}

      {screen === 'loading' && (
        <LoadingScreen
          progress={loadingProgress}
          stepKey={loadingStep}
          onEnterNow={() => setScreen('menu')}
        />
      )}

      {screen === 'menu' && (
        <MainMenu
          onPlay={() => handleOpenAppSection('battlefield')}
          onOpenHeroes={() => handleOpenAppSection('heroes')}
          onOpenSettings={() => handleOpenAppSection('settings')}
        />
      )}

      {screen === 'app' && (
        <NavigationShell
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          onReturnToMenu={() => setScreen('menu')}
          squadPower={squadPower}
          activeStage={hud.stage}
          activeWave={hud.wave}
        >
          {activeSection === 'battlefield' ? (
            <div className={`fixed left-0 lg:left-52 right-0 bottom-0 ${bottomDockClass} z-20`}>
              <HeroSquadBar
                heroes={hud.heroes}
                formationOrder={formationOrder}
                activeBiome={activeBiome}
                paused={paused}
                speed={settings.battleSpeed}
                showCombatPanel={showCombatPanel}
                collapsed={heroBarCollapsed}
                encounterMode={hud.encounterMode}
                onToggleCollapsed={() => setHeroBarCollapsed((prev) => !prev)}
                onSelectBiome={handleSelectBiome}
                onTogglePause={handleTogglePause}
                onCycleSpeed={handleCycleSpeed}
                onNextWave={handleNextWave}
                onResetScene={handleResetScene}
                onExitEncounter={handleExitArenaEncounter}
                onToggleCombatPanel={() => setShowCombatPanel((prev) => !prev)}
                onOpenFormation={() => setShowFormation(true)}
                onOpenBestEquip={() => setShowBestEquip(true)}
                onSelectHero={(characterId, focusEquip = false) =>
                  setSelectedHero({ characterId, focusEquip })
                }
              />
            </div>
          ) : activeSection === 'exploration' ? (
            <WorldMapView
              squadPower={squadPower}
              onLaunchArenaEncounter={handleLaunchArenaEncounter}
            />
          ) : activeSection === 'quests' ? (
            <StoryQuestsView
              onOpenWorldMap={() => setActiveSection('exploration')}
              onOpenTower={() => setActiveSection('tower')}
            />
          ) : activeSection === 'collection' ? (
            <CollectionAchievementsView />
          ) : activeSection === 'pets' ? (
            <PetsView />
          ) : activeSection === 'dungeons' ? (
            <DungeonsView
              squadPower={squadPower}
              onLaunchArenaEncounter={handleLaunchArenaEncounter}
            />
          ) : activeSection === 'tower' ? (
            <TowerView
              squadPower={squadPower}
              onLaunchArenaEncounter={handleLaunchArenaEncounter}
            />
          ) : activeSection === 'boss' ? (
            <WorldBossView />
          ) : activeSection === 'events' ? (
            <GlobalEventsView />
          ) : activeSection === 'shop' ? (
            <ShopView />
          ) : activeSection === 'abyss' ? (
            <SeasonsView />
          ) : activeSection === 'friends' ? (
            <FriendsView />
          ) : activeSection === 'guilds' ? (
            <GuildsView />
          ) : activeSection === 'chat' ? (
            <ChatView />
          ) : activeSection === 'ranking' ? (
            <RankingView />
          ) : activeSection === 'marketplace' ? (
            <MarketplaceView />
          ) : activeSection === 'heroes' ? (
            <HeroesPreviewView />
          ) : activeSection === 'inventory' ? (
            <InventoryView />
          ) : activeSection === 'forge' ? (
            <ForgeView />
          ) : activeSection === 'account' ? (
            <AccountView
              onContinueAsGuest={() => setActiveSection('battlefield')}
              activeBiome={activeBiome}
              formation={formationOrder}
              regionProgress={regionProgress}
            />
          ) : activeSection === 'settings' ? (
            <SettingsView
              settings={settings}
              onUpdateSettings={updateSettings}
              onResetDefaults={handleResetDefaults}
            />
          ) : activeSection === 'sprite_lab' ? (
            <SpriteLabView />
          ) : activeSection === 'admin' ? (
            <AdminView />
          ) : (
            <ModuleOverviewView
              section={activeSection}
              onGoToBattlefield={() => setActiveSection('battlefield')}
            />
          )}
        </NavigationShell>
      )}

      {showCanvasInBattlefield && <ArenaOutcomeHost />}

      {/* Real Interactive Modals */}
      {activeHeroDetail && (
        <HeroDetailsModal
          hero={activeHeroDetail}
          focusEquip={selectedHero?.focusEquip}
          onClose={() => setSelectedHero(null)}
          onOpenInventory={() => {
            setSelectedHero(null);
            setActiveSection('inventory');
          }}
        />
      )}

      {showFormation && (
        <FormationModal
          heroes={hud.heroes}
          formationOrder={formationOrder}
          onMoveSlot={handleMoveFormationSlot}
          onClose={() => setShowFormation(false)}
        />
      )}

      {showBestEquip && (
        <BestEquipModal
          onClose={() => setShowBestEquip(false)}
          onOpenInventory={() => {
            setShowBestEquip(false);
            setActiveSection('inventory');
          }}
        />
      )}

      <OfflineRewardHost reducedMotion={settings.reducedMotion} />
    </I18nProvider>
      </ProgressionProvider>
    </SaveProvider>
  );
}

export default function App() {
  const [initialLocal] = useState<LocalLoadedState>(() => loadInitialLocalState());
  const [settings, setSettings] = useState<GameSettings>(() => initialLocal.settings);

  const handleAccountLanguageLoaded = useCallback((locale: SupportedLocale) => {
    setSettings((prev) => (prev.locale === locale ? prev : { ...prev, locale }));
  }, []);

  return (
    <AuthProvider onAccountLanguageLoaded={handleAccountLanguageLoaded}>
      <IdleProvider>
        <InventoryProvider>
          <ForgeProvider>
            <WorldProvider>
                <AppContent settings={settings} setSettings={setSettings} initialLocal={initialLocal} />
            </WorldProvider>
          </ForgeProvider>
        </InventoryProvider>
      </IdleProvider>
    </AuthProvider>
  );
}

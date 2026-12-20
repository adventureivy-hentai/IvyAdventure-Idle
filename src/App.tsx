import { useCallback, useEffect, useRef, useState } from 'react';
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
import { I18nProvider } from './modules/localization';
import {
  gameEngine,
  gameEventBus,
  type BattleHudSnapshot,
  type LoadingStepKey,
} from './game/engine';
import type { BiomeKey } from './game/battlefield';
import { soundFX } from './game/audio';
import {
  AdminView,
  BattlefieldControls,
  BattlefieldHud,
  GameContainer,
  HeroesPreviewView,
  LoadingScreen,
  MainMenu,
  ModuleOverviewView,
  NavigationShell,
  SettingsView,
  SpriteLabView,
} from './ui';

const INITIAL_HUD: BattleHudSnapshot = {
  stage: 1,
  wave: 1,
  totalWaves: 3,
  defeatedInWave: 0,
  totalInWave: 3,
  waveTransition: false,
  boss: null,
};

function loadInitialSettings(): GameSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DatabaseEnvelope<{ settings?: Partial<GameSettings> }>>;
    const envelope: DatabaseEnvelope = {
      schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 0,
      engine: 'local',
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      payload: (parsed.payload as Record<string, unknown>) ?? { settings: {} },
    };
    const { envelope: migrated } = runPendingMigrations(envelope, CURRENT_SCHEMA_VERSION);
    const saved = (migrated.payload.settings ?? {}) as Partial<GameSettings>;
    return { ...DEFAULT_SETTINGS, ...saved };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function persistSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  const envelope: DatabaseEnvelope<{ settings: GameSettings }> = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    engine: 'local',
    updatedAt: new Date().toISOString(),
    payload: { settings },
  };
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadInitialSettings());
  const [screen, setScreen] = useState<AppScreen>('loading');
  const [activeSection, setActiveSection] = useState<NavSection>('battlefield');
  const [loadingProgress, setLoadingProgress] = useState<number>(8);
  const [loadingStep, setLoadingStep] = useState<LoadingStepKey>('loadingStepInit');
  const [activeBiome, setActiveBiome] = useState<BiomeKey>('ruined_village');
  const [paused, setPaused] = useState<boolean>(false);
  const [hud, setHud] = useState<BattleHudSnapshot>(INITIAL_HUD);
  const settingsRef = useRef<GameSettings>(settings);

  useEffect(() => {
    settingsRef.current = settings;
    persistSettings(settings);
    soundFX.setEnabled(settings.audioEnabled);
    gameEngine.setFxSettings(settings.fxIntensity, settings.reducedMotion);
    gameEngine.setSpeed(settings.battleSpeed);
  }, [settings]);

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
  }, [screen, activeSection]);

  const updateSettings = useCallback((partial: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleChangeLocale = useCallback(
    (locale: SupportedLocale) => {
      updateSettings({ locale });
    },
    [updateSettings],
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

  const handleOpenAppSection = useCallback((section: NavSection) => {
    setActiveSection(section);
    setScreen('app');
  }, []);

  const showCanvasBackdrop = screen === 'loading' || screen === 'menu';
  const showCanvasInBattlefield = screen === 'app' && activeSection === 'battlefield';

  const containerClassName = showCanvasBackdrop
    ? 'fixed inset-0 z-0 w-screen h-screen'
    : showCanvasInBattlefield
      ? 'fixed top-14 left-0 lg:left-52 right-0 bottom-44 sm:bottom-36 z-10 border-b-2 border-[#2f2250]'
      : 'fixed inset-0 -z-20 opacity-0 pointer-events-none';

  return (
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
        >
          {activeSection === 'battlefield' ? (
            <div className="fixed left-0 lg:left-52 right-0 bottom-0 h-44 sm:h-36 z-20 overflow-y-auto border-t-2 border-[#2f2250] bg-[#0f0a1d] px-4 py-3 sm:px-6">
              <div className="mx-auto max-w-6xl">
                <BattlefieldControls
                  activeBiome={activeBiome}
                  paused={paused}
                  speed={settings.battleSpeed}
                  onSelectBiome={handleSelectBiome}
                  onTogglePause={handleTogglePause}
                  onCycleSpeed={handleCycleSpeed}
                  onNextWave={handleNextWave}
                  onResetScene={handleResetScene}
                />
              </div>
            </div>
          ) : activeSection === 'heroes' ? (
            <HeroesPreviewView />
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
    </I18nProvider>
  );
}

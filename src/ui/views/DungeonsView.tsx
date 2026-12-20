import { useEffect, useState } from 'react';
import { Clock, History, KeyRound, Lock, Play, Skull, Swords, Zap } from 'lucide-react';
import type { EncounterConfig } from '../../game/combat';
import { soundFX } from '../../game/audio';
import { getBossById } from '../../game/bosses';
import { getItemDefinition } from '../../modules/inventory';
import {
  DUNGEON_CATALOG,
  DUNGEON_MAX_DAILY_KEYS,
  canEnterDungeon,
  getMsUntilNextUtcReset,
} from '../../modules/dungeons';
import { translateEntityName, translateItemName, useI18n } from '../../modules/localization';
import { useWorld, type DungeonDifficulty } from '../../modules/world';
import { PixelSpritePortrait } from '../components/PixelSpritePortrait';
import { EncounterOutcomeModal } from '../components/EncounterOutcomeModal';

interface DungeonsViewProps {
  squadPower: number;
  onLaunchArenaEncounter: (config: EncounterConfig) => void;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DungeonsView({ squadPower, onLaunchArenaEncounter }: DungeonsViewProps) {
  const { dict, locale, formatNumber, formatDate, t } = useI18n();
  const {
    worldState,
    lastOutcome,
    dismissOutcome,
    challengeDungeonQuick,
    prepareDungeonArenaEncounter,
  } = useWorld();

  const [selectedDungeonId, setSelectedDungeonId] = useState<string>(DUNGEON_CATALOG[0].id);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DungeonDifficulty>('normal');
  const [resetCountdownMs, setResetCountdownMs] = useState<number>(() => getMsUntilNextUtcReset());
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setResetCountdownMs(getMsUntilNextUtcReset());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const selectedDungeon =
    DUNGEON_CATALOG.find((d) => d.id === selectedDungeonId) ?? DUNGEON_CATALOG[0];
  const selectedSpec =
    selectedDungeon.difficulties.find((d) => d.difficulty === selectedDifficulty) ??
    selectedDungeon.difficulties[0];

  const entryCheck = canEnterDungeon(selectedDungeon, selectedDifficulty, worldState);
  const remainingKeys = worldState.dungeonKeys[selectedDungeon.id] ?? DUNGEON_MAX_DAILY_KEYS;
  const bossDef = getBossById(selectedDungeon.bossId);

  const renderEntryReason = () => {
    if (entryCheck.allowed) return null;
    if (entryCheck.reason === 'NO_KEYS_REMAINING') {
      return dict.dungeonsUi.errors.noKeys;
    }
    if (entryCheck.reason === 'PREVIOUS_DIFFICULTY_REQUIRED' && entryCheck.requiredDifficulty) {
      return t('dungeonsUi.errors.previousDifficulty', {
        difficulty: dict.dungeonsUi.difficulties[entryCheck.requiredDifficulty],
      });
    }
    if (entryCheck.reason === 'REGION_STAGE_REQUIRED') {
      return t('dungeonsUi.errors.regionStages', {
        count: entryCheck.requiredRegionStageSum ?? 1,
      });
    }
    return dict.errors.generic;
  };

  const handleQuickRun = () => {
    soundFX.playUiClick();
    setErrorBanner(null);
    const res = challengeDungeonQuick(selectedDungeon.id, selectedDifficulty);
    if (!res.ok) {
      setErrorBanner(renderEntryReason() ?? dict.errors.generic);
    }
  };

  const handleArenaRun = () => {
    soundFX.playUiClick();
    setErrorBanner(null);
    const res = prepareDungeonArenaEncounter(selectedDungeon.id, selectedDifficulty);
    if (!res.ok) {
      setErrorBanner(renderEntryReason() ?? dict.errors.generic);
      return;
    }
    onLaunchArenaEncounter(res.config);
  };

  return (
    <div className="space-y-5">
      {/* Header + Daily UTC Reset Banner */}
      <div className="pixel-panel p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Skull className="w-5 h-5 text-[#f472b6]" />
            <h1
              className="text-base sm:text-lg text-[#f1ecf9]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.dungeonsUi.heading}
            </h1>
          </div>
          <p className="mt-1 text-xs text-[#b9add0]">{dict.dungeonsUi.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs shrink-0">
          <div className="flex items-center gap-1.5 border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-1.5">
            <Clock className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span className="text-[#82739d]">{dict.dungeonsUi.dailyResetLabel}:</span>
            <span className="font-mono tabular-nums text-[#f1ecf9]">
              {formatCountdown(resetCountdownMs)}
            </span>
          </div>
          <div className="border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-1.5">
            <span className="text-[#82739d]">{dict.topbar.squadPowerLabel}: </span>
            <span className="font-mono tabular-nums text-[#38bdf8]">{formatNumber(squadPower)}</span>
          </div>
        </div>
      </div>

      {/* 6 Dungeons Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {DUNGEON_CATALOG.map((dungeon) => {
          const keys = worldState.dungeonKeys[dungeon.id] ?? dungeon.dailyAttempts;
          const isSelected = dungeon.id === selectedDungeon.id;
          const bestDiff = worldState.dungeonHighestDifficulty[dungeon.id];
          const text = dict.dungeonsUi.items[dungeon.localeKey];

          return (
            <button
              key={dungeon.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setSelectedDungeonId(dungeon.id);
                setErrorBanner(null);
              }}
              className={`text-left border-2 p-3 transition-colors cursor-pointer space-y-2 ${
                isSelected
                  ? 'bg-[#241942] border-[#f5c451]'
                  : 'bg-[#150e27] border-[#4e3882] hover:border-[#f472b6]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div
                    className="text-xs sm:text-sm text-[#f1ecf9] truncate"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {text.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#b9add0] line-clamp-1">{text.focus}</div>
                </div>
                <div className="flex items-center gap-1 border border-[#4e3882] bg-[#090612] px-1.5 py-0.5 text-[10px] font-mono tabular-nums shrink-0">
                  <KeyRound className="w-3 h-3" style={{ color: dungeon.accentHex }} />
                  <span className={keys > 0 ? 'text-[#f1ecf9]' : 'text-[#fb7185]'}>
                    {keys}/{dungeon.dailyAttempts}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#82739d]">
                <span>{dict.battlefield.biomes[dungeon.biomeKey]}</span>
                <span className="font-mono tabular-nums text-[#f5c451]">
                  {bestDiff ? dict.dungeonsUi.difficulties[bestDiff] : dict.dungeonsUi.notClearedYet}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Dungeon Details + Difficulty Tabs + Completion History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 pixel-panel p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2f2250] pb-3">
            <div>
              <h2
                className="text-sm sm:text-base text-[#f1ecf9]"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {dict.dungeonsUi.items[selectedDungeon.localeKey].name}
              </h2>
              <p className="mt-1 text-xs text-[#b9add0]">
                {dict.dungeonsUi.items[selectedDungeon.localeKey].description}
              </p>
            </div>
            <div className="flex items-center gap-1.5 border-2 border-[#2f2250] bg-[#0f0a1d] px-2.5 py-1 text-xs font-mono tabular-nums">
              <KeyRound className="w-3.5 h-3.5 text-[#f5c451]" />
              <span>
                {t('dungeonsUi.keysRemaining', {
                  remaining: remainingKeys,
                  max: selectedDungeon.dailyAttempts,
                })}
              </span>
            </div>
          </div>

          {/* 4 Difficulty Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {selectedDungeon.difficulties.map((diffSpec) => {
              const gate = canEnterDungeon(selectedDungeon, diffSpec.difficulty, worldState);
              const active = diffSpec.difficulty === selectedDifficulty;
              return (
                <button
                  key={diffSpec.difficulty}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setSelectedDifficulty(diffSpec.difficulty);
                    setErrorBanner(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 border-2 text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#241942] border-[#38bdf8] text-white'
                      : 'bg-[#150e27] border-[#2f2250] text-[#b9add0] hover:border-[#9b5de5]'
                  }`}
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {!gate.allowed && <Lock className="w-3 h-3 text-[#82739d] shrink-0" />}
                  <span>{dict.dungeonsUi.difficulties[diffSpec.difficulty]}</span>
                </button>
              );
            })}
          </div>

          {/* Boss + Difficulty Stats + Rewards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {bossDef && (
              <div className="flex items-center gap-3 border-2 border-[#2f2250] bg-[#0f0a1d] p-3">
                <PixelSpritePortrait
                  characterId={bossDef.id}
                  ariaLabel={translateEntityName(bossDef.id, bossDef.name, locale)}
                  className="w-12 h-12 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[10px] text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
                    {dict.dungeonsUi.bossEncounterLabel}
                  </div>
                  <div className="text-xs text-[#f1ecf9] truncate mt-0.5">
                    {translateEntityName(bossDef.id, bossDef.name, locale)}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#38bdf8] mt-0.5">
                    {dict.worldUi.recommendedPowerLabel}: {formatNumber(selectedSpec.recommendedPower)}
                  </div>
                </div>
              </div>
            )}

            <div className="border-2 border-[#2f2250] bg-[#0f0a1d] p-3 space-y-1.5 text-xs">
              <div className="text-[10px] text-[#f5c451]" style={{ fontFamily: 'var(--font-pixel)' }}>
                {dict.dungeonsUi.rewardsLabel}
              </div>
              <div className="font-mono tabular-nums text-[#f1ecf9]">
                +{formatNumber(selectedSpec.goldReward)} {dict.topbar.goldLabel} · +
                {formatNumber(selectedSpec.xpReward)} {dict.idle.xpLabel} · +
                {formatNumber(selectedSpec.gemsReward)} {dict.topbar.gemsLabel}
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {selectedSpec.itemGrants.map((grant) => {
                  const def = getItemDefinition(grant.itemId);
                  return (
                    <span
                      key={grant.itemId}
                      className="border border-[#4e3882] bg-[#150e27] px-1.5 py-0.5 text-[11px] text-[#e2d9f3]"
                    >
                      {def ? translateItemName(def.id, def.localeKey, locale) : grant.itemId} x
                      {grant.quantity}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {(!entryCheck.allowed || errorBanner) && (
            <div className="flex items-center gap-2 border-2 border-[#f43f5e]/60 bg-[#240a16] px-3 py-2 text-xs text-[#fda4af]">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{errorBanner ?? renderEntryReason()}</span>
            </div>
          )}

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!entryCheck.allowed}
              onClick={handleArenaRun}
              className={`pixel-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs ${
                entryCheck.allowed ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'
              }`}
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              <Play className="w-3.5 h-3.5" />
              <span>{dict.worldUi.enterBattlefieldCta}</span>
            </button>

            <button
              type="button"
              disabled={!entryCheck.allowed}
              onClick={handleQuickRun}
              className={`pixel-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs ${
                entryCheck.allowed ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'
              }`}
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              <Zap className="w-3.5 h-3.5 text-[#f5c451]" />
              <span>{dict.dungeonsUi.challengeNowCta}</span>
            </button>
          </div>
        </div>

        {/* Completion History */}
        <div className="lg:col-span-5 pixel-panel p-4 space-y-3">
          <div className="flex items-center gap-2 border-b-2 border-[#2f2250] pb-2">
            <History className="w-4 h-4 text-[#38bdf8]" />
            <h2 className="text-xs sm:text-sm text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
              {dict.dungeonsUi.historyTitle}
            </h2>
          </div>

          {worldState.dungeonHistory.length === 0 ? (
            <div className="border-2 border-[#2f2250] bg-[#0f0a1d] p-4 text-xs text-[#82739d] flex items-center gap-2">
              <Swords className="w-4 h-4 shrink-0" />
              <span>{dict.dungeonsUi.noHistory}</span>
            </div>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {worldState.dungeonHistory.map((rec) => {
                const dDef = DUNGEON_CATALOG.find((d) => d.id === rec.dungeonId);
                return (
                  <div
                    key={rec.id}
                    className="border-2 border-[#2f2250] bg-[#0f0a1d] p-2.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#f1ecf9] truncate">
                        {dDef ? dict.dungeonsUi.items[dDef.localeKey].name : rec.dungeonId} ·{' '}
                        {dict.dungeonsUi.difficulties[rec.difficulty]}
                      </span>
                      <span
                        className={`font-mono text-[10px] ${
                          rec.victory ? 'text-[#4ade80]' : 'text-[#fb7185]'
                        }`}
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {rec.victory ? dict.worldUi.victoryBanner : dict.worldUi.defeatBanner}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#b9add0]">
                      <span>
                        +{formatNumber(rec.goldEarned)} G · +{formatNumber(rec.xpEarned)} XP · +
                        {formatNumber(rec.gemsEarned)} {dict.topbar.gemsLabel}
                      </span>
                      <span className="text-[#82739d]">
                        {formatDate(rec.completedAtIso, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {lastOutcome && lastOutcome.mode === 'dungeon' && (
        <EncounterOutcomeModal outcome={lastOutcome} onClose={dismissOutcome} />
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Check, Compass, Lock, Play, Shield, Skull, Sparkles, Swords, Zap } from 'lucide-react';
import type { EncounterConfig } from '../../game/combat';
import { soundFX } from '../../game/audio';
import { getBossById } from '../../game/bosses';
import { getMonsterById } from '../../game/monsters';
import { getItemDefinition } from '../../modules/inventory';
import { translateEntityName, translateItemName, useI18n } from '../../modules/localization';
import {
  REGION_CATALOG,
  isRegionStageUnlocked,
  isRegionUnlocked,
  useWorld,
} from '../../modules/world';
import { PixelSpritePortrait } from '../components/PixelSpritePortrait';
import { EncounterOutcomeModal } from '../components/EncounterOutcomeModal';

interface WorldMapViewProps {
  squadPower: number;
  onLaunchArenaEncounter: (config: EncounterConfig) => void;
}

export function WorldMapView({ squadPower, onLaunchArenaEncounter }: WorldMapViewProps) {
  const { dict, locale, formatNumber, t } = useI18n();
  const {
    worldState,
    lastOutcome,
    dismissOutcome,
    challengeRegionStageQuick,
    prepareRegionArenaEncounter,
  } = useWorld();

  const [selectedRegionId, setSelectedRegionId] = useState<string>(REGION_CATALOG[0].id);
  const [selectedStageIdx, setSelectedStageIdx] = useState<number>(1);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectedRegion =
    REGION_CATALOG.find((r) => r.id === selectedRegionId) ?? REGION_CATALOG[0];

  const selectedStageDef =
    selectedRegion.stages.find((s) => s.stageIndex === selectedStageIdx) ??
    selectedRegion.stages[0];

  const regionUnlocked = isRegionUnlocked(selectedRegion, worldState.regionHighestStageCleared);
  const stageUnlocked = isRegionStageUnlocked(
    selectedRegion,
    selectedStageDef.stageIndex,
    worldState.regionHighestStageCleared,
  );
  const clearedInSelected = worldState.regionHighestStageCleared[selectedRegion.id] ?? 0;

  // Animated Pixel-Art World Map Backdrop Canvas
  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let tick = 0;

    const drawMap = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Night sky gradient bands in crisp pixel blocks
      const bands = ['#090612', '#120b24', '#181031', '#120d26'];
      const bandH = Math.ceil(h / bands.length);
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bandH, w, bandH);
      });

      // Twinkling stars
      for (let i = 0; i < 38; i++) {
        const sx = ((i * 73 + 19) % 308) + 6;
        const sy = ((i * 37 + 11) % 68) + 4;
        const pulse = Math.sin(tick * 0.05 + i) > 0.35 ? 1 : 0;
        ctx.fillStyle = i % 3 === 0 ? '#38bdf8' : i % 2 === 0 ? '#f472b6' : '#f1ecf9';
        ctx.fillRect(sx, sy, 1 + pulse, 1 + pulse);
      }

      // Region 1 Territory: Forgotten Forest (West Emerald Woods)
      ctx.fillStyle = '#0d2b1e';
      ctx.fillRect(10, 62, 108, 68);
      ctx.fillStyle = '#14532d';
      for (let x = 16; x < 110; x += 12) {
        const th = 14 + ((x * 7) % 10);
        ctx.fillRect(x, 86 - th, 8, th);
        ctx.fillStyle = '#166534';
        ctx.fillRect(x + 2, 82 - th, 4, 6);
        ctx.fillStyle = '#14532d';
      }

      // Region 2 Territory: Cursed Kingdom (Central Violet Citadel)
      ctx.fillStyle = '#251029';
      ctx.fillRect(112, 46, 102, 84);
      ctx.fillStyle = '#3b153c';
      ctx.fillRect(138, 36, 14, 34);
      ctx.fillRect(156, 26, 16, 44);
      ctx.fillRect(176, 38, 12, 32);
      ctx.fillStyle = '#e11d6b';
      ctx.fillRect(162, 34, 4, 6);
      ctx.fillRect(143, 44, 3, 5);

      // Region 3 Territory: Abyssal Fortress (East Obsidian Volcanic Bastion)
      ctx.fillStyle = '#1a0a16';
      ctx.fillRect(210, 24, 100, 106);
      ctx.fillStyle = '#2d1122';
      ctx.fillRect(236, 16, 18, 48);
      ctx.fillRect(262, 12, 22, 52);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(244, 64, 36, 4);
      ctx.fillRect(270, 22, 6, 12);

      // Horizon ground & mist strip
      ctx.fillStyle = '#0b0716';
      ctx.fillRect(0, 124, w, 16);
      ctx.fillStyle = '#2f2250';
      ctx.fillRect(0, 122, w, 2);

      // Glowing animated ley-line connecting the 3 regions
      const pts = REGION_CATALOG.map((r) => ({
        x: Math.round((r.mapPosition.xPct / 100) * w),
        y: Math.round((r.mapPosition.yPct / 100) * h),
        unlocked: isRegionUnlocked(r, worldState.regionHighestStageCleared),
      }));

      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const steps = 22;
        for (let s = 0; s <= steps; s++) {
          const tNorm = s / steps;
          const px = Math.round(a.x + (b.x - a.x) * tNorm);
          const py = Math.round(a.y + (b.y - a.y) * tNorm);
          const wave = Math.floor((tick * 0.25) % steps);
          const activeSeg = pts[i + 1].unlocked;
          if (s % 2 === 0) {
            ctx.fillStyle = activeSeg
              ? s === wave
                ? '#fde68a'
                : '#f472b6'
              : '#4e3882';
            ctx.fillRect(px - 1, py - 1, 2, 2);
          }
        }
      }

      // Drifting mist particles
      const driftOffset = prefersReduced ? 0 : Math.floor(tick * 0.4);
      ctx.fillStyle = 'rgba(155, 93, 229, 0.22)';
      for (let m = 0; m < 6; m++) {
        const mx = ((m * 58 + driftOffset) % (w + 30)) - 20;
        const my = 96 + (m % 3) * 10;
        ctx.fillRect(mx, my, 24, 3);
      }

      tick += 1;
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawMap);
      }
    };

    drawMap();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [worldState.regionHighestStageCleared]);

  const handleSelectRegion = (regionId: string) => {
    soundFX.playUiClick();
    setSelectedRegionId(regionId);
    const cleared = worldState.regionHighestStageCleared[regionId] ?? 0;
    const nextStage = Math.min(5, cleared + 1);
    setSelectedStageIdx(nextStage);
    setFeedbackError(null);
  };

  const handleQuickChallenge = () => {
    soundFX.playUiClick();
    setFeedbackError(null);
    const res = challengeRegionStageQuick(selectedRegion.id, selectedStageDef.stageIndex);
    if (!res.ok) {
      setFeedbackError(dict.worldUi.stageLockedError);
    }
  };

  const handleEnterBattlefield = () => {
    soundFX.playUiClick();
    setFeedbackError(null);
    const config = prepareRegionArenaEncounter(selectedRegion.id, selectedStageDef.stageIndex);
    if (!config) {
      setFeedbackError(dict.worldUi.stageLockedError);
      return;
    }
    onLaunchArenaEncounter(config);
  };

  const uniqueMatDef = getItemDefinition(selectedRegion.uniqueMaterialId);
  const bossDef = getBossById(selectedRegion.bossId);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="pixel-panel p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#4ade80]" />
            <h1
              className="text-base sm:text-lg text-[#f1ecf9] tracking-wide"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.worldUi.heading}
            </h1>
          </div>
          <p className="mt-1 text-xs text-[#b9add0]">{dict.worldUi.subtitle}</p>
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          <div className="border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-1.5">
            <span className="text-[#82739d]">{dict.topbar.squadPowerLabel}: </span>
            <span className="font-mono tabular-nums text-[#38bdf8]">{formatNumber(squadPower)}</span>
          </div>
        </div>
      </div>

      {/* Animated Pixel-Art Interactive World Map */}
      <div className="pixel-panel p-3 sm:p-4">
        <div className="relative w-full aspect-[16/7] min-h-[210px] border-2 border-[#4e3882] bg-[#090612] overflow-hidden">
          <canvas
            ref={mapCanvasRef}
            width={320}
            height={140}
            className="w-full h-full block"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Interactive Region Pins */}
          {REGION_CATALOG.map((region) => {
            const unlocked = isRegionUnlocked(region, worldState.regionHighestStageCleared);
            const cleared = worldState.regionHighestStageCleared[region.id] ?? 0;
            const isSelected = region.id === selectedRegion.id;
            const regionText = dict.worldUi.regions[region.localeKey];

            return (
              <button
                key={region.id}
                type="button"
                onClick={() => handleSelectRegion(region.id)}
                style={{
                  left: `${region.mapPosition.xPct}%`,
                  top: `${region.mapPosition.yPct}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 border-2 text-left transition-transform cursor-pointer ${
                  isSelected
                    ? 'scale-105 bg-[#241942] border-[#f5c451] z-20'
                    : unlocked
                      ? 'bg-[#0f0a1d]/95 border-[#4e3882] hover:border-[#f472b6] z-10'
                      : 'bg-[#090612]/90 border-[#2f2250] opacity-75 z-10'
                }`}
              >
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  {unlocked ? (
                    <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: region.accentHex }} />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#82739d] shrink-0" />
                  )}
                  <span
                    className="text-[10px] sm:text-xs text-[#f1ecf9]"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {regionText.name}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-[#b9add0]">
                  <span>
                    {cleared}/{region.stages.length}
                  </span>
                  <span style={{ color: region.accentHex }}>
                    {formatNumber(region.recommendedPower)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Region Detail & Stage Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Stages & Actions */}
        <div className="lg:col-span-7 pixel-panel p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#2f2250] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-block w-2.5 h-2.5 border border-white/40"
                  style={{ backgroundColor: selectedRegion.accentHex }}
                />
                <h2
                  className="text-sm sm:text-base text-[#f1ecf9]"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {dict.worldUi.regions[selectedRegion.localeKey].name}
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#b9add0]">
                {dict.worldUi.regions[selectedRegion.localeKey].description}
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums border-2 border-[#2f2250] bg-[#0f0a1d] px-2.5 py-1">
              {t('worldUi.clearedProgress', {
                cleared: clearedInSelected,
                total: selectedRegion.stages.length,
              })}
            </div>
          </div>

          {!regionUnlocked && selectedRegion.unlockCondition.requiredRegionId && (
            <div className="flex items-center gap-2 border-2 border-[#f43f5e]/60 bg-[#240a16] px-3 py-2 text-xs text-[#fda4af]">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                {t('worldUi.regionUnlockRequirement', {
                  region:
                    dict.worldUi.regions[
                      REGION_CATALOG.find(
                        (r) => r.id === selectedRegion.unlockCondition.requiredRegionId,
                      )?.localeKey ?? 'forgottenForest'
                    ].name,
                  stage: selectedRegion.unlockCondition.requiredStage ?? 1,
                })}
              </span>
            </div>
          )}

          {/* 5 Stages Picker */}
          <div className="space-y-2">
            <div className="text-xs text-[#b9add0]" style={{ fontFamily: 'var(--font-pixel)' }}>
              {dict.worldUi.selectStageLabel}
            </div>
            <div className="grid grid-cols-5 gap-2">
              {selectedRegion.stages.map((st) => {
                const isOpen = isRegionStageUnlocked(
                  selectedRegion,
                  st.stageIndex,
                  worldState.regionHighestStageCleared,
                );
                const isCleared = clearedInSelected >= st.stageIndex;
                const isActive = st.stageIndex === selectedStageDef.stageIndex;
                return (
                  <button
                    key={st.stageIndex}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setSelectedStageIdx(st.stageIndex);
                      setFeedbackError(null);
                    }}
                    className={`flex flex-col items-center justify-center gap-1 py-2 px-1 border-2 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#241942] border-[#f5c451] text-white'
                        : isOpen
                          ? 'bg-[#150e27] border-[#4e3882] text-[#f1ecf9] hover:border-[#9b5de5]'
                          : 'bg-[#090612] border-[#2f2250] text-[#82739d]'
                    }`}
                  >
                    <span
                      className="text-xs font-mono tabular-nums"
                      style={{ fontFamily: 'var(--font-pixel)' }}
                    >
                      {st.stageIndex}
                    </span>
                    {isCleared ? (
                      <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                    ) : !isOpen ? (
                      <Lock className="w-3.5 h-3.5 text-[#82739d]" />
                    ) : (
                      <Swords className="w-3.5 h-3.5 text-[#38bdf8]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Stage Rewards & Power */}
          <div className="border-2 border-[#2f2250] bg-[#0f0a1d] p-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#f1ecf9] font-medium">
                {dict.battlefield.stageLabel} {selectedStageDef.stageIndex} ·{' '}
                {dict.worldUi.wavesCountLabel}
              </span>
              <span className="font-mono tabular-nums text-[#38bdf8]">
                {dict.worldUi.recommendedPowerLabel}: {formatNumber(selectedStageDef.recommendedPower)}
              </span>
            </div>

            <div className="flex flex-wrap gap-3 font-mono tabular-nums text-[#b9add0]">
              <span>
                {dict.topbar.goldLabel}: +{formatNumber(selectedStageDef.goldReward)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {dict.idle.xpLabel}: +{formatNumber(selectedStageDef.xpReward)}
              </span>
              {uniqueMatDef && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#4ade80]">
                    {translateItemName(uniqueMatDef.id, uniqueMatDef.localeKey, locale)} x
                    {selectedStageDef.materialCount}
                  </span>
                </>
              )}
            </div>

            {selectedStageDef.guaranteedGearItemId && (
              <div className="text-[11px] text-[#fde68a]">
                {dict.worldUi.firstClearBonusLabel}:{' '}
                {(() => {
                  const g = getItemDefinition(selectedStageDef.guaranteedGearItemId);
                  return g ? translateItemName(g.id, g.localeKey, locale) : '';
                })()}
              </div>
            )}
          </div>

          {feedbackError && (
            <div className="border-2 border-[#f43f5e] bg-[#240a16] px-3 py-2 text-xs text-[#fda4af]">
              {feedbackError}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!stageUnlocked}
              onClick={handleEnterBattlefield}
              className={`pixel-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs ${
                stageUnlocked ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'
              }`}
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              <Play className="w-3.5 h-3.5" />
              <span>{dict.worldUi.enterBattlefieldCta}</span>
            </button>

            <button
              type="button"
              disabled={!stageUnlocked}
              onClick={handleQuickChallenge}
              className={`pixel-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs ${
                stageUnlocked ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'
              }`}
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              <Zap className="w-3.5 h-3.5 text-[#f5c451]" />
              <span>{dict.worldUi.quickBattleCta}</span>
            </button>
          </div>
        </div>

        {/* Right: Bestiary, Boss, Unique Material & Gear Drops */}
        <div className="lg:col-span-5 pixel-panel p-4 space-y-4">
          {/* Regional Boss */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
              <Skull className="w-4 h-4" />
              <span>{dict.worldUi.regionBossLabel}</span>
            </div>
            {bossDef && (
              <div className="flex items-center gap-3 border-2 border-[#e11d6b]/60 bg-[#0f0a1d] p-2.5">
                <PixelSpritePortrait
                  characterId={bossDef.id}
                  ariaLabel={translateEntityName(bossDef.id, bossDef.name, locale)}
                  className="w-12 h-12 shrink-0"
                />
                <div className="min-w-0">
                  <div
                    className="text-xs text-[#f1ecf9] truncate"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {translateEntityName(bossDef.id, bossDef.name, locale)}
                  </div>
                  <div className="mt-1 text-[11px] font-mono tabular-nums text-[#b9add0]">
                    {dict.heroes.elements[bossDef.element]} · HP{' '}
                    {formatNumber(Math.round(bossDef.maxHp * selectedStageDef.difficultyScale))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Regional Monsters */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs text-[#b9add0]" style={{ fontFamily: 'var(--font-pixel)' }}>
              <Shield className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span>{dict.worldUi.regionEnemiesLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {selectedRegion.monsterPool.map((mId) => {
                const mon = getMonsterById(mId);
                if (!mon) return null;
                return (
                  <div
                    key={mId}
                    className="flex flex-col items-center gap-1 border-2 border-[#2f2250] bg-[#0f0a1d] p-2 text-center"
                  >
                    <PixelSpritePortrait
                      characterId={mon.id}
                      ariaLabel={translateEntityName(mon.id, mon.name, locale)}
                      className="w-10 h-10"
                    />
                    <span className="text-[10px] text-[#f1ecf9] leading-tight line-clamp-2">
                      {translateEntityName(mon.id, mon.name, locale)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Equipment Drops */}
          <div className="space-y-2">
            <div className="text-xs text-[#f5c451]" style={{ fontFamily: 'var(--font-pixel)' }}>
              {dict.worldUi.equipmentDropsLabel}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedRegion.equipmentDropIds.map((itemId) => {
                const def = getItemDefinition(itemId);
                if (!def) return null;
                return (
                  <div
                    key={itemId}
                    className="border-2 border-[#4e3882] bg-[#0f0a1d] px-2 py-1 text-[11px] text-[#f1ecf9]"
                  >
                    {translateItemName(def.id, def.localeKey, locale)}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {lastOutcome && lastOutcome.mode === 'region_stage' && (
        <EncounterOutcomeModal outcome={lastOutcome} onClose={dismissOutcome} />
      )}
    </div>
  );
}

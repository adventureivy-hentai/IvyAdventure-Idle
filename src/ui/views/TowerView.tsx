import { useState } from 'react';
import { Castle, Check, Crown, Gem, Lock, Play, Skull, Sparkles, Zap } from 'lucide-react';
import type { EncounterConfig } from '../../game/combat';
import { soundFX } from '../../game/audio';
import { getBossById } from '../../game/bosses';
import { getItemDefinition } from '../../modules/inventory';
import { translateEntityName, translateItemName, useI18n } from '../../modules/localization';
import {
  TOWER_MILESTONE_CATALOG,
  canClaimTowerMilestone,
  getTowerFloorBlueprint,
} from '../../modules/tower';
import { useWorld } from '../../modules/world';
import { PixelSpritePortrait } from '../components/PixelSpritePortrait';
import { EncounterOutcomeModal } from '../components/EncounterOutcomeModal';

interface TowerViewProps {
  squadPower: number;
  onLaunchArenaEncounter: (config: EncounterConfig) => void;
}

export function TowerView({ squadPower, onLaunchArenaEncounter }: TowerViewProps) {
  const { dict, locale, formatNumber, t } = useI18n();
  const {
    worldState,
    lastOutcome,
    dismissOutcome,
    challengeTowerFloorQuick,
    prepareTowerArenaEncounter,
    claimTowerMilestone,
  } = useWorld();

  const [milestoneBanner, setMilestoneBanner] = useState<string | null>(null);

  const currentFloor = worldState.towerHighestClearedFloor + 1;
  const currentBp = getTowerFloorBlueprint(currentFloor);
  const currentBoss = getBossById(currentBp.bossId);

  // Build visible spire ladder centered around current floor
  const floorStart = Math.max(1, currentFloor - 1);
  const ladderFloors = Array.from({ length: 6 }, (_, i) => floorStart + i).reverse();

  const handleQuickChallenge = () => {
    soundFX.playUiClick();
    setMilestoneBanner(null);
    challengeTowerFloorQuick(currentFloor);
  };

  const handleArenaChallenge = () => {
    soundFX.playUiClick();
    setMilestoneBanner(null);
    const config = prepareTowerArenaEncounter(currentFloor);
    if (config) {
      onLaunchArenaEncounter(config);
    }
  };

  const handleClaimMilestone = (floor: number) => {
    soundFX.playUiClick();
    const res = claimTowerMilestone(floor);
    if (res.ok) {
      setMilestoneBanner(
        t('towerUi.milestoneClaimedNotice', {
          floor,
          gold: formatNumber(res.gold ?? 0),
          gems: formatNumber(res.gems ?? 0),
        }),
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="pixel-panel p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Castle className="w-5 h-5 text-[#c084fc]" />
            <h1
              className="text-base sm:text-lg text-[#f1ecf9]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.towerUi.heading}
            </h1>
          </div>
          <p className="mt-1 text-xs text-[#b9add0]">{dict.towerUi.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs shrink-0">
          <div className="border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-1.5">
            <span className="text-[#82739d]">{dict.towerUi.highestClearedLabel}: </span>
            <span className="font-mono tabular-nums text-[#f5c451]">
              {formatNumber(worldState.towerHighestClearedFloor)}
            </span>
          </div>
          <div className="border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-1.5">
            <span className="text-[#82739d]">{dict.topbar.squadPowerLabel}: </span>
            <span className="font-mono tabular-nums text-[#38bdf8]">{formatNumber(squadPower)}</span>
          </div>
        </div>
      </div>

      {milestoneBanner && (
        <div className="border-2 border-[#4ade80] bg-[#0b2419] px-4 py-2.5 text-xs text-[#bbf7d0] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#4ade80] shrink-0" />
          <span>{milestoneBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Active Floor Battle Card & Ascending Spire Ladder */}
        <div className="lg:col-span-7 space-y-4">
          {/* Active Floor Spotlight */}
          <div className="pixel-panel p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2f2250] pb-3">
              <div>
                <div
                  className="text-sm sm:text-base text-[#f5c451]"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {t('towerUi.floorLabel', { floor: currentFloor })}
                </div>
                <div className="mt-0.5 text-xs text-[#b9add0]">
                  {dict.battlefield.biomes[currentBp.biomeKey]} ·{' '}
                  {currentBp.isBossFloor ? dict.towerUi.bossFloorTag : dict.towerUi.guardianWaveTag}
                </div>
              </div>
              <div className="text-xs font-mono tabular-nums text-[#38bdf8] border-2 border-[#2f2250] bg-[#0f0a1d] px-2.5 py-1">
                {dict.worldUi.recommendedPowerLabel}: {formatNumber(currentBp.recommendedPower)}
              </div>
            </div>

            {currentBoss && (
              <div className="flex items-center gap-3 border-2 border-[#2f2250] bg-[#0f0a1d] p-3">
                <PixelSpritePortrait
                  characterId={currentBp.isBossFloor ? currentBoss.id : currentBp.eliteMonsterId}
                  ariaLabel={translateEntityName(
                    currentBp.isBossFloor ? currentBoss.id : currentBp.eliteMonsterId,
                    currentBoss.name,
                    locale,
                  )}
                  className="w-12 h-12 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#f472b6]">
                    {currentBp.isBossFloor && <Skull className="w-3.5 h-3.5 shrink-0" />}
                    <span style={{ fontFamily: 'var(--font-pixel)' }}>
                      {currentBp.isBossFloor
                        ? translateEntityName(currentBoss.id, currentBoss.name, locale)
                        : translateEntityName(currentBp.eliteMonsterId, currentBp.eliteMonsterId, locale)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-mono tabular-nums text-[#b9add0]">
                    +{formatNumber(currentBp.goldReward)} {dict.topbar.goldLabel} · +
                    {formatNumber(currentBp.xpReward)} {dict.idle.xpLabel} · +
                    {currentBp.isBossFloor ? 12 : 3} {dict.topbar.gemsLabel}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleArenaChallenge}
                className="pixel-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs cursor-pointer"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                <Play className="w-3.5 h-3.5" />
                <span>{dict.worldUi.enterBattlefieldCta}</span>
              </button>

              <button
                type="button"
                onClick={handleQuickChallenge}
                className="pixel-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs cursor-pointer"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                <Zap className="w-3.5 h-3.5 text-[#f5c451]" />
                <span>{t('towerUi.climbFloorCta', { floor: currentFloor })}</span>
              </button>
            </div>
          </div>

          {/* Spire Ladder Preview */}
          <div className="pixel-panel p-4 space-y-2.5">
            <div className="text-xs text-[#b9add0]" style={{ fontFamily: 'var(--font-pixel)' }}>
              {dict.towerUi.spireLadderTitle}
            </div>
            <div className="space-y-1.5">
              {ladderFloors.map((floorNum) => {
                const bp = getTowerFloorBlueprint(floorNum);
                const isCleared = floorNum <= worldState.towerHighestClearedFloor;
                const isCurrent = floorNum === currentFloor;
                return (
                  <div
                    key={floorNum}
                    className={`flex items-center justify-between gap-2 border-2 px-3 py-2 text-xs ${
                      isCurrent
                        ? 'bg-[#241942] border-[#f5c451] text-white'
                        : isCleared
                          ? 'bg-[#101e1a] border-[#166534] text-[#bbf7d0]'
                          : 'bg-[#0f0a1d] border-[#2f2250] text-[#82739d]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isCleared ? (
                        <Check className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />
                      ) : isCurrent ? (
                        <Crown className="w-3.5 h-3.5 text-[#f5c451] shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span
                        className="font-mono tabular-nums"
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {t('towerUi.floorLabel', { floor: floorNum })}
                      </span>
                      {bp.isBossFloor && (
                        <span className="border border-[#e11d6b] bg-[#2a0c1b] px-1.5 py-0.5 text-[10px] text-[#f472b6]">
                          {dict.battlefield.bossLabel}
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums">
                      {formatNumber(bp.recommendedPower)} PWR
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Milestone Rewards Rail */}
        <div className="lg:col-span-5 pixel-panel p-4 space-y-3">
          <div className="flex items-center gap-2 border-b-2 border-[#2f2250] pb-2">
            <Gem className="w-4 h-4 text-[#f5c451]" />
            <h2 className="text-xs sm:text-sm text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
              {dict.towerUi.milestonesTitle}
            </h2>
          </div>

          <div className="space-y-2 max-h-[490px] overflow-y-auto pr-1">
            {TOWER_MILESTONE_CATALOG.map((m) => {
              const claimCheck = canClaimTowerMilestone(worldState, m.floor);
              const claimed = worldState.towerClaimedMilestones.includes(m.floor);
              const ready = claimCheck.ok;

              return (
                <div
                  key={m.floor}
                  className={`border-2 p-2.5 space-y-2 text-xs ${
                    claimed
                      ? 'border-[#166534] bg-[#0e1c17]/75 opacity-80'
                      : ready
                        ? 'border-[#f5c451] bg-[#241942]'
                        : 'border-[#2f2250] bg-[#0f0a1d]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs text-[#f1ecf9]"
                      style={{ fontFamily: 'var(--font-pixel)' }}
                    >
                      {t('towerUi.floorLabel', { floor: m.floor })}
                    </span>

                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#4ade80]">
                        <Check className="w-3 h-3" />
                        <span>{dict.towerUi.claimedBadge}</span>
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        onClick={() => handleClaimMilestone(m.floor)}
                        className="pixel-btn-primary px-2.5 py-1 text-[10px] cursor-pointer"
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {dict.towerUi.claimCta}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#82739d]">
                        <Lock className="w-3 h-3" />
                        <span>{dict.towerUi.lockedBadge}</span>
                      </span>
                    )}
                  </div>

                  <div className="font-mono tabular-nums text-[11px] text-[#fde68a]">
                    +{formatNumber(m.goldReward)} {dict.topbar.goldLabel} · +
                    {formatNumber(m.gemsReward)} {dict.topbar.gemsLabel}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {m.itemGrants.map((g) => {
                      const def = getItemDefinition(g.itemId);
                      return (
                        <span
                          key={g.itemId}
                          className="border border-[#4e3882] bg-[#150e27] px-1.5 py-0.5 text-[10px] text-[#e2d9f3]"
                        >
                          {def ? translateItemName(def.id, def.localeKey, locale) : g.itemId} x
                          {g.quantity}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {lastOutcome && lastOutcome.mode === 'tower' && (
        <EncounterOutcomeModal outcome={lastOutcome} onClose={dismissOutcome} />
      )}
    </div>
  );
}

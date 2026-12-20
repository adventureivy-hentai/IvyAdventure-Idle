import type { CombatHudSnapshot } from '../../game/combat';
import { translateEntityName, useI18n } from '../../modules/localization';

interface BattlefieldHudProps {
  hud: CombatHudSnapshot;
  paused: boolean;
}

/**
 * Unobtrusive top overlay anchored strictly above the active fight area.
 * Displays Stage/Wave, Allies Alive, live DPS, Wave Progress, and Boss HP + Shield bar.
 */
export function BattlefieldHud({ hud, paused }: BattlefieldHudProps) {
  const { dict, locale, formatNumber } = useI18n();
  const wavePct =
    hud.totalInWave > 0 ? Math.min(100, Math.round((hud.defeatedInWave / hud.totalInWave) * 100)) : 0;
  const bossDisplayName = hud.boss
    ? hud.boss.characterId
      ? translateEntityName(hud.boss.characterId, hud.boss.name, locale)
      : hud.boss.name
    : '';

  return (
    <div className="pointer-events-none flex flex-col gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Stage + Wave + Party Readout */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-3 bg-[#090612]/85 border-2 border-[#4e3882] px-3 py-1.5">
            {hud.encounterMode !== 'campaign' && (
              <>
                <span
                  className="text-[10px] sm:text-[11px] text-[#4ade80] whitespace-nowrap"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {hud.encounterMode === 'region_stage'
                    ? dict.nav.exploration
                    : hud.encounterMode === 'dungeon'
                      ? dict.nav.dungeons
                      : dict.nav.tower}
                </span>
                <span className="text-[#4e3882]" aria-hidden="true">·</span>
              </>
            )}
            <span
              className="text-[11px] sm:text-xs text-[#f1ecf9] tabular-nums whitespace-nowrap"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {hud.encounterMode === 'tower' ? dict.towerUi.floorWord : dict.battlefield.stageLabel}{' '}
              {hud.towerFloor ?? hud.stage}
            </span>
            <span className="text-[#4e3882]" aria-hidden="true">/</span>
            <span
              className="text-[11px] sm:text-xs text-[#f472b6] tabular-nums whitespace-nowrap"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.battlefield.waveLabel} {hud.wave}/{hud.totalWaves}
            </span>
          </div>

          <div className="flex items-center gap-3 bg-[#090612]/85 border-2 border-[#2f2250] px-2.5 py-1.5">
            <span className="text-[11px] text-[#b9add0] whitespace-nowrap">
              {dict.battlefield.alliesLabel}{' '}
              <strong className="font-mono tabular-nums text-[#f1ecf9]">
                {hud.alliesAlive}/{hud.alliesTotal}
              </strong>
            </span>
            <span className="text-[#4e3882]" aria-hidden="true">|</span>
            <span className="text-[11px] text-[#b9add0] whitespace-nowrap">
              {dict.battlefield.dpsLabel}{' '}
              <strong className="font-mono tabular-nums text-[#38bdf8]">
                {formatNumber(hud.dpsEstimate)}
              </strong>
            </span>
          </div>
        </div>

        {/* Wave Progress Bar */}
        <div className="flex items-center gap-2.5 bg-[#090612]/85 border-2 border-[#2f2250] px-3 py-1.5 min-w-[168px]">
          <span className="text-[11px] text-[#b9add0] whitespace-nowrap">
            {hud.waveTransition ? dict.battlefield.waveCleared : dict.battlefield.progressLabel}
          </span>
          <div className="h-2.5 w-20 sm:w-28 bg-[#150e27] border border-[#4e3882] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#9b5de5] to-[#38bdf8] transition-[width] duration-200 ease-out"
              style={{ width: `${wavePct}%` }}
            />
          </div>
          <span className="font-mono text-[11px] tabular-nums text-[#f1ecf9] whitespace-nowrap">
            {hud.defeatedInWave}/{hud.totalInWave}
          </span>
        </div>
      </div>

      {/* Boss Health Bar + Optional Shield Segment */}
      {hud.boss && (
        <div className="mx-auto w-full max-w-md bg-[#090612]/90 border-2 border-[#e11d6b] px-3 py-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
            <span
              className="text-[#f472b6] tracking-wide truncate"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.battlefield.bossLabel}: {bossDisplayName}
            </span>
            <div className="flex items-center gap-1.5 whitespace-nowrap font-mono tabular-nums">
              <span className="text-[#f1ecf9]">
                {formatNumber(hud.boss.hp)} / {formatNumber(hud.boss.maxHp)}
              </span>
              {hud.boss.shield > 0 && (
                <span className="text-[#38bdf8]">
                  (+{formatNumber(hud.boss.shield)})
                </span>
              )}
            </div>
          </div>
          <div className="relative h-3 w-full bg-[#1a0918] border border-[#881337] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#881337] via-[#e11d6b] to-[#f472b6] transition-[width] duration-150 ease-out"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100))}%`,
              }}
            />
            {hud.boss.shield > 0 && (
              <div
                className="absolute left-0 bottom-0 h-1 bg-[#38bdf8] transition-[width] duration-150 ease-out"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.boss.shield / hud.boss.maxHp) * 100))}%`,
                }}
              />
            )}
          </div>
        </div>
      )}

      {paused && (
        <div
          className="self-center mt-1 bg-[#090612]/90 border-2 border-[#f5c451] px-3 py-1 text-[11px] text-[#f5c451]"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.battlefield.pausedNotice}
        </div>
      )}
    </div>
  );
}

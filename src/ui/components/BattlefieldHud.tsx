import type { BattleHudSnapshot } from '../../game/engine';
import { useI18n } from '../../modules/localization';

interface BattlefieldHudProps {
  hud: BattleHudSnapshot;
  paused: boolean;
}

/**
 * Unobtrusive top overlay anchored strictly above the active fight area.
 * Displays Stage/Wave indicator, Battle Progress bar, and Boss Health Bar when active.
 */
export function BattlefieldHud({ hud, paused }: BattlefieldHudProps) {
  const { dict } = useI18n();
  const wavePct =
    hud.totalInWave > 0 ? Math.min(100, Math.round((hud.defeatedInWave / hud.totalInWave) * 100)) : 0;

  return (
    <div className="pointer-events-none flex flex-col gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Stage + Wave Indicator */}
        <div className="flex items-center gap-3 bg-[#090612]/85 border-2 border-[#4e3882] px-3 py-1.5">
          <span
            className="text-[11px] sm:text-xs text-[#f1ecf9] tabular-nums whitespace-nowrap"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.battlefield.stageLabel} {hud.stage}
          </span>
          <span className="text-[#4e3882]" aria-hidden="true">/</span>
          <span
            className="text-[11px] sm:text-xs text-[#f472b6] tabular-nums whitespace-nowrap"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.battlefield.waveLabel} {hud.wave}/{hud.totalWaves}
          </span>
        </div>

        {/* Battle Progress Bar */}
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

      {/* Boss Health Bar (only rendered when a Boss is active) */}
      {hud.boss && (
        <div className="mx-auto w-full max-w-md bg-[#090612]/90 border-2 border-[#e11d6b] px-3 py-1.5">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span
              className="text-[#f472b6] tracking-wide truncate"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.battlefield.bossLabel}: {hud.boss.name}
            </span>
            <span className="font-mono tabular-nums text-[#f1ecf9] ml-2 whitespace-nowrap">
              {hud.boss.hp} / {hud.boss.maxHp}
            </span>
          </div>
          <div className="h-3 w-full bg-[#1a0918] border border-[#881337] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#881337] via-[#e11d6b] to-[#f472b6] transition-[width] duration-150 ease-out"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {paused && (
        <div className="self-center mt-1 bg-[#090612]/90 border-2 border-[#f5c451] px-3 py-1 text-[11px] text-[#f5c451]" style={{ fontFamily: 'var(--font-pixel)' }}>
          {dict.battlefield.pausedNotice}
        </div>
      )}
    </div>
  );
}

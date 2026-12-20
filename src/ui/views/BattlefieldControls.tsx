import { BarChart3, FastForward, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { ENVIRONMENT_REGISTRY, type BiomeKey } from '../../game/battlefield';
import type { BattleSpeed } from '../../shared/types';
import { useI18n } from '../../modules/localization';
import { soundFX } from '../../game/audio';

interface BattlefieldControlsProps {
  activeBiome: BiomeKey;
  paused: boolean;
  speed: BattleSpeed;
  showCombatPanel: boolean;
  onSelectBiome: (biome: BiomeKey) => void;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onNextWave: () => void;
  onResetScene: () => void;
  onToggleCombatPanel: () => void;
}

export function BattlefieldControls({
  activeBiome,
  paused,
  speed,
  showCombatPanel,
  onSelectBiome,
  onTogglePause,
  onCycleSpeed,
  onNextWave,
  onResetScene,
  onToggleCombatPanel,
}: BattlefieldControlsProps) {
  const { dict } = useI18n();
  const currentBiomeDesc = dict.battlefield.biomeDescriptions[activeBiome];

  const handleClick = (fn: () => void) => {
    soundFX.playUiClick();
    fn();
  };

  const speedLabel =
    speed === 1
      ? dict.battlefield.speed1x
      : speed === 2
        ? dict.battlefield.speed2x
        : dict.battlefield.speed3x;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2
            className="text-base sm:text-lg tracking-wide text-[#f1ecf9]"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.battlefield.heading}
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[#b9add0] truncate">
            {currentBiomeDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleClick(onTogglePause)}
            className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{paused ? dict.battlefield.resume : dict.battlefield.pause}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onCycleSpeed)}
            className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>{speedLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onNextWave)}
            className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>{dict.battlefield.nextWave}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onResetScene)}
            className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{dict.battlefield.resetView}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onToggleCombatPanel)}
            aria-pressed={showCombatPanel}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
              showCombatPanel
                ? 'bg-[#241942] border-[#38bdf8] text-white'
                : 'pixel-btn-secondary'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{dict.battlefield.combatPanelToggle}</span>
          </button>
        </div>
      </div>

      {/* Region Theme Selector */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-[#2f2250] pt-2.5">
        <span className="text-xs text-[#82739d] mr-1.5 whitespace-nowrap">
          {dict.battlefield.biomeLabel}
        </span>
        {ENVIRONMENT_REGISTRY.map((biome) => {
          const isActive = biome.key === activeBiome;
          return (
            <button
              key={biome.id}
              type="button"
              onClick={() => handleClick(() => onSelectBiome(biome.key))}
              className={`px-2.5 py-1.5 text-[11px] sm:text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
                isActive
                  ? 'bg-[#241942] border-[#f472b6] text-white'
                  : 'bg-[#150e27] border-[#2f2250] text-[#b9add0] hover:border-[#9b5de5] hover:text-white'
              }`}
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.battlefield.biomes[biome.key]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

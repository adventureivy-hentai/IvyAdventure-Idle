import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  FastForward,
  LayoutGrid,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Swords,
} from 'lucide-react';
import { ENVIRONMENT_REGISTRY, type BiomeKey } from '../../game/battlefield';
import type { EncounterMode, HeroHudSnapshot } from '../../game/combat';
import { getHeroById } from '../../modules/heroes';
import { useI18n } from '../../modules/localization';
import { useIdle, xpRequiredForNextLevel } from '../../modules/idle';
import type { BattleSpeed, Rarity } from '../../shared/types';
import { soundFX } from '../../game/audio';
import { PixelSpritePortrait } from './PixelSpritePortrait';

interface HeroSquadBarProps {
  heroes: readonly HeroHudSnapshot[];
  formationOrder: readonly string[];
  activeBiome: BiomeKey;
  paused: boolean;
  speed: BattleSpeed;
  showCombatPanel: boolean;
  collapsed: boolean;
  encounterMode?: EncounterMode;
  onToggleCollapsed: () => void;
  onSelectBiome: (biome: BiomeKey) => void;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onNextWave: () => void;
  onResetScene: () => void;
  onExitEncounter?: () => void;
  onToggleCombatPanel: () => void;
  onOpenFormation: () => void;
  onOpenBestEquip: () => void;
  onSelectHero: (characterId: string, focusEquip?: boolean) => void;
}

const RARITY_CARD_CLASS: Record<Rarity, string> = {
  common: 'rarity-card-common',
  uncommon: 'rarity-card-uncommon',
  rare: 'rarity-card-rare',
  epic: 'rarity-card-epic',
  legendary: 'rarity-card-legendary',
  mythic: 'rarity-card-mythic',
};

const RARITY_TEXT_CLASS: Record<Rarity, string> = {
  common: 'text-[#b9add0]',
  uncommon: 'text-[#4ade80]',
  rare: 'text-[#38bdf8]',
  epic: 'text-[#c084fc]',
  legendary: 'text-[#f5c451]',
  mythic: 'text-[#f472b6]',
};

export function HeroSquadBar({
  heroes,
  formationOrder,
  activeBiome,
  paused,
  speed,
  showCombatPanel,
  collapsed,
  encounterMode = 'campaign',
  onToggleCollapsed,
  onSelectBiome,
  onTogglePause,
  onCycleSpeed,
  onNextWave,
  onResetScene,
  onExitEncounter,
  onToggleCombatPanel,
  onOpenFormation,
  onOpenBestEquip,
  onSelectHero,
}: HeroSquadBarProps) {
  const { dict, formatNumber, t } = useI18n();
  const { idleState, activeGoldPerMin } = useIdle();

  const orderedHeroes = formationOrder
    .map((id) => heroes.find((h) => h.characterId === id))
    .filter((h): h is HeroHudSnapshot => Boolean(h));

  const displayHeroes = orderedHeroes.length === heroes.length ? orderedHeroes : heroes;

  const speedLabel =
    speed === 1
      ? dict.battlefield.speed1x
      : speed === 2
        ? dict.battlefield.speed2x
        : dict.battlefield.speed3x;

  const handleClick = (fn: () => void) => {
    soundFX.playUiClick();
    fn();
  };

  return (
    <section
      aria-label={dict.heroBar.heading}
      className="flex flex-col h-full bg-[#0f0a1d] border-t-2 border-[#4e3882]"
    >
      {/* Unified Compact Action Strip: Squad Actions + Battle Controls + Region Selector */}
      <div className="flex flex-nowrap items-center justify-between gap-1.5 overflow-x-auto border-b border-[#2f2250] bg-[#150e27]/95 px-2.5 sm:px-4 py-1.5 shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleClick(onTogglePause)}
            title={paused ? dict.battlefield.resume : dict.battlefield.pause}
            className="pixel-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span className="hidden sm:inline">{paused ? dict.battlefield.resume : dict.battlefield.pause}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onCycleSpeed)}
            className="pixel-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <FastForward className="w-3 h-3 text-[#38bdf8]" />
            <span>{speedLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onNextWave)}
            title={dict.battlefield.nextWave}
            className="pixel-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <SkipForward className="w-3 h-3" />
            <span className="hidden md:inline">{dict.battlefield.nextWave}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onResetScene)}
            title={dict.battlefield.resetView}
            className="pixel-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden xl:inline">{dict.battlefield.resetView}</span>
          </button>

          <select
            value={activeBiome}
            onChange={(e) => {
              soundFX.playUiClick();
              onSelectBiome(e.target.value as BiomeKey);
            }}
            aria-label={dict.battlefield.biomeLabel}
            className="border-2 border-[#4e3882] bg-[#0f0a1d] px-2 py-1 text-[10px] sm:text-[11px] text-[#f1ecf9] focus:outline-none cursor-pointer shrink-0"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {ENVIRONMENT_REGISTRY.map((biome) => (
              <option key={biome.id} value={biome.key} className="bg-[#0f0a1d] text-[#f1ecf9]">
                {dict.battlefield.biomes[biome.key]}
              </option>
            ))}
          </select>

          {encounterMode !== 'campaign' && onExitEncounter && (
            <button
              type="button"
              onClick={() => handleClick(onExitEncounter)}
              className="border-2 border-[#e11d6b] bg-[#2a0c1b] hover:bg-[#3f1128] px-2 py-1 text-[10px] sm:text-[11px] text-[#fbcfe8] whitespace-nowrap shrink-0 cursor-pointer"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.worldUi.returnCampaignCta}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            title={dict.idle.activeBonusNote}
            className="hidden md:flex items-center gap-1 border-2 border-[#f5c451]/50 bg-[#231908] px-2 py-1 text-[10px] font-mono tabular-nums text-[#fde68a] whitespace-nowrap shrink-0"
          >
            <span>{t('idle.goldPerMinTemplate', { rate: formatNumber(activeGoldPerMin) })}</span>
          </div>
          <button
            type="button"
            onClick={() => handleClick(onToggleCombatPanel)}
            aria-pressed={showCombatPanel}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px] whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
              showCombatPanel
                ? 'bg-[#241942] border-[#38bdf8] text-white'
                : 'pixel-btn-secondary'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <BarChart3 className="w-3 h-3 text-[#38bdf8]" />
            <span className="hidden sm:inline">{dict.battlefield.combatPanelToggle}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onOpenFormation)}
            className="pixel-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <LayoutGrid className="w-3 h-3 text-[#f472b6]" />
            <span className="hidden sm:inline">{dict.heroBar.formation}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onOpenBestEquip)}
            className="pixel-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Sparkles className="w-3 h-3 text-[#f5c451]" />
            <span className="hidden md:inline">{dict.heroBar.bestEquip}</span>
          </button>

          <button
            type="button"
            onClick={() => handleClick(onToggleCollapsed)}
            aria-label={collapsed ? dict.heroBar.expand : dict.heroBar.collapse}
            className="pixel-btn-secondary inline-flex items-center gap-1 px-1.5 py-1 text-[10px] cursor-pointer"
          >
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 5-Hero Squad Cards Row */}
      {!collapsed && (
        <div className="flex-1 overflow-x-auto overflow-y-hidden px-2.5 sm:px-4 py-2">
          <div className="grid grid-flow-col auto-cols-[minmax(160px,1fr)] lg:grid-flow-row lg:grid-cols-5 gap-2 h-full min-w-0">
            {displayHeroes.map((hero) => {
              const def = getHeroById(hero.characterId);
              const rarity: Rarity = def?.rarity ?? 'rare';
              const roleLabel = def ? dict.heroes.roles[def.role] : '';
              const rarityLabel = dict.heroes.rarities[rarity];
              const isDead = hero.state === 'Dead' || hero.hp <= 0;
              const hpPct = hero.maxHp > 0 ? Math.max(0, Math.min(100, (hero.hp / hero.maxHp) * 100)) : 0;
              const shieldPct =
                hero.maxHp > 0 ? Math.max(0, Math.min(100, (hero.shield / hero.maxHp) * 100)) : 0;

              const heroProgress = idleState.heroXp[hero.characterId] ?? { level: hero.level, xp: 0 };
              const xpNeeded = xpRequiredForNextLevel(heroProgress.level);
              const xpPct = Math.max(0, Math.min(100, (heroProgress.xp / xpNeeded) * 100));

              return (
                <div
                  key={hero.characterId}
                  onClick={() => handleClick(() => onSelectHero(hero.characterId, false))}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleClick(() => onSelectHero(hero.characterId, false));
                    }
                  }}
                  className={`flex flex-col justify-between gap-1.5 border-2 bg-[#150e27] hover:bg-[#1c1434] p-2 cursor-pointer transition-colors ${RARITY_CARD_CLASS[rarity]} ${
                    isDead ? 'opacity-60 grayscale-[0.55]' : ''
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {/* Portrait */}
                    <div className="relative shrink-0">
                      <PixelSpritePortrait
                        characterId={hero.characterId}
                        ariaLabel={hero.name}
                        className="w-11 h-11 overflow-hidden [&_img]:h-11 [&_img]:w-11 [&_img]:object-cover [&_img]:border [&_img]:border-[#4e3882] [&_div]:h-11 [&_div]:w-11"
                      />
                      <span className="absolute -bottom-1 -right-1 bg-[#090612] border border-[#f5c451] px-1 text-[9px] font-mono tabular-nums text-[#f5c451] leading-tight">
                        {dict.heroBar.levelShort}{heroProgress.level}
                      </span>
                    </div>

                    {/* Identity */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="text-[11px] text-[#f1ecf9] truncate"
                          style={{ fontFamily: 'var(--font-pixel)' }}
                        >
                          {hero.name}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClick(() => onSelectHero(hero.characterId, true));
                          }}
                          aria-label={`${hero.name} ${dict.heroBar.equip}`}
                          title={dict.heroBar.equip}
                          className="p-0.5 border border-[#2f2250] bg-[#0f0a1d] text-[#b9add0] hover:border-[#f5c451] hover:text-[#f5c451] cursor-pointer shrink-0"
                        >
                          <Shield className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] leading-tight mt-0.5 truncate">
                        <span className="text-[#b9add0] truncate">{roleLabel}</span>
                        <span className="text-[#4e3882]" aria-hidden="true">·</span>
                        <span className={`${RARITY_TEXT_CLASS[rarity]} shrink-0`}>{rarityLabel}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[10px] font-mono tabular-nums text-[#38bdf8]">
                        <Swords className="w-2.5 h-2.5 shrink-0" />
                        <span>{dict.heroBar.powerShort} {formatNumber(hero.combatPower)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Live Health + Shield Bar */}
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums leading-none">
                      <span className={isDead ? 'text-[#f87171] font-bold' : 'text-[#f1ecf9]'}>
                        {isDead ? dict.heroBar.koLabel : `${formatNumber(hero.hp)}/${formatNumber(hero.maxHp)}`}
                      </span>
                      {hero.shield > 0 && !isDead && (
                        <span className="text-[#38bdf8]">+{formatNumber(hero.shield)}</span>
                      )}
                    </div>
                    <div className="relative h-2 w-full bg-[#090612] border border-[#2f2250] overflow-hidden">
                      <div
                        className={`h-full transition-[width] duration-150 ${
                          hpPct > 55
                            ? 'bg-gradient-to-r from-[#16a34a] to-[#4ade80]'
                            : hpPct > 25
                              ? 'bg-gradient-to-r from-[#d97706] to-[#f5c451]'
                              : 'bg-gradient-to-r from-[#9f1239] to-[#f43f5e]'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                      {hero.shield > 0 && !isDead && (
                        <div
                          className="absolute left-0 bottom-0 h-0.5 bg-[#38bdf8]"
                          style={{ width: `${shieldPct}%` }}
                        />
                      )}
                    </div>
                    <div
                      className="h-1 w-full bg-[#090612] overflow-hidden"
                      title={`${dict.idle.xpLabel}: ${formatNumber(heroProgress.xp)} / ${formatNumber(xpNeeded)}`}
                    >
                      <div
                        className="h-full bg-[#38bdf8] transition-[width] duration-300"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

import { Coins, Gem, Package, ShieldAlert, Skull, Sparkles, Swords, X } from 'lucide-react';
import { getItemDefinition } from '../../modules/inventory';
import { translateEntityName, translateItemName, useI18n } from '../../modules/localization';
import { getDungeonById } from '../../modules/dungeons';
import { getRegionById } from '../../modules/world/worldCatalog';
import type { WorldEncounterSummary } from '../../modules/world/types';
import { soundFX } from '../../game/audio';

interface EncounterOutcomeModalProps {
  outcome: WorldEncounterSummary;
  onClose: () => void;
}

export function EncounterOutcomeModal({ outcome, onClose }: EncounterOutcomeModalProps) {
  const { dict, locale, formatNumber, formatDurationSec, t } = useI18n();

  let title = '';
  if (outcome.mode === 'region_stage' && outcome.regionId) {
    const region = getRegionById(outcome.regionId);
    const regionName = region
      ? dict.worldUi.regions[region.localeKey].name
      : outcome.regionId;
    title = `${regionName} · ${dict.battlefield.stageLabel} ${outcome.stage}`;
  } else if (outcome.mode === 'dungeon' && outcome.dungeonId) {
    const dng = getDungeonById(outcome.dungeonId);
    const dngName = dng ? dict.dungeonsUi.items[dng.localeKey].name : outcome.dungeonId;
    const diffLabel = outcome.difficulty
      ? dict.dungeonsUi.difficulties[outcome.difficulty as 'normal' | 'hard' | 'nightmare' | 'abyssal']
      : '';
    title = `${dngName} · ${diffLabel}`;
  } else {
    title = `${dict.nav.tower} · ${t('towerUi.floorLabel', { floor: outcome.towerFloor ?? outcome.stage })}`;
  }

  const heroStats = outcome.damageStats.filter((s) => s.team === 'ally');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg pixel-frame-ornate bg-[#0f0a1d] p-4 sm:p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#2f2250] pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-10 w-10 items-center justify-center border-2 shrink-0 ${
                outcome.victory
                  ? 'border-[#f5c451] bg-[#241942] text-[#f5c451]'
                  : 'border-[#f43f5e] bg-[#240a16] text-[#f43f5e]'
              }`}
            >
              {outcome.victory ? <Sparkles className="w-5 h-5" /> : <Skull className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div
                className={`text-sm tracking-wider ${
                  outcome.victory ? 'text-[#4ade80]' : 'text-[#fb7185]'
                }`}
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {outcome.victory ? dict.worldUi.victoryBanner : dict.worldUi.defeatBanner}
              </div>
              <div className="text-xs text-[#f1ecf9] truncate mt-0.5">{title}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onClose();
            }}
            aria-label={dict.topbar.close}
            className="p-1 border-2 border-[#2f2250] bg-[#150e27] text-[#b9add0] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border-2 border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[10px] text-[#82739d]">{dict.worldUi.durationLabel}</div>
            <div className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatDurationSec(outcome.elapsedSec)}
            </div>
          </div>
          <div className="border-2 border-[#2f2250] bg-[#150e27] p-2">
            <div className="flex items-center gap-1 text-[10px] text-[#82739d]">
              <Coins className="w-3 h-3 text-[#f5c451]" />
              <span>{dict.topbar.goldLabel}</span>
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-[#fde68a]">
              +{formatNumber(outcome.goldEarned)}
            </div>
          </div>
          <div className="border-2 border-[#2f2250] bg-[#150e27] p-2">
            <div className="flex items-center gap-1 text-[10px] text-[#82739d]">
              <Swords className="w-3 h-3 text-[#38bdf8]" />
              <span>{dict.idle.xpLabel}</span>
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-[#38bdf8]">
              +{formatNumber(outcome.xpEarned)}
            </div>
          </div>
          <div className="border-2 border-[#2f2250] bg-[#150e27] p-2">
            <div className="flex items-center gap-1 text-[10px] text-[#82739d]">
              <Gem className="w-3 h-3 text-[#f472b6]" />
              <span>{dict.topbar.gemsLabel}</span>
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-[#f472b6]">
              +{formatNumber(outcome.gemsEarned)}
            </div>
          </div>
        </div>

        {/* Loot Items Granted */}
        <div className="border-2 border-[#2f2250] bg-[#150e27] p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
            <Package className="w-3.5 h-3.5 text-[#f5c451]" />
            <span>{dict.worldUi.lootObtainedLabel}</span>
          </div>
          {outcome.itemsGranted.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {outcome.itemsGranted.map((grant) => {
                const def = getItemDefinition(grant.itemId);
                const label = def
                  ? translateItemName(def.id, def.localeKey, locale)
                  : grant.itemId;
                return (
                  <div
                    key={grant.itemId}
                    className="flex items-center gap-1.5 border-2 border-[#4e3882] bg-[#0f0a1d] px-2.5 py-1 text-xs"
                  >
                    <span className="text-[#f1ecf9]">{label}</span>
                    <span className="font-mono tabular-nums text-[#f5c451]">
                      x{formatNumber(grant.quantity)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-[#82739d]">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>{outcome.victory ? dict.worldUi.noExtraDrops : dict.worldUi.defeatHint}</span>
            </div>
          )}
        </div>

        {/* Combat Engine Damage Summary */}
        {heroStats.length > 0 && (
          <div className="border-2 border-[#2f2250] bg-[#150e27] p-3 space-y-1.5">
            <div className="text-[11px] text-[#b9add0]" style={{ fontFamily: 'var(--font-pixel)' }}>
              {dict.battlefield.tabDamageStats}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {heroStats.map((st) => (
                <div
                  key={st.unitId}
                  className="flex items-center justify-between border border-[#2f2250] bg-[#0f0a1d] px-2 py-1"
                >
                  <span className="text-[#f1ecf9] truncate">
                    {translateEntityName(st.characterId, st.name, locale)}
                  </span>
                  <span className="font-mono tabular-nums text-[#38bdf8]">
                    {formatNumber(st.damageDealt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onClose();
            }}
            className="pixel-btn-primary px-4 py-2 text-xs cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.topbar.close}
          </button>
        </div>
      </div>
    </div>
  );
}

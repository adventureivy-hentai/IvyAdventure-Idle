import { useEffect, useState } from 'react';
import {
  Clock,
  Coins,
  Gem,
  ShieldCheck,
  Sparkles,
  Swords,
  AlertTriangle,
  X,
  Package,
} from 'lucide-react';
import type { Rarity } from '../../shared/types';
import { useI18n } from '../../modules/localization';
import { formatElapsedDuration, type OfflineRewardSummary } from '../../modules/idle';
import { soundFX } from '../../game/audio';

interface OfflineRewardModalProps {
  summary: OfflineRewardSummary;
  reducedMotion: boolean;
  isClaiming: boolean;
  serverClockVerified: boolean;
  claimError: 'duplicate' | 'cooldown' | 'error' | null;
  onClaim: () => Promise<boolean>;
  onDismiss: () => void;
}

const RARITY_BORDER: Record<Rarity, string> = {
  common: 'border-[#64748b] text-[#e2e8f0]',
  uncommon: 'border-[#22c55e] text-[#86efac]',
  rare: 'border-[#38bdf8] text-[#7dd3fc]',
  epic: 'border-[#c084fc] text-[#e9d5ff]',
  legendary: 'border-[#f5c451] text-[#fde68a]',
  mythic: 'border-[#f472b6] text-[#fbcfe8]',
};

function useAnimatedCounter(target: number, reducedMotion: boolean, durationMs = 700): number {
  const [value, setValue] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (reducedMotion || target <= 0) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reducedMotion, durationMs]);

  return value;
}

export function OfflineRewardModal({
  summary,
  reducedMotion,
  isClaiming,
  serverClockVerified,
  claimError,
  onClaim,
  onDismiss,
}: OfflineRewardModalProps) {
  const { dict, formatNumber, t } = useI18n();

  const animatedGold = useAnimatedCounter(summary.goldEarned, reducedMotion, 750);
  const animatedXp = useAnimatedCounter(summary.xpEarned, reducedMotion, 750);
  const animatedBattles = useAnimatedCounter(summary.battlesCompleted, reducedMotion, 650);
  const animatedStages = useAnimatedCounter(summary.stagesCompleted, reducedMotion, 650);

  const hasMaterials =
    summary.materials.obsidianShard > 0 ||
    summary.materials.roseEssence > 0 ||
    summary.materials.voidDust > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-reward-title"
    >
      <div className="w-full max-w-lg pixel-frame-ornate p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#2f2250] pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#f5c451] shrink-0" />
              <h2
                id="offline-reward-title"
                className="text-base sm:text-lg text-[#f1ecf9]"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {dict.idle.offlineTitle}
              </h2>
              {summary.isPreview && (
                <span
                  className="px-2 py-0.5 border border-[#c084fc] bg-[#241942] text-[9px] text-[#e9d5ff]"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {dict.idle.previewBadge}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#b9add0]">
              {summary.isPreview
                ? dict.idle.previewNote
                : serverClockVerified
                  ? dict.idle.serverVerifiedNote
                  : dict.idle.guestLocalNote}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onDismiss();
            }}
            aria-label={dict.topbar.close}
            className="text-[#82739d] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Time Away & Efficiency Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#4e3882] bg-[#150e27] px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-[#f1ecf9]">
            <Clock className="w-4 h-4 text-[#38bdf8]" />
            <span>{dict.idle.timeAwayLabel}:</span>
            <span className="font-mono tabular-nums text-[#38bdf8]">
              {formatElapsedDuration(summary.effectiveSeconds)}
            </span>
            {summary.capped && (
              <span className="px-1.5 py-0.5 border border-[#f5c451] bg-[#231908] text-[10px] font-mono text-[#fde68a]">
                {dict.idle.cappedLabel}
              </span>
            )}
          </div>
          <div className="text-[11px] font-mono text-[#b9add0]">
            {t('idle.efficiencyTemplate', { pct: Math.round(summary.efficiency * 100) })}
          </div>
        </div>

        {/* Primary Animated Reward Counters */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="border-2 border-[#2f2250] bg-[#150e27] p-2.5">
            <dt className="text-[10px] text-[#82739d] flex items-center justify-center gap-1">
              <Swords className="w-3 h-3 text-[#f472b6]" />
              <span>{dict.idle.battlesLabel}</span>
            </dt>
            <dd
              className="mt-1 text-base tabular-nums text-[#f1ecf9]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {formatNumber(animatedBattles)}
            </dd>
          </div>
          <div className="border-2 border-[#2f2250] bg-[#150e27] p-2.5">
            <dt className="text-[10px] text-[#82739d] flex items-center justify-center gap-1">
              <Coins className="w-3 h-3 text-[#f5c451]" />
              <span>{dict.idle.goldEarnedLabel}</span>
            </dt>
            <dd
              className="mt-1 text-base tabular-nums text-[#f5c451]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              +{formatNumber(animatedGold)}
            </dd>
          </div>
          <div className="border-2 border-[#2f2250] bg-[#150e27] p-2.5">
            <dt className="text-[10px] text-[#82739d] flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3 text-[#38bdf8]" />
              <span>{dict.idle.xpEarnedLabel}</span>
            </dt>
            <dd
              className="mt-1 text-base tabular-nums text-[#38bdf8]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              +{formatNumber(animatedXp)}
            </dd>
          </div>
          <div className="border-2 border-[#2f2250] bg-[#150e27] p-2.5">
            <dt className="text-[10px] text-[#82739d] flex items-center justify-center gap-1">
              <ShieldCheck className="w-3 h-3 text-[#c084fc]" />
              <span>{dict.idle.stagesCompletedLabel}</span>
            </dt>
            <dd
              className="mt-1 text-base tabular-nums text-[#c084fc]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              +{formatNumber(animatedStages)}
            </dd>
          </div>
        </dl>

        <div className="text-center text-[11px] font-mono text-[#b9add0]">
          {t('idle.stageAdvanceTemplate', { from: summary.fromStage, to: summary.toStage })}
        </div>

        {/* Crafting Materials */}
        {hasMaterials && (
          <div className="border-t border-[#2f2250] pt-3 space-y-2">
            <div className="text-xs font-semibold text-[#f1ecf9] flex items-center gap-1.5">
              <Gem className="w-3.5 h-3.5 text-[#c084fc]" />
              <span>{dict.idle.materialsLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="border border-[#2f2250] bg-[#150e27] p-2 text-center">
                <div className="text-[10px] text-[#82739d] truncate">{dict.items.obsidianShard}</div>
                <div className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
                  +{formatNumber(summary.materials.obsidianShard)}
                </div>
              </div>
              <div className="border border-[#2f2250] bg-[#150e27] p-2 text-center">
                <div className="text-[10px] text-[#82739d] truncate">{dict.items.roseEssence}</div>
                <div className="mt-0.5 font-mono tabular-nums text-[#f472b6]">
                  +{formatNumber(summary.materials.roseEssence)}
                </div>
              </div>
              <div className="border border-[#2f2250] bg-[#150e27] p-2 text-center">
                <div className="text-[10px] text-[#82739d] truncate">{dict.items.voidDust}</div>
                <div className="mt-0.5 font-mono tabular-nums text-[#38bdf8]">
                  +{formatNumber(summary.materials.voidDust)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Equipment Drops */}
        <div className="border-t border-[#2f2250] pt-3 space-y-2">
          <div className="text-xs font-semibold text-[#f1ecf9] flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-[#f5c451]" />
            <span>{dict.idle.itemsObtainedLabel}</span>
          </div>
          {summary.items.length === 0 ? (
            <div className="text-xs text-[#82739d]">{dict.idle.noItemsFound}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {summary.items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 border-2 bg-[#150e27] px-2.5 py-1.5 ${RARITY_BORDER[item.rarity]}`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">
                      {dict.equipment[item.catalogKey]}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider opacity-80">
                      {dict.heroes.rarities[item.rarity]}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums shrink-0">x{item.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Claim Error Banner */}
        {claimError && (
          <div
            role="alert"
            className="flex items-start gap-2 border-2 border-[#e03a5a] bg-[#2a0c18] p-2.5 text-xs text-[#fecdd3]"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" />
            <span>{dict.idle.claimErrors[claimError]}</span>
          </div>
        )}

        {/* Active vs Offline note */}
        <p className="text-[11px] text-[#82739d] leading-relaxed">
          {dict.idle.activeBonusNote}
        </p>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2f2250]">
          <button
            type="button"
            disabled={isClaiming}
            onClick={() => {
              soundFX.playUiClick();
              void onClaim();
            }}
            className="w-full sm:w-auto pixel-btn-primary px-6 py-2.5 text-xs cursor-pointer disabled:opacity-50"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {summary.isPreview
              ? dict.idle.closePreview
              : isClaiming
                ? dict.idle.claiming
                : dict.idle.claimRewards}
          </button>
        </div>
      </div>
    </div>
  );
}

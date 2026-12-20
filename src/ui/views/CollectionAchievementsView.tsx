import { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { soundFX } from '../../game/audio';
import { useI18n } from '../../modules/localization';
import {
  ACHIEVEMENT_CATALOG,
  COSMETIC_REWARD_CATALOG,
  canClaimAchievement,
  getAchievementMetricValue,
  getCosmeticRewardById,
  useProgression,
  type AchievementCategory,
  type CosmeticRewardCategory,
} from '../../modules/progression';
import { PixelSpritePortrait } from '../components/PixelSpritePortrait';

const ACHIEVEMENT_CATEGORIES: readonly AchievementCategory[] = [
  'combat',
  'hero_collection',
  'equipment_collection',
  'forge',
  'boss',
  'exploration',
  'guild',
  'social',
];

const REWARD_CATEGORIES: readonly CosmeticRewardCategory[] = [
  'title',
  'avatar',
  'frame',
  'skin',
  'emblem',
  'effect',
  'trophy',
];

export function CollectionAchievementsView() {
  const { dict, formatNumber, t } = useI18n();
  const {
    progression,
    externalSources,
    claimAchievement,
    equipCosmetic,
    sendAllianceSalute,
  } = useProgression();

  const [subTab, setSubTab] = useState<'achievements' | 'wardrobe'>('achievements');
  const [activeCategory, setActiveCategory] = useState<AchievementCategory>('combat');
  const [activeRewardCategory, setActiveRewardCategory] =
    useState<CosmeticRewardCategory>('title');
  const [notice, setNotice] = useState<string | null>(null);

  const filteredAchievements = ACHIEVEMENT_CATALOG.filter(
    (a) => a.category === activeCategory,
  );
  const filteredRewards = COSMETIC_REWARD_CATALOG.filter(
    (r) => r.category === activeRewardCategory,
  );

  const isRewardEquipped = (rewardId: string, cat: CosmeticRewardCategory): boolean => {
    switch (cat) {
      case 'title':
        return progression.loadout.activeTitleId === rewardId;
      case 'avatar':
        return progression.loadout.activeAvatarId === rewardId;
      case 'frame':
        return progression.loadout.activeFrameId === rewardId;
      case 'skin':
        return progression.loadout.activeSkinId === rewardId;
      case 'emblem':
        return progression.loadout.activeEmblemId === rewardId;
      case 'effect':
        return progression.loadout.activeEffectId === rewardId;
      default:
        return false;
    }
  };

  const handleClaimAchievement = (id: string, title: string) => {
    const res = claimAchievement(id);
    if (!res.ok) return;
    setNotice(t('achievementsUi.claimSuccessNotice', { title }));
  };

  const handleSalute = () => {
    sendAllianceSalute();
    setNotice(dict.achievementsUi.saluteSentNotice);
  };

  const activeTitleDef = progression.loadout.activeTitleId
    ? getCosmeticRewardById(progression.loadout.activeTitleId)
    : undefined;
  const activeAvatarDef = progression.loadout.activeAvatarId
    ? getCosmeticRewardById(progression.loadout.activeAvatarId)
    : undefined;
  const activeFrameDef = getCosmeticRewardById(progression.loadout.activeFrameId);
  const activeSkinDef = progression.loadout.activeSkinId
    ? getCosmeticRewardById(progression.loadout.activeSkinId)
    : undefined;
  const activeEmblemDef = progression.loadout.activeEmblemId
    ? getCosmeticRewardById(progression.loadout.activeEmblemId)
    : undefined;
  const activeEffectDef = progression.loadout.activeEffectId
    ? getCosmeticRewardById(progression.loadout.activeEffectId)
    : undefined;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header & Top Switcher */}
      <header className="pixel-panel p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#f5c451]" />
            <h1
              className="text-base sm:text-lg text-[#f1ecf9] tracking-wide"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.achievementsUi.heading}
            </h1>
          </div>
          <p className="mt-1 text-xs text-[#b9add0]">{dict.achievementsUi.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-1.5 font-mono text-xs tabular-nums text-[#38bdf8]">
            {t('achievementsUi.summaryCompletedTemplate', {
              count: progression.claimedAchievementIds.length,
              total: ACHIEVEMENT_CATALOG.length,
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setSubTab('achievements');
            }}
            className={`px-3 py-1.5 border-2 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'achievements'
                ? 'bg-[#241942] border-[#f472b6] text-white'
                : 'bg-[#150e27] border-[#2f2250] text-[#b9add0] hover:text-white'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.achievementsUi.tabAchievements}
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setSubTab('wardrobe');
            }}
            className={`px-3 py-1.5 border-2 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'wardrobe'
                ? 'bg-[#241942] border-[#f5c451] text-white'
                : 'bg-[#150e27] border-[#2f2250] text-[#b9add0] hover:text-white'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.achievementsUi.tabWardrobe}
          </button>
        </div>
      </header>

      {notice && (
        <div className="border-2 border-[#4ade80] bg-[#0e241b] px-3 py-2 text-xs text-[#86efac]">
          {notice}
        </div>
      )}

      {subTab === 'achievements' ? (
        <section className="pixel-panel p-4 sm:p-5 space-y-4">
          {/* 8 Achievement Category Filters */}
          <div className="flex flex-wrap gap-1.5">
            {ACHIEVEMENT_CATEGORIES.map((cat) => {
              const active = cat === activeCategory;
              const readyCount = ACHIEVEMENT_CATALOG.filter(
                (a) => a.category === cat && canClaimAchievement(progression, a, externalSources),
              ).length;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setActiveCategory(cat);
                  }}
                  className={`px-3 py-1.5 border-2 text-xs whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#241942] border-[#f472b6] text-white'
                      : 'bg-[#150e27] border-[#2f2250] text-[#b9add0] hover:border-[#9b5de5] hover:text-white'
                  }`}
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  <span>{dict.achievementsUi.categories[cat]}</span>
                  {readyCount > 0 && (
                    <span className="px-1 bg-[#f5c451] text-[#090612] font-mono text-[10px] tabular-nums">
                      {readyCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeCategory === 'social' && (
            <div className="border-2 border-[#4e3882] bg-[#150e27] p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Flame className="w-5 h-5 text-[#f97316] shrink-0 mt-0.5" />
                <div>
                  <div
                    className="text-xs text-[#f1ecf9]"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {dict.achievementsUi.socialSaluteTitle}
                  </div>
                  <p className="mt-1 text-xs text-[#b9add0]">
                    {dict.achievementsUi.socialSaluteBody}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSalute}
                className="pixel-btn-primary px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {dict.achievementsUi.socialSaluteCta}
              </button>
            </div>
          )}

          {/* Achievement Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredAchievements.map((ach) => {
              const copy = dict.achievementsUi.items[ach.localeKey] ?? {
                title: ach.id,
                description: '',
              };
              const claimed = progression.claimedAchievementIds.includes(ach.id);
              const claimable = canClaimAchievement(progression, ach, externalSources);
              const val = getAchievementMetricValue(ach.metric, progression, externalSources);
              const clamped = Math.min(ach.targetCount, val);
              const pct = Math.min(100, Math.round((clamped / Math.max(1, ach.targetCount)) * 100));
              const cosmetic = ach.rewards.cosmeticRewardId
                ? getCosmeticRewardById(ach.rewards.cosmeticRewardId)
                : undefined;

              return (
                <div
                  key={ach.id}
                  className={`border-2 p-3.5 flex flex-col justify-between gap-3 ${
                    claimed
                      ? 'border-[#4ade80]/50 bg-[#0d1c16]'
                      : claimable
                        ? 'border-[#f5c451] bg-[#1d1433]'
                        : 'border-[#2f2250] bg-[#0f0a1d]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="border border-[#4e3882] bg-[#150e27] px-1.5 py-0.5 text-[10px] font-mono text-[#38bdf8]">
                            {t('achievementsUi.tierTemplate', { tier: ach.tier })}
                          </span>
                          <h3
                            className="text-xs sm:text-sm text-[#f1ecf9]"
                            style={{ fontFamily: 'var(--font-pixel)' }}
                          >
                            {copy.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs text-[#b9add0]">{copy.description}</p>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-[#f5c451] shrink-0">
                        {formatNumber(clamped)}/{formatNumber(ach.targetCount)}
                      </span>
                    </div>

                    <div className="h-2.5 w-full border border-[#2f2250] bg-[#090612] overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          claimed ? 'bg-[#4ade80]' : claimable ? 'bg-[#f5c451]' : 'bg-[#38bdf8]'
                        }`}
                        style={{ width: `${claimed ? 100 : pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2f2250] pt-2.5 text-[11px]">
                    <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                      {ach.rewards.gold && (
                        <span className="inline-flex items-center gap-1 text-[#f5c451]">
                          <Coins className="w-3 h-3" />+{formatNumber(ach.rewards.gold)}
                        </span>
                      )}
                      {ach.rewards.gems && (
                        <span className="inline-flex items-center gap-1 text-[#38bdf8]">
                          <Gem className="w-3 h-3" />+{formatNumber(ach.rewards.gems)}
                        </span>
                      )}
                      {cosmetic && (
                        <span
                          className="border px-1.5 py-0.5 text-[10px]"
                          style={{ borderColor: cosmetic.accentHex, color: cosmetic.accentHex }}
                        >
                          {dict.achievementsUi.rewards[cosmetic.localeKey]?.name ?? cosmetic.id}
                        </span>
                      )}
                    </div>

                    {claimed ? (
                      <span className="border border-[#4ade80] bg-[#0e241b] px-2.5 py-1 text-[10px] font-mono text-[#4ade80] whitespace-nowrap shrink-0">
                        {dict.achievementsUi.claimedBadge}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!claimable}
                        onClick={() => handleClaimAchievement(ach.id, copy.title)}
                        className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 ${
                          claimable
                            ? 'pixel-btn-primary cursor-pointer'
                            : 'pixel-btn-secondary opacity-45 cursor-not-allowed'
                        }`}
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {claimable ? dict.achievementsUi.claimCta : dict.achievementsUi.lockedBadge}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="pixel-panel p-4 sm:p-5 space-y-5">
          {/* Active Cosmetic Loadout Readout */}
          <div className="border-2 border-[#4e3882] bg-[#150e27] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-[#f5c451]" />
                <span
                  className="text-xs text-[#f1ecf9]"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {dict.achievementsUi.activeLoadoutTitle}
                </span>
              </div>
              <span className="text-[11px] text-[#b9add0]">
                {dict.achievementsUi.wardrobeSubtitle}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              {[
                { label: dict.achievementsUi.rewardCategories.title, def: activeTitleDef },
                { label: dict.achievementsUi.rewardCategories.avatar, def: activeAvatarDef },
                { label: dict.achievementsUi.rewardCategories.frame, def: activeFrameDef },
                { label: dict.achievementsUi.rewardCategories.skin, def: activeSkinDef },
                { label: dict.achievementsUi.rewardCategories.emblem, def: activeEmblemDef },
                { label: dict.achievementsUi.rewardCategories.effect, def: activeEffectDef },
              ].map((slot) => (
                <div
                  key={slot.label}
                  className="border-2 bg-[#0f0a1d] p-2.5"
                  style={{ borderColor: slot.def?.accentHex ?? '#2f2250' }}
                >
                  <div className="text-[10px] text-[#82739d]">{slot.label}</div>
                  <div
                    className="mt-1 text-[11px] truncate"
                    style={{ color: slot.def?.accentHex ?? '#b9add0' }}
                  >
                    {slot.def
                      ? dict.achievementsUi.rewards[slot.def.localeKey]?.name ?? slot.def.id
                      : dict.achievementsUi.emptySlotLabel}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 7 Cosmetic & Trophy Categories */}
          <div className="flex flex-wrap gap-1.5">
            {REWARD_CATEGORIES.map((cat) => {
              const active = cat === activeRewardCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setActiveRewardCategory(cat);
                  }}
                  className={`px-3 py-1.5 border-2 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#241942] border-[#f5c451] text-white'
                      : 'bg-[#150e27] border-[#2f2250] text-[#b9add0] hover:text-white'
                  }`}
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {dict.achievementsUi.rewardCategories[cat]}
                </button>
              );
            })}
          </div>

          {/* Items Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredRewards.map((rw) => {
              const unlocked = progression.unlockedRewardIds.includes(rw.id);
              const equipped = isRewardEquipped(rw.id, rw.category);
              const copy = dict.achievementsUi.rewards[rw.localeKey] ?? {
                name: rw.id,
                description: '',
              };

              return (
                <div
                  key={rw.id}
                  className={`border-2 p-3.5 flex flex-col justify-between gap-3 ${
                    equipped
                      ? 'bg-[#241942] border-[#f5c451]'
                      : unlocked
                        ? 'bg-[#150e27] border-[#4e3882]'
                        : 'bg-[#090612] border-[#2f2250] opacity-75'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {rw.avatarCharacterId ? (
                      <PixelSpritePortrait
                        characterId={rw.avatarCharacterId}
                        ariaLabel={copy.name}
                        className="w-12 h-12 shrink-0"
                      />
                    ) : (
                      <div
                        className="w-10 h-10 border-2 bg-[#0f0a1d] flex items-center justify-center shrink-0"
                        style={{ borderColor: rw.accentHex }}
                      >
                        {rw.category === 'trophy' ? (
                          <Award className="w-5 h-5" style={{ color: rw.accentHex }} />
                        ) : (
                          <Sparkles className="w-5 h-5" style={{ color: rw.accentHex }} />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="text-[10px] font-mono" style={{ color: rw.accentHex }}>
                        {dict.heroes.rarities[rw.rarity]}
                      </div>
                      <h3
                        className="text-xs text-[#f1ecf9]"
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {copy.name}
                      </h3>
                      <p className="text-[11px] text-[#b9add0] leading-snug">{copy.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#2f2250] pt-2.5 text-[11px]">
                    <span
                      className={`px-2 py-0.5 border font-mono text-[10px] ${
                        equipped
                          ? 'border-[#f5c451] text-[#f5c451]'
                          : unlocked
                            ? 'border-[#4ade80] text-[#4ade80]'
                            : 'border-[#2f2250] text-[#82739d]'
                      }`}
                    >
                      {equipped
                        ? dict.achievementsUi.equippedBadge
                        : unlocked
                          ? dict.achievementsUi.unlockedBadge
                          : dict.achievementsUi.cosmeticLockedBadge}
                    </span>

                    {rw.category === 'trophy' ? (
                      <span className="text-[10px] text-[#82739d]">
                        {dict.achievementsUi.trophyDisplayNote}
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() =>
                          equipCosmetic(equipped ? null : rw.id, rw.category)
                        }
                        className={`px-3 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                          equipped ? 'pixel-btn-secondary' : 'pixel-btn-primary'
                        }`}
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {equipped ? (
                          dict.achievementsUi.unequipCta
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            {dict.achievementsUi.equipCta}
                          </span>
                        )}
                      </button>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#82739d]" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

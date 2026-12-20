import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Compass,
  Coins,
  Gem,
  Lock,
  RefreshCw,
  ScrollText,
  Shield,
  Sparkles,
} from 'lucide-react';
import { soundFX } from '../../game/audio';
import { getItemDefinition } from '../../modules/inventory';
import { translateEntityName, translateItemName, useI18n } from '../../modules/localization';
import { useIdle } from '../../modules/idle';
import {
  QUEST_CATALOG,
  STORY_CHAPTER_CATALOG,
  canClaimQuest,
  getCosmeticRewardById,
  getPetById,
  getQuestById,
  getQuestMetricValue,
  isQuestClaimed,
  isQuestPrerequisiteMet,
  useProgression,
  type QuestCategory,
  type StoryRegionLink,
} from '../../modules/progression';
import { PixelSpritePortrait } from '../components/PixelSpritePortrait';

interface StoryQuestsViewProps {
  onOpenWorldMap: () => void;
  onOpenTower: () => void;
}

const QUEST_CATEGORIES: readonly QuestCategory[] = [
  'main_story',
  'daily',
  'weekly',
  'exploration',
  'hero_dev',
  'forge',
  'dungeon',
  'guild',
];

function formatUtcCountdown(nowMs: number): string {
  const now = new Date(nowMs);
  const nextMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
  );
  const diffSec = Math.max(0, Math.floor((nextMidnight - nowMs) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StoryQuestsView({ onOpenWorldMap, onOpenTower }: StoryQuestsViewProps) {
  const { dict, locale, formatNumber, t } = useI18n();
  const { idleState } = useIdle();
  const {
    progression,
    externalSources,
    serverTimeVerified,
    syncServerClockNow,
    claimQuest,
    performGuildTribute,
  } = useProgression();

  const [activeCategory, setActiveCategory] = useState<QuestCategory>('main_story');
  const [selectedChapterNum, setSelectedChapterNum] = useState<number>(1);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [syncingClock, setSyncingClock] = useState(false);
  const [clockTick, setClockTick] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setClockTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const serverAlignedMs =
    progression.lastServerTimestampMs !== null
      ? Math.max(progression.lastServerTimestampMs, clockTick)
      : clockTick;
  const countdownHms = formatUtcCountdown(serverAlignedMs);

  const selectedChapter =
    STORY_CHAPTER_CATALOG.find((c) => c.chapterNumber === selectedChapterNum) ??
    STORY_CHAPTER_CATALOG[0];
  const chapterQuest = getQuestById(selectedChapter.questId);
  const chapterCopy = dict.storyUi.chapters[selectedChapter.localeKey as keyof typeof dict.storyUi.chapters];
  const chapterClaimed = chapterQuest ? isQuestClaimed(progression, chapterQuest) : false;
  const chapterReady = chapterQuest ? canClaimQuest(progression, chapterQuest, externalSources) : false;
  const chapterPrereq = chapterQuest ? isQuestPrerequisiteMet(progression, chapterQuest) : true;
  const chapterRewardDef = selectedChapter.unlockRewardId
    ? getCosmeticRewardById(selectedChapter.unlockRewardId)
    : undefined;

  const filteredQuests = QUEST_CATALOG.filter((q) => q.category === activeCategory).sort(
    (a, b) => a.order - b.order,
  );

  const handleNavigateRegion = (region: StoryRegionLink) => {
    soundFX.playUiClick();
    if (region === 'tower') {
      onOpenTower();
    } else {
      onOpenWorldMap();
    }
  };

  const handleClaimQuest = (questId: string, title: string) => {
    const res = claimQuest(questId);
    if (!res.ok) return;
    setNotice({
      kind: 'ok',
      text: t('questsUi.claimSuccessNotice', { title }),
    });
  };

  const handleGuildTribute = () => {
    const res = performGuildTribute();
    if (!res.ok) {
      setNotice({ kind: 'err', text: dict.questsUi.insufficientGoldError });
      return;
    }
    setNotice({ kind: 'ok', text: dict.questsUi.guildTributeSuccess });
  };

  const handleManualSync = async () => {
    soundFX.playUiClick();
    setSyncingClock(true);
    try {
      await syncServerClockNow();
    } finally {
      setSyncingClock(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Gothic Story Chronicle Panel */}
      <section className="pixel-frame-ornate p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b-2 border-[#2f2250] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <ScrollText className="w-5 h-5 text-[#f472b6]" />
              <h1
                className="text-base sm:text-lg text-[#f1ecf9] tracking-wide"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {dict.storyUi.heading}
              </h1>
            </div>
            <p className="mt-1 text-xs text-[#b9add0]">{dict.storyUi.subtitle}</p>
          </div>
          <div className="border-2 border-[#f5c451]/60 bg-[#150e27] px-3 py-1.5 text-xs text-[#f5c451] whitespace-nowrap shrink-0">
            {dict.storyUi.commanderLabel}
          </div>
        </div>

        {/* 7 Chapter Horizontal Timeline */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {STORY_CHAPTER_CATALOG.map((ch) => {
            const q = getQuestById(ch.questId);
            const done = q ? isQuestClaimed(progression, q) : false;
            const ready = q ? canClaimQuest(progression, q, externalSources) : false;
            const open = q ? isQuestPrerequisiteMet(progression, q) : true;
            const active = ch.chapterNumber === selectedChapter.chapterNumber;
            const copy = dict.storyUi.chapters[ch.localeKey as keyof typeof dict.storyUi.chapters];

            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setSelectedChapterNum(ch.chapterNumber);
                }}
                className={`p-2 border-2 text-left cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#241942] border-[#f5c451]'
                    : done
                      ? 'bg-[#0e241b] border-[#4ade80]/70 hover:border-[#4ade80]'
                      : ready
                        ? 'bg-[#26142e] border-[#f472b6] hover:border-[#f5c451]'
                        : open
                          ? 'bg-[#150e27] border-[#4e3882] hover:border-[#9b5de5]'
                          : 'bg-[#090612] border-[#2f2250] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                  <span style={{ fontFamily: 'var(--font-pixel)' }} className="text-[#f1ecf9]">
                    {t('storyUi.chapterLabel', { num: ch.chapterNumber })}
                  </span>
                  {done ? (
                    <Check className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />
                  ) : !open ? (
                    <Lock className="w-3 h-3 text-[#82739d] shrink-0" />
                  ) : ready ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />
                  ) : null}
                </div>
                <div className="mt-1 text-[11px] text-[#b9add0] line-clamp-1">{copy.title}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Chapter Narrative Dispatch */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 border-2 border-[#2f2250] bg-[#0f0a1d] p-4">
          <div className="md:col-span-8 flex items-start gap-3">
            <div className="border-2 border-[#f472b6]/70 bg-[#150e27] p-1 shrink-0">
              <PixelSpritePortrait
                characterId={selectedChapter.speakerHeroId}
                ariaLabel={translateEntityName(
                  selectedChapter.speakerHeroId,
                  selectedChapter.speakerHeroId,
                  locale,
                )}
                className="w-12 h-12"
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="border border-[#4e3882] bg-[#150e27] px-2 py-0.5 text-[#38bdf8]">
                  {dict.storyUi.regionNames[selectedChapter.regionId]}
                </span>
                <span className="text-[#82739d]">
                  {dict.storyUi.speakerPrefix}{' '}
                  {translateEntityName(
                    selectedChapter.speakerHeroId,
                    selectedChapter.speakerHeroId,
                    locale,
                  )}
                </span>
                <span
                  className={`px-2 py-0.5 border text-[10px] font-mono ${
                    chapterClaimed
                      ? 'border-[#4ade80] text-[#4ade80] bg-[#0e241b]'
                      : chapterReady
                        ? 'border-[#f472b6] text-[#f472b6] bg-[#26142e]'
                        : !chapterPrereq
                          ? 'border-[#2f2250] text-[#82739d] bg-[#090612]'
                          : 'border-[#38bdf8] text-[#38bdf8] bg-[#0d1c2e]'
                  }`}
                >
                  {chapterClaimed
                    ? dict.storyUi.completedBadge
                    : chapterReady
                      ? dict.storyUi.readyBadge
                      : !chapterPrereq
                        ? dict.storyUi.lockedBadge
                        : dict.storyUi.inProgressBadge}
                </span>
              </div>
              <h2
                className="text-sm sm:text-base text-[#f1ecf9]"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {chapterCopy.title}
              </h2>
              <p className="text-xs leading-relaxed text-[#b9add0]">{chapterCopy.chronicle}</p>
            </div>
          </div>

          <div className="md:col-span-4 flex flex-col justify-between gap-3 border-t md:border-t-0 md:border-l border-[#2f2250] pt-3 md:pt-0 md:pl-4">
            <div className="space-y-1 text-xs">
              <div className="text-[#82739d]">{dict.storyUi.rewardLabel}</div>
              {chapterRewardDef && (
                <div className="font-medium" style={{ color: chapterRewardDef.accentHex }}>
                  {dict.achievementsUi.rewards[chapterRewardDef.localeKey]?.name ??
                    chapterRewardDef.id}
                </div>
              )}
              {chapterQuest && (
                <div className="font-mono tabular-nums text-[11px] text-[#b9add0]">
                  +{formatNumber(chapterQuest.rewards.gold ?? 0)} {dict.topbar.goldLabel} · +
                  {formatNumber(chapterQuest.rewards.gems ?? 0)} {dict.topbar.gemsLabel}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleNavigateRegion(selectedChapter.regionId)}
                className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#4ade80]" />
                <span>{dict.storyUi.goToRegionCta}</span>
              </button>

              {chapterQuest && chapterReady && !chapterClaimed && (
                <button
                  type="button"
                  onClick={() => handleClaimQuest(chapterQuest.id, chapterCopy.title)}
                  className="pixel-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{dict.storyUi.claimChapterCta}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Quest Board & Server Time Reset Banner */}
      <section className="pixel-panel p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b-2 border-[#2f2250] pb-3">
          <div>
            <h2
              className="text-sm sm:text-base text-[#f1ecf9]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.questsUi.heading}
            </h2>
            <p className="mt-1 text-xs text-[#b9add0]">{dict.questsUi.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
            <div
              className={`border-2 px-2.5 py-1 flex items-center gap-1.5 ${
                serverTimeVerified
                  ? 'border-[#4ade80]/70 bg-[#0e241b] text-[#86efac]'
                  : 'border-[#f5c451]/60 bg-[#231908] text-[#fde68a]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {serverTimeVerified
                  ? dict.questsUi.serverClockVerified
                  : dict.questsUi.guestClockLocal}
              </span>
            </div>
            <div className="border-2 border-[#2f2250] bg-[#0f0a1d] px-2.5 py-1 text-[#38bdf8]">
              {t('questsUi.utcCountdownTemplate', { hms: countdownHms })}
            </div>
            <button
              type="button"
              disabled={syncingClock}
              onClick={() => void handleManualSync()}
              className="pixel-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${syncingClock ? 'animate-spin' : ''}`} />
              <span>{dict.questsUi.syncClockCta}</span>
            </button>
          </div>
        </div>

        {/* Reset Key Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#82739d]">
          <div className="flex flex-wrap gap-3">
            <span>
              {t('questsUi.dailyResetLabel', { key: progression.counters.dailyDateKey })}
            </span>
            <span>
              {t('questsUi.weeklyResetLabel', { key: progression.counters.weeklyKey })}
            </span>
          </div>
          <div>
            {dict.topbar.goldLabel}:{' '}
            <span className="text-[#f5c451]">{formatNumber(idleState.gold)}</span>
          </div>
        </div>

        {notice && (
          <div
            className={`border-2 px-3 py-2 text-xs ${
              notice.kind === 'ok'
                ? 'border-[#4ade80] bg-[#0e241b] text-[#86efac]'
                : 'border-[#f43f5e] bg-[#240a16] text-[#fda4af]'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* 8-Category Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {QUEST_CATEGORIES.map((cat) => {
            const active = cat === activeCategory;
            const catQuests = QUEST_CATALOG.filter((q) => q.category === cat);
            const readyCount = catQuests.filter((q) =>
              canClaimQuest(progression, q, externalSources),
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
                <span>{dict.questsUi.categories[cat]}</span>
                {readyCount > 0 && (
                  <span className="px-1 bg-[#f5c451] text-[#090612] font-mono text-[10px] tabular-nums">
                    {readyCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Dedicated Guild Tribute Action Panel when viewing Guild Quests */}
        {activeCategory === 'guild' && (
          <div className="border-2 border-[#4e3882] bg-[#150e27] p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Shield className="w-5 h-5 text-[#f5c451] shrink-0 mt-0.5" />
              <div>
                <div
                  className="text-xs text-[#f1ecf9]"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {dict.questsUi.guildTributeTitle}
                </div>
                <p className="mt-1 text-xs text-[#b9add0]">{dict.questsUi.guildTributeBody}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGuildTribute}
              className="pixel-btn-primary px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.questsUi.guildTributeCta}
            </button>
          </div>
        )}

        {/* Quest Rows */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredQuests.map((quest) => {
            const copy = dict.questsUi.items[quest.localeKey] ?? {
              title: quest.id,
              description: '',
            };
            const claimed = isQuestClaimed(progression, quest);
            const prereqMet = isQuestPrerequisiteMet(progression, quest);
            const current = getQuestMetricValue(quest.metric, progression, externalSources);
            const clamped = Math.min(quest.targetCount, current);
            const pct = Math.min(100, Math.round((clamped / Math.max(1, quest.targetCount)) * 100));
            const claimable = canClaimQuest(progression, quest, externalSources);
            const prereqDef = quest.prerequisiteQuestId
              ? getQuestById(quest.prerequisiteQuestId)
              : undefined;
            const prereqTitle = prereqDef
              ? dict.questsUi.items[prereqDef.localeKey]?.title ?? prereqDef.id
              : '';
            const cosmeticDef = quest.rewards.cosmeticRewardId
              ? getCosmeticRewardById(quest.rewards.cosmeticRewardId)
              : undefined;
            const petDef = quest.rewards.unlockPetId
              ? getPetById(quest.rewards.unlockPetId)
              : undefined;

            return (
              <div
                key={quest.id}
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
                      <h3
                        className="text-xs sm:text-sm text-[#f1ecf9]"
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {copy.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#b9add0]">{copy.description}</p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[#38bdf8] shrink-0">
                      {formatNumber(clamped)}/{formatNumber(quest.targetCount)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-2.5 w-full border border-[#2f2250] bg-[#090612] overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        claimed ? 'bg-[#4ade80]' : claimable ? 'bg-[#f5c451]' : 'bg-[#9b5de5]'
                      }`}
                      style={{ width: `${claimed ? 100 : pct}%` }}
                    />
                  </div>

                  {!prereqMet && (
                    <div className="flex items-center gap-1.5 text-[11px] text-[#fda4af]">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {t('questsUi.prerequisiteLockedTemplate', { name: prereqTitle })}
                      </span>
                    </div>
                  )}
                </div>

                {/* Rewards & Action */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2f2250] pt-2.5 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[#b9add0]">
                    {quest.rewards.gold && (
                      <span className="inline-flex items-center gap-1 text-[#f5c451]">
                        <Coins className="w-3 h-3" />+{formatNumber(quest.rewards.gold)}
                      </span>
                    )}
                    {quest.rewards.gems && (
                      <span className="inline-flex items-center gap-1 text-[#38bdf8]">
                        <Gem className="w-3 h-3" />+{formatNumber(quest.rewards.gems)}
                      </span>
                    )}
                    {quest.rewards.items?.map((it) => {
                      const def = getItemDefinition(it.itemId);
                      return (
                        <span key={it.itemId} className="text-[#86efac]">
                          {def ? translateItemName(def.id, def.localeKey, locale) : it.itemId} x
                          {it.quantity}
                        </span>
                      );
                    })}
                    {cosmeticDef && (
                      <span
                        className="border px-1.5 py-0.5 text-[10px]"
                        style={{
                          borderColor: cosmeticDef.accentHex,
                          color: cosmeticDef.accentHex,
                        }}
                      >
                        {dict.achievementsUi.rewards[cosmeticDef.localeKey]?.name ?? cosmeticDef.id}
                      </span>
                    )}
                    {petDef && (
                      <span className="border border-[#f472b6] px-1.5 py-0.5 text-[10px] text-[#f472b6]">
                        {dict.petsUi.pets[petDef.localeKey as keyof typeof dict.petsUi.pets]?.name ??
                          petDef.id}
                      </span>
                    )}
                  </div>

                  {claimed ? (
                    <span className="border border-[#4ade80] bg-[#0e241b] px-2.5 py-1 text-[10px] font-mono text-[#4ade80] whitespace-nowrap shrink-0">
                      {dict.questsUi.claimedBadge}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!claimable}
                      onClick={() => handleClaimQuest(quest.id, copy.title)}
                      className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 ${
                        claimable
                          ? 'pixel-btn-primary cursor-pointer'
                          : 'pixel-btn-secondary opacity-45 cursor-not-allowed'
                      }`}
                      style={{ fontFamily: 'var(--font-pixel)' }}
                    >
                      {dict.questsUi.claimCta}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

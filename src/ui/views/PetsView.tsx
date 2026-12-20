import { useState } from 'react';
import { ArrowUpCircle, Lock, PawPrint, Sparkles, Swords } from 'lucide-react';
import { soundFX } from '../../game/audio';
import type { FullStatBundle, StatKey } from '../../modules/equipment/types';
import { useIdle } from '../../modules/idle';
import { getItemDefinition } from '../../modules/inventory';
import { translateItemName, useI18n } from '../../modules/localization';
import {
  PET_CATALOG,
  computeActivePetCombatBonuses,
  computePetPassiveBonuses,
  getPetById,
  getPetUpgradeCost,
  useProgression,
} from '../../modules/progression';
import { PixelSpritePortrait } from '../components/PixelSpritePortrait';

const FLAT_STAT_KEYS = new Set<StatKey>(['attack', 'defense', 'hp']);

export function PetsView() {
  const { dict, locale, formatNumber, formatPercent, t } = useI18n();
  const { idleState } = useIdle();
  const {
    progression,
    unlockPetById,
    upgradePetById,
    toggleEquipPet,
  } = useProgression();

  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const activePetDef = progression.activePetId ? getPetById(progression.activePetId) : undefined;
  const activePetOwned = progression.activePetId
    ? progression.ownedPets[progression.activePetId]
    : undefined;
  const liveBonus = computeActivePetCombatBonuses(progression);

  const formatStatBonus = (statKey: StatKey, val: number): string => {
    if (FLAT_STAT_KEYS.has(statKey)) {
      return `+${formatNumber(Math.round(val))}`;
    }
    return `+${formatPercent(val, 1)}`;
  };

  const handleUnlock = (petId: string) => {
    const res = unlockPetById(petId);
    if (!res.ok) {
      const errKey = (res.reason ?? 'NOT_FOUND') as keyof typeof dict.petsUi.errors;
      setNotice({
        kind: 'err',
        text: dict.petsUi.errors[errKey] ?? dict.errors.generic,
      });
      return;
    }
    setNotice({ kind: 'ok', text: dict.petsUi.unlockedNotice });
  };

  const handleUpgrade = (petId: string) => {
    const res = upgradePetById(petId);
    if (!res.ok) {
      const errKey = (res.reason ?? 'NOT_FOUND') as keyof typeof dict.petsUi.errors;
      setNotice({
        kind: 'err',
        text: dict.petsUi.errors[errKey] ?? dict.errors.generic,
      });
      return;
    }
    setNotice({ kind: 'ok', text: dict.petsUi.upgradedNotice });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header & Active Companion Summary */}
      <header className="pixel-panel p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b-2 border-[#2f2250] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <PawPrint className="w-5 h-5 text-[#f472b6]" />
              <h1
                className="text-base sm:text-lg text-[#f1ecf9] tracking-wide"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {dict.petsUi.heading}
              </h1>
            </div>
            <p className="mt-1 text-xs text-[#b9add0]">{dict.petsUi.subtitle}</p>
          </div>
          <div className="border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-1.5 font-mono text-xs tabular-nums text-[#f5c451] shrink-0">
            {dict.topbar.goldLabel}: {formatNumber(idleState.gold)}
          </div>
        </div>

        {/* Active Deployed Companion + Squad Passive Stats */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6 border-2 border-[#4e3882] bg-[#150e27] p-3.5">
            <div className="text-[11px] text-[#82739d] mb-2">{dict.petsUi.activeCompanionTitle}</div>
            {activePetDef && activePetOwned ? (
              <div className="flex items-center gap-3">
                <PixelSpritePortrait
                  characterId={activePetDef.characterId}
                  ariaLabel={
                    dict.petsUi.pets[activePetDef.localeKey as keyof typeof dict.petsUi.pets].name
                  }
                  className="w-14 h-14 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-sm text-[#f1ecf9]"
                      style={{ fontFamily: 'var(--font-pixel)' }}
                    >
                      {
                        dict.petsUi.pets[activePetDef.localeKey as keyof typeof dict.petsUi.pets]
                          .name
                      }
                    </span>
                    <span className="border border-[#f5c451] px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-[#f5c451]">
                      {t('petsUi.levelTemplate', {
                        level: activePetOwned.level,
                        max: activePetDef.maxLevel,
                      })}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#b9add0]">
                    {
                      dict.petsUi.pets[activePetDef.localeKey as keyof typeof dict.petsUi.pets]
                        .title
                    }{' '}
                    ·{' '}
                    {activePetDef.hasBattlefieldSprite
                      ? dict.petsUi.battlefieldSpriteBadge
                      : dict.petsUi.sanctumRelicBadge}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#b9add0]">{dict.petsUi.noActiveCompanion}</p>
            )}
          </div>

          <div className="md:col-span-6 border-2 border-[#2f2250] bg-[#0f0a1d] p-3.5">
            <div className="text-[11px] text-[#38bdf8] mb-2">
              {dict.petsUi.squadBonusSummaryTitle}
            </div>
            {liveBonus ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                {(Object.entries(liveBonus) as Array<[StatKey, number]>).map(([statKey, value]) => (
                  <div
                    key={statKey}
                    className="border border-[#2f2250] bg-[#150e27] px-2 py-1 flex items-center justify-between gap-1"
                  >
                    <span className="text-[11px] text-[#b9add0] truncate">
                      {dict.inventoryUi.stats[statKey]}
                    </span>
                    <span className="text-[#4ade80]">{formatStatBonus(statKey, value)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#82739d]">{dict.petsUi.noActiveCompanion}</p>
            )}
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
      </header>

      {/* Pet Catalog Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PET_CATALOG.map((pet) => {
          const owned = progression.ownedPets[pet.id];
          const isDeployed = progression.activePetId === pet.id;
          const level = owned?.level ?? 1;
          const copy = dict.petsUi.pets[pet.localeKey as keyof typeof dict.petsUi.pets];
          const skillCopy =
            dict.petsUi.skills[pet.skill.localeKey as keyof typeof dict.petsUi.skills];
          const bonuses: Partial<FullStatBundle> = computePetPassiveBonuses(pet, level);
          const nextBonuses: Partial<FullStatBundle> | null =
            owned && owned.level < pet.maxLevel
              ? computePetPassiveBonuses(pet, level + 1)
              : null;
          const upgradeCost = owned ? getPetUpgradeCost(pet, owned.level) : null;
          const unlockMatDef = pet.unlockMaterial
            ? getItemDefinition(pet.unlockMaterial.itemId)
            : undefined;
          const upgMatDef = upgradeCost?.materialId
            ? getItemDefinition(upgradeCost.materialId)
            : undefined;

          return (
            <article
              key={pet.id}
              className={`pixel-panel p-4 flex flex-col justify-between gap-4 border-2 ${
                isDeployed
                  ? 'border-[#f5c451]'
                  : owned
                    ? 'border-[#4e3882]'
                    : 'border-[#2f2250]'
              }`}
            >
              <div className="space-y-3">
                {/* Identity Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <PixelSpritePortrait
                      characterId={pet.characterId}
                      ariaLabel={copy.name}
                      className="w-16 h-16 shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="border border-[#4e3882] bg-[#150e27] px-1.5 py-0.5 text-[#38bdf8]">
                          {dict.heroes.rarities[pet.rarity]}
                        </span>
                        <span className="border border-[#2f2250] bg-[#0f0a1d] px-1.5 py-0.5 text-[#b9add0]">
                          {dict.heroes.elements[pet.element]}
                        </span>
                        <span className="border border-[#2f2250] bg-[#0f0a1d] px-1.5 py-0.5 text-[#f472b6]">
                          {pet.hasBattlefieldSprite
                            ? dict.petsUi.battlefieldSpriteBadge
                            : dict.petsUi.sanctumRelicBadge}
                        </span>
                      </div>
                      <h2
                        className="text-sm text-[#f1ecf9]"
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {copy.name}
                      </h2>
                      <div className="text-[11px] text-[#f5c451]">{copy.title}</div>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 border font-mono text-[10px] shrink-0 ${
                      isDeployed
                        ? 'border-[#f5c451] bg-[#231908] text-[#f5c451]'
                        : owned
                          ? 'border-[#4ade80] bg-[#0e241b] text-[#4ade80]'
                          : 'border-[#2f2250] bg-[#090612] text-[#82739d]'
                    }`}
                  >
                    {isDeployed
                      ? dict.petsUi.deployedBadge
                      : owned
                        ? t('petsUi.levelTemplate', { level: owned.level, max: pet.maxLevel })
                        : dict.petsUi.lockedBadge}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#b9add0]">{copy.description}</p>

                {/* Skill Block */}
                <div className="border-2 border-[#2f2250] bg-[#0f0a1d] p-2.5 space-y-1 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#38bdf8]">
                      <Sparkles className="w-3.5 h-3.5" />
                      {skillCopy.name}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#82739d]">
                      {t('petsUi.cooldownTemplate', { sec: pet.skill.cooldownSec })} ·{' '}
                      {t('petsUi.powerBonusTemplate', { pct: pet.skill.powerBonusPct })}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#b9add0]">{skillCopy.description}</p>
                </div>

                {/* Passive Bonuses Block */}
                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
                    {dict.petsUi.passiveBonusesTitle}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-xs font-mono tabular-nums">
                    {(Object.entries(bonuses) as Array<[StatKey, number]>).map(([k, val]) => {
                      const nextVal = nextBonuses?.[k];
                      return (
                        <div
                          key={k}
                          className="border border-[#2f2250] bg-[#150e27] px-2 py-1 flex items-center justify-between gap-1"
                        >
                          <span className="text-[11px] text-[#b9add0] truncate">
                            {dict.inventoryUi.stats[k]}
                          </span>
                          <span className="text-[#4ade80]">
                            {formatStatBonus(k, val)}
                            {nextVal !== undefined && nextVal > val ? (
                              <span className="text-[#38bdf8] text-[10px]">
                                {' '}
                                → {formatStatBonus(k, nextVal)}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Costs & Action Footer */}
              <div className="border-t-2 border-[#2f2250] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                {!owned ? (
                  <>
                    <div className="space-y-0.5 text-[11px] font-mono tabular-nums text-[#b9add0]">
                      <div>
                        {dict.petsUi.unlockCostLabel}:{' '}
                        <span className="text-[#f5c451]">
                          {formatNumber(pet.unlockGoldCost)} {dict.topbar.goldLabel}
                        </span>
                        {unlockMatDef && pet.unlockMaterial && (
                          <span className="text-[#86efac]">
                            {' '}
                            ·{' '}
                            {translateItemName(
                              unlockMatDef.id,
                              unlockMatDef.localeKey,
                              locale,
                            )}{' '}
                            x{pet.unlockMaterial.quantity}
                          </span>
                        )}
                      </div>
                      {pet.unlockStoryChapterReq && (
                        <div className="text-[#fda4af] inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          {t('petsUi.storyReqTemplate', { chapter: pet.unlockStoryChapterReq })}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUnlock(pet.id)}
                      className="pixel-btn-primary px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                      style={{ fontFamily: 'var(--font-pixel)' }}
                    >
                      {dict.petsUi.unlockCta}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="text-[11px] font-mono tabular-nums text-[#b9add0]">
                      {owned.level >= pet.maxLevel ? (
                        <span className="text-[#f5c451]">{dict.petsUi.maxLevelBadge}</span>
                      ) : upgradeCost ? (
                        <>
                          {dict.petsUi.upgradeCostLabel}:{' '}
                          <span className="text-[#f5c451]">
                            {formatNumber(upgradeCost.gold)} {dict.topbar.goldLabel}
                          </span>
                          {upgMatDef && upgradeCost.materialQty > 0 && (
                            <span className="text-[#86efac]">
                              {' '}
                              · {translateItemName(upgMatDef.id, upgMatDef.localeKey, locale)} x
                              {upgradeCost.materialQty}
                            </span>
                          )}
                        </>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {owned.level < pet.maxLevel && (
                        <button
                          type="button"
                          onClick={() => handleUpgrade(pet.id)}
                          className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                          style={{ fontFamily: 'var(--font-pixel)' }}
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5 text-[#38bdf8]" />
                          <span>{dict.petsUi.upgradeCta}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          toggleEquipPet(pet.id);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                          isDeployed ? 'pixel-btn-secondary' : 'pixel-btn-primary'
                        }`}
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>{isDeployed ? dict.petsUi.recallCta : dict.petsUi.deployCta}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}

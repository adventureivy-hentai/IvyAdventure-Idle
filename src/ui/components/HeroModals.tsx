import { useState } from 'react';
import { ArrowDown, ArrowUp, Lock, Shield, Sparkles, Swords, X } from 'lucide-react';
import { HERO_PASSIVES, HERO_SKILLS, type HeroHudSnapshot } from '../../game/combat';
import { EQUIPMENT_SLOTS } from '../../modules/equipment/types';
import { getHeroById, type HeroLocaleKey } from '../../modules/heroes';
import { getItemDefinition, useInventory } from '../../modules/inventory';
import { useI18n } from '../../modules/localization';
import { soundFX } from '../../game/audio';
import { PixelSpritePortrait } from './PixelSpritePortrait';

interface HeroDetailsModalProps {
  hero: HeroHudSnapshot;
  focusEquip?: boolean;
  onClose: () => void;
  onOpenInventory: () => void;
}

export function HeroDetailsModal({
  hero,
  focusEquip = false,
  onClose,
  onOpenInventory,
}: HeroDetailsModalProps) {
  const { dict, t, formatNumber, formatDecimal, formatPercent, formatDurationSec } = useI18n();
  const { getHeroSummary } = useInventory();
  const def = getHeroById(hero.characterId);
  const rosterEntry = def ? dict.heroes.roster[def.localeKey as HeroLocaleKey] : null;
  const displayName = rosterEntry?.name ?? hero.name;
  const skills = HERO_SKILLS[hero.characterId] ?? [];
  const passives = HERO_PASSIVES[hero.characterId] ?? [];
  const gearSummary = getHeroSummary(hero.characterId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto pixel-frame-ornate p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#2f2250] pb-3">
          <div className="flex items-center gap-3">
            <PixelSpritePortrait
              characterId={hero.characterId}
              ariaLabel={hero.name}
              className="w-16 h-16 shrink-0 [&_img]:h-16 [&_img]:w-16 [&_img]:object-cover [&_div]:h-16 [&_div]:w-16"
            />
            <div>
              <h3
                className="text-base text-[#f1ecf9]"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {displayName}
              </h3>
              {rosterEntry && <p className="text-xs text-[#f472b6]">{rosterEntry.title}</p>}
              {def && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#b9add0]">
                  <span>{dict.heroes.roles[def.role]}</span>
                  <span className="text-[#4e3882]">·</span>
                  <span>{dict.heroes.elements[def.element]}</span>
                  <span className="text-[#4e3882]">·</span>
                  <span className="text-[#f5c451]">{dict.heroes.rarities[def.rarity]}</span>
                  <span className="text-[#4e3882]">·</span>
                  <span className="font-mono tabular-nums text-[#38bdf8]">
                    {dict.heroBar.powerShort} {formatNumber(hero.combatPower)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onClose();
            }}
            aria-label={dict.heroBar.close}
            className="text-[#82739d] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real Live Combat Stats */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[10px] text-[#82739d]">{dict.heroBar.statHp}</div>
            <div className="mt-0.5 font-mono tabular-nums text-[#4ade80]">
              {formatNumber(hero.hp)}/{formatNumber(hero.maxHp)}
            </div>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[10px] text-[#82739d]">{dict.heroBar.statAtk}</div>
            <div className="mt-0.5 font-mono tabular-nums text-[#f472b6]">{formatNumber(hero.attack)}</div>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[10px] text-[#82739d]">{dict.heroBar.statDef}</div>
            <div className="mt-0.5 font-mono tabular-nums text-[#38bdf8]">{formatNumber(hero.defense)}</div>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[10px] text-[#82739d]">{dict.heroBar.statSpd}</div>
            <div className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">{formatDecimal(hero.attackSpeed, 2)}</div>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[10px] text-[#82739d]">{dict.heroBar.statCrit}</div>
            <div className="mt-0.5 font-mono tabular-nums text-[#f5c451]">{formatPercent(hero.critRate)}</div>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[10px] text-[#82739d]">{dict.heroBar.stateLabel}</div>
            <div className="mt-0.5 font-mono text-[11px] text-[#c084fc] truncate">
              {dict.combatStates[hero.state]}
            </div>
          </div>
        </div>

        {/* Equipment Slots (highlighted if user clicked gear shortcut) */}
        <div
          className={`space-y-2 border p-3 ${
            focusEquip ? 'border-[#f5c451] bg-[#1b1233]' : 'border-[#2f2250] bg-[#150e27]/70'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className="text-xs text-[#f5c451] flex items-center gap-1.5"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              <Shield className="w-3.5 h-3.5" />
              {dict.heroBar.equipmentSlotsTitle}
            </span>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onOpenInventory();
              }}
              className="text-[11px] text-[#38bdf8] hover:underline cursor-pointer"
            >
              {dict.heroBar.goToInventory}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {EQUIPMENT_SLOTS.map((slot) => {
              const inst = gearSummary.equippedBySlot[slot];
              const itemDef = inst ? getItemDefinition(inst.itemId) : undefined;
              const itemName = itemDef
                ? dict.inventoryUi.itemNames[
                    itemDef.localeKey as keyof typeof dict.inventoryUi.itemNames
                  ] ?? itemDef.id
                : null;
              return (
                <div
                  key={slot}
                  className={`flex items-center justify-between gap-2 border px-2 py-1.5 ${
                    inst && itemDef
                      ? 'border-[#4e3882] bg-[#150e27]'
                      : 'border-dashed border-[#4e3882]/60 bg-[#0f0a1d]'
                  }`}
                >
                  <span className="text-[10px] text-[#82739d] shrink-0">
                    {dict.inventoryUi.slots[slot]}
                  </span>
                  {inst && itemName ? (
                    <span className="text-[10px] text-[#f1ecf9] truncate flex items-center gap-1">
                      {inst.locked && <Lock className="w-2.5 h-2.5 text-[#f5c451] shrink-0" />}
                      <span className="truncate">{itemName}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#5e5178]">{dict.heroBar.slotEmpty}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Skill & Passive from Real Combat Abilities */}
        {(skills.length > 0 || passives.length > 0) && (
          <div className="space-y-2">
            {skills.map((sk) => {
              const skLoc = dict.skills[sk.id];
              const parts: string[] = [];
              if (sk.powerMultiplier > 0) {
                parts.push(t('heroBar.atkPowerTemplate', { pct: formatPercent(sk.powerMultiplier) }));
              }
              if (sk.healRatio) {
                parts.push(t('heroBar.healRatioTemplate', { pct: formatPercent(sk.healRatio) }));
              }
              if (sk.shieldRatio) {
                parts.push(t('heroBar.shieldRatioTemplate', { pct: formatPercent(sk.shieldRatio) }));
              }
              if (sk.statusEffect) {
                parts.push(dict.statuses[sk.statusEffect.type]);
              }
              return (
                <div key={sk.id} className="border border-[#2f2250] bg-[#150e27] p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#f472b6] flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5" />
                      {dict.heroBar.activeSkillLabel}: {skLoc?.name ?? sk.name}
                    </span>
                    <span className="font-mono tabular-nums text-[10px] text-[#38bdf8]">
                      {dict.heroBar.cooldownLabel} {formatDurationSec(sk.cooldownMs / 1000, 1)}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#b9add0]">
                    {parts.join(' · ')}
                  </div>
                </div>
              );
            })}

            {passives.map((psv) => {
              const psvLoc = dict.passives[psv.id];
              return (
                <div key={psv.id} className="border border-[#2f2250] bg-[#150e27] p-2.5 text-xs">
                  <div className="font-medium text-[#c084fc] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    {dict.heroBar.passiveLabel}: {psvLoc?.name ?? psv.name}
                  </div>
                  <p className="mt-1 text-[11px] text-[#b9add0]">{psvLoc?.description ?? psv.description}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface FormationModalProps {
  heroes: readonly HeroHudSnapshot[];
  formationOrder: readonly string[];
  onMoveSlot: (fromIndex: number, toIndex: number) => void;
  onClose: () => void;
}

export function FormationModal({
  heroes,
  formationOrder,
  onMoveSlot,
  onClose,
}: FormationModalProps) {
  const { dict } = useI18n();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md pixel-frame-ornate p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#2f2250] pb-2.5">
          <div>
            <h3
              className="text-sm text-[#f1ecf9]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.heroBar.formationTitle}
            </h3>
            <p className="mt-0.5 text-xs text-[#b9add0]">{dict.heroBar.formationHint}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onClose();
            }}
            aria-label={dict.heroBar.close}
            className="text-[#82739d] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="space-y-2">
          {formationOrder.map((charId, idx) => {
            const hero = heroes.find((h) => h.characterId === charId);
            const def = getHeroById(charId);
            if (!hero) return null;
            const isFront = idx < 2;

            return (
              <li
                key={charId}
                className="flex items-center justify-between gap-2 border-2 border-[#2f2250] bg-[#150e27] p-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 text-center font-mono text-xs text-[#82739d]">{idx + 1}</span>
                  <PixelSpritePortrait
                    characterId={charId}
                    ariaLabel={hero.name}
                    className="w-9 h-9 shrink-0 [&_img]:h-9 [&_img]:w-9 [&_img]:object-cover [&_div]:h-9 [&_div]:w-9"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#f1ecf9] truncate">{hero.name}</div>
                    <div className="text-[10px] text-[#b9add0]">
                      {def ? dict.heroes.roles[def.role] : ''} ·{' '}
                      <span className={isFront ? 'text-[#f472b6]' : 'text-[#38bdf8]'}>
                        {isFront ? dict.heroBar.frontRow : dict.heroBar.backRow}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      soundFX.playUiClick();
                      onMoveSlot(idx, idx - 1);
                    }}
                    aria-label={dict.heroBar.moveUp}
                    className="p-1 border border-[#4e3882] bg-[#0f0a1d] text-[#f1ecf9] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === formationOrder.length - 1}
                    onClick={() => {
                      soundFX.playUiClick();
                      onMoveSlot(idx, idx + 1);
                    }}
                    aria-label={dict.heroBar.moveDown}
                    className="p-1 border border-[#4e3882] bg-[#0f0a1d] text-[#f1ecf9] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="text-[11px] leading-relaxed text-[#82739d]">
          {dict.heroBar.formationNote}
        </p>
      </div>
    </div>
  );
}

interface BestEquipModalProps {
  onClose: () => void;
  onOpenInventory: () => void;
}

export function BestEquipModal({ onClose, onOpenInventory }: BestEquipModalProps) {
  const { dict, t } = useI18n();
  const { autoEquipSquad } = useInventory();
  const [resultText, setResultText] = useState<string | null>(null);

  const handleAutoEquip = () => {
    soundFX.playUiClick();
    const count = autoEquipSquad();
    setResultText(
      count > 0
        ? t('inventoryUi.bestEquipAppliedTemplate', { count })
        : dict.inventoryUi.bestEquipNone,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm pixel-frame-ornate p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#2f2250] pb-2.5">
          <h3
            className="text-sm text-[#f5c451] flex items-center gap-1.5"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Sparkles className="w-4 h-4" />
            {dict.heroBar.bestEquipTitle}
          </h3>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onClose();
            }}
            aria-label={dict.heroBar.close}
            className="text-[#82739d] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#b9add0]">
          {resultText ?? dict.heroBar.bestEquipBody}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleAutoEquip}
            className="pixel-btn-primary px-3.5 py-2 text-xs cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.inventoryUi.actionAutoEquipSquad}
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onOpenInventory();
            }}
            className="pixel-btn-secondary px-3.5 py-2 text-xs cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.heroBar.goToInventory}
          </button>
        </div>
      </div>
    </div>
  );
}

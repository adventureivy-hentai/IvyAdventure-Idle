import { useMemo, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Crown,
  Flame,
  FlaskConical,
  Footprints,
  Gem,
  Hand,
  KeyRound,
  Lock,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  EQUIPMENT_SLOTS,
  PERCENT_STAT_KEYS,
  STAT_KEYS,
  type EquipmentSlot,
  type StatKey,
} from '../../modules/equipment/types';
import { STARTER_HERO_REGISTRY, getHeroById, type HeroLocaleKey } from '../../modules/heroes';
import {
  EQUIPMENT_SET_CATALOG,
  ITEM_TYPES,
  compareItems,
  filterAndSortInventory,
  getAllowedSlots,
  getItemDefinition,
  getItemEffectiveStats,
  getItemPowerScore,
  isEquippableItem,
  useInventory,
  type InventorySortKey,
  type ItemDefinition,
  type ItemType,
  type OwnedItemInstance,
} from '../../modules/inventory';
import { useI18n } from '../../modules/localization';
import type { Rarity } from '../../shared/types';
import { soundFX } from '../../game/audio';
import { PixelSpritePortrait } from '../components/PixelSpritePortrait';

const RARITY_LIST: readonly Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];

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

function ItemIcon({ def, className = 'w-5 h-5' }: { def: ItemDefinition; className?: string }) {
  switch (def.iconKey) {
    case 'swords':
    case 'sword':
    case 'lance':
      return <Swords className={className} />;
    case 'shield':
    case 'chest':
      return <Shield className={className} />;
    case 'helm':
    case 'crown':
      return <Crown className={className} />;
    case 'hand':
      return <Hand className={className} />;
    case 'boots':
      return <Footprints className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'ring':
    case 'necklace':
      return <Gem className={className} />;
    case 'relic':
    case 'star':
      return <Sparkles className={className} />;
    case 'potion':
    case 'elixir':
      return <FlaskConical className={className} />;
    case 'seal':
    case 'sigil':
      return <KeyRound className={className} />;
    default:
      return <Backpack className={className} />;
  }
}

export function InventoryView() {
  const { dict, t, formatNumber, formatPercent } = useI18n();
  const {
    inventory,
    summary,
    getHeroSummary,
    equip,
    unequip,
    toggleLock,
    consume,
    salvage,
    autoEquipHero,
    autoEquipSquad,
  } = useInventory();

  const heroes = useMemo(() => STARTER_HERO_REGISTRY.slice(0, 5), []);
  const [selectedHeroId, setSelectedHeroId] = useState<string>(heroes[0].id);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(
    inventory.items[0]?.instanceId ?? null,
  );
  const [preferredSlot, setPreferredSlot] = useState<EquipmentSlot | null>(null);

  const [typeFilter, setTypeFilter] = useState<ItemType | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'all'>('all');
  const [onlyLocked, setOnlyLocked] = useState(false);
  const [onlyUnequipped, setOnlyUnequipped] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<InventorySortKey>('rarity');

  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const getItemName = (def: ItemDefinition): string => {
    const key = def.localeKey as keyof typeof dict.inventoryUi.itemNames;
    return dict.inventoryUi.itemNames[key] ?? def.id;
  };

  const formatStatValue = (stat: StatKey, value: number, signed = false): string => {
    const prefix = signed && value > 0 ? '+' : '';
    if (PERCENT_STAT_KEYS.has(stat)) {
      return `${prefix}${formatPercent(value, value % 0.01 === 0 ? 0 : 1)}`;
    }
    return `${prefix}${formatNumber(value)}`;
  };

  const heroGear = useMemo(
    () => getHeroSummary(selectedHeroId),
    [getHeroSummary, selectedHeroId],
  );

  const filteredItems = useMemo(
    () =>
      filterAndSortInventory(
        inventory.items,
        { type: typeFilter, rarity: rarityFilter, onlyLocked, onlyUnequipped, search },
        sortBy,
        getItemName,
      ),
    [inventory.items, typeFilter, rarityFilter, onlyLocked, onlyUnequipped, search, sortBy, dict],
  );

  const selectedItem: OwnedItemInstance | null = useMemo(
    () => inventory.items.find((i) => i.instanceId === selectedInstanceId) ?? null,
    [inventory.items, selectedInstanceId],
  );

  const selectedDef = selectedItem ? getItemDefinition(selectedItem.itemId) : undefined;
  const selectedAllowedSlots = selectedDef ? getAllowedSlots(selectedDef) : [];
  const effectiveTargetSlot: EquipmentSlot | null =
    selectedAllowedSlots.length === 0
      ? null
      : preferredSlot && selectedAllowedSlots.includes(preferredSlot)
        ? preferredSlot
        : selectedAllowedSlots[0];

  const currentlyEquippedInTarget =
    effectiveTargetSlot ? heroGear.equippedBySlot[effectiveTargetSlot] ?? null : null;

  const comparison =
    selectedItem &&
    selectedDef &&
    isEquippableItem(selectedDef) &&
    currentlyEquippedInTarget?.instanceId !== selectedItem.instanceId
      ? compareItems(selectedItem, currentlyEquippedInTarget)
      : null;

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
  };

  const handleEquip = () => {
    if (!selectedItem || !effectiveTargetSlot) return;
    soundFX.playUiClick();
    const res = equip(selectedItem.instanceId, selectedHeroId, effectiveTargetSlot);
    if (!res.ok) {
      showNotice('err', res.error ? dict.inventoryUi.errors[res.error] : dict.errors.generic);
    } else {
      showNotice('ok', dict.inventoryUi.equippedSuccessNotice);
    }
  };

  const handleUnequip = (slot: EquipmentSlot) => {
    soundFX.playUiClick();
    const res = unequip(selectedHeroId, slot);
    if (!res.ok) {
      showNotice('err', res.error ? dict.inventoryUi.errors[res.error] : dict.errors.generic);
    } else {
      showNotice('ok', dict.inventoryUi.unequippedSuccessNotice);
    }
  };

  const handleToggleLock = () => {
    if (!selectedItem) return;
    soundFX.playUiClick();
    const res = toggleLock(selectedItem.instanceId);
    if (res.ok) {
      showNotice('ok', res.data ? dict.inventoryUi.lockedNotice : dict.inventoryUi.unlockedNotice);
    }
  };

  const handleConsume = () => {
    if (!selectedItem || !selectedDef) return;
    soundFX.playUiClick();
    const res = consume(selectedItem.instanceId);
    if (!res.ok) {
      showNotice('err', res.error ? dict.inventoryUi.errors[res.error] : dict.errors.generic);
    } else {
      showNotice(
        'ok',
        t('inventoryUi.consumedSuccessTemplate', {
          name: getItemName(selectedDef),
          amount: formatNumber(res.data?.goldGained ?? 0),
        }),
      );
      if (selectedItem.quantity <= 1) setSelectedInstanceId(null);
    }
  };

  const handleSalvage = () => {
    if (!selectedItem || !selectedDef) return;
    soundFX.playUiClick();
    const res = salvage(selectedItem.instanceId);
    if (!res.ok) {
      showNotice('err', res.error ? dict.inventoryUi.errors[res.error] : dict.errors.generic);
    } else {
      showNotice(
        'ok',
        t('inventoryUi.salvagedSuccessTemplate', {
          name: getItemName(selectedDef),
          amount: formatNumber(res.data?.goldGained ?? 0),
        }),
      );
      setSelectedInstanceId(null);
    }
  };

  const handleAutoEquipHero = () => {
    soundFX.playUiClick();
    const count = autoEquipHero(selectedHeroId);
    if (count > 0) {
      showNotice('ok', t('inventoryUi.bestEquipAppliedTemplate', { count }));
    } else {
      showNotice('ok', dict.inventoryUi.bestEquipNone);
    }
  };

  const handleAutoEquipSquad = () => {
    soundFX.playUiClick();
    const count = autoEquipSquad();
    if (count > 0) {
      showNotice('ok', t('inventoryUi.bestEquipAppliedTemplate', { count }));
    } else {
      showNotice('ok', dict.inventoryUi.bestEquipNone);
    }
  };

  const heroName = (heroId: string) => {
    const def = getHeroById(heroId);
    const entry = def ? dict.heroes.roster[def.localeKey as HeroLocaleKey] : null;
    return entry?.name ?? heroId;
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 py-4 sm:py-6 space-y-4">
      {/* Header & Top Actions */}
      <div className="pixel-frame-ornate p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Backpack className="w-5 h-5 text-[#f5c451]" />
            <h1
              className="text-base sm:text-lg text-[#f1ecf9]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.inventoryUi.heading}
            </h1>
          </div>
          <p className="text-xs text-[#b9add0]">{dict.inventoryUi.subtitle}</p>
          <p className="text-[11px] text-[#82739d]">{dict.inventoryUi.localPersistenceNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="border-2 border-[#4e3882] bg-[#0f0a1d] px-3 py-1.5 text-xs font-mono tabular-nums text-[#f1ecf9]">
            <span className="text-[#82739d] mr-1.5">{dict.inventoryUi.capacityLabel}:</span>
            <span className={summary.usedBagSlots >= summary.maxSlots ? 'text-[#f87171]' : 'text-[#38bdf8]'}>
              {summary.usedBagSlots}/{summary.maxSlots}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAutoEquipHero}
            className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#f5c451]" />
            <span>{dict.inventoryUi.actionAutoEquipHero}</span>
          </button>

          <button
            type="button"
            onClick={handleAutoEquipSquad}
            className="pixel-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{dict.inventoryUi.actionAutoEquipSquad}</span>
          </button>
        </div>
      </div>

      {/* Inline Feedback Notice */}
      {notice && (
        <div
          role="status"
          className={`border-2 px-3 py-2 text-xs flex items-center justify-between gap-2 ${
            notice.kind === 'err'
              ? 'border-[#e11d6b] bg-[#2a0c1d] text-[#fecdd3]'
              : 'border-[#4ade80]/70 bg-[#0d2418] text-[#bbf7d0]'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[10px] underline opacity-80 hover:opacity-100 cursor-pointer"
          >
            {dict.heroBar.close}
          </button>
        </div>
      )}

      {/* Main 2-Pane RPG Equipment & Inventory Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANE: Hero Selector + 10 Equipment Slots + Set Bonuses + 12 Attributes */}
        <div className="xl:col-span-5 space-y-4">
          <div className="pixel-panel p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-xs text-[#f5c451]"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {dict.inventoryUi.equipmentPanelTitle}
              </h2>
              <span className="font-mono tabular-nums text-xs text-[#38bdf8]">
                {dict.inventoryUi.gearScoreLabel}: {formatNumber(heroGear.gearScore)}
              </span>
            </div>

            {/* 5 Hero Switcher */}
            <div className="grid grid-cols-5 gap-1.5">
              {heroes.map((h) => {
                const isSelected = h.id === selectedHeroId;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setSelectedHeroId(h.id);
                    }}
                    className={`flex flex-col items-center gap-1 p-1.5 border-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#f5c451] bg-[#241942]'
                        : 'border-[#2f2250] bg-[#0f0a1d] hover:border-[#4e3882]'
                    }`}
                  >
                    <PixelSpritePortrait
                      characterId={h.id}
                      ariaLabel={heroName(h.id)}
                      className="w-10 h-10 overflow-hidden [&_img]:h-10 [&_img]:w-10 [&_img]:object-cover [&_div]:h-10 [&_div]:w-10"
                    />
                    <span className="text-[10px] text-[#f1ecf9] truncate w-full text-center">
                      {heroName(h.id)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 10 Equipment Slots Grid */}
            <div className="grid grid-cols-2 gap-2">
              {EQUIPMENT_SLOTS.map((slot) => {
                const inst = heroGear.equippedBySlot[slot];
                const def = inst ? getItemDefinition(inst.itemId) : undefined;
                const isSelected = inst && inst.instanceId === selectedInstanceId;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      if (inst) {
                        setSelectedInstanceId(inst.instanceId);
                        setPreferredSlot(slot);
                      } else {
                        setPreferredSlot(slot);
                      }
                    }}
                    className={`flex items-center gap-2 border-2 p-2 text-left cursor-pointer transition-colors ${
                      inst && def
                        ? `${RARITY_CARD_CLASS[def.rarity]} bg-[#150e27] hover:bg-[#1e1538]`
                        : 'border-dashed border-[#4e3882] bg-[#0f0a1d] hover:border-[#7c5cc4]'
                    } ${isSelected ? 'ring-2 ring-[#f5c451]' : ''}`}
                  >
                    <div className="w-8 h-8 shrink-0 flex items-center justify-center border border-[#2f2250] bg-[#090612]">
                      {def ? (
                        <ItemIcon def={def} className={`w-4 h-4 ${RARITY_TEXT_CLASS[def.rarity]}`} />
                      ) : (
                        <Shield className="w-3.5 h-3.5 text-[#4e3882]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] uppercase tracking-wider text-[#82739d] truncate">
                        {dict.inventoryUi.slots[slot]}
                      </div>
                      {inst && def ? (
                        <div className="flex items-center gap-1 min-w-0">
                          <span className={`text-[11px] truncate ${RARITY_TEXT_CLASS[def.rarity]}`}>
                            {getItemName(def)}
                          </span>
                          {inst.enhancementLevel > 0 && (
                            <span className="text-[10px] font-mono text-[#f5c451] shrink-0">
                              +{inst.enhancementLevel}
                            </span>
                          )}
                          {inst.locked && <Lock className="w-2.5 h-2.5 text-[#f5c451] shrink-0" />}
                        </div>
                      ) : (
                        <div className="text-[11px] text-[#5e5178]">{dict.inventoryUi.emptySlot}</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Set Bonuses */}
          <div className="pixel-panel p-4 space-y-2.5">
            <h3
              className="text-xs text-[#c084fc]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.inventoryUi.setBonusesTitle}
            </h3>
            {heroGear.activeSets.length === 0 ? (
              <p className="text-xs text-[#82739d]">{dict.inventoryUi.noActiveSets}</p>
            ) : (
              <div className="space-y-2">
                {heroGear.activeSets.map((as) => {
                  const setDef = EQUIPMENT_SET_CATALOG.find((s) => s.id === as.setId);
                  if (!setDef) return null;
                  const setName =
                    dict.inventoryUi.sets[setDef.localeKey as keyof typeof dict.inventoryUi.sets] ??
                    setDef.id;
                  return (
                    <div
                      key={as.setId}
                      className="border border-[#2f2250] bg-[#150e27] p-2.5 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium" style={{ color: setDef.accentHex }}>
                          {setName}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-[#b9add0]">
                          {as.equippedCount}/4
                        </span>
                      </div>
                      {setDef.bonuses.map((tier) => {
                        const active =
                          tier.requiredPieces === 2 ? as.bonus2Active : as.bonus4Active;
                        const summaryText = STAT_KEYS.filter((k) => tier.stats[k])
                          .map(
                            (k) =>
                              `${dict.inventoryUi.stats[k]} ${formatStatValue(k, tier.stats[k] ?? 0, true)}`,
                          )
                          .join(' · ');
                        return (
                          <div
                            key={tier.requiredPieces}
                            className={`text-[11px] flex items-center gap-1.5 ${
                              active ? 'text-[#4ade80]' : 'text-[#6c5e88]'
                            }`}
                          >
                            <span className="font-mono shrink-0">
                              {tier.requiredPieces === 2
                                ? dict.inventoryUi.piece2Label
                                : dict.inventoryUi.piece4Label}
                            </span>
                            <span>{summaryText}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Aggregated 12 Attributes */}
          <div className="pixel-panel p-4 space-y-2.5">
            <h3
              className="text-xs text-[#38bdf8]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.inventoryUi.totalAttributesTitle}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
              {STAT_KEYS.map((stat) => {
                const val = heroGear.stats[stat];
                return (
                  <div
                    key={stat}
                    className="flex items-center justify-between border border-[#2f2250] bg-[#0f0a1d] px-2 py-1"
                  >
                    <span className="text-[#82739d] truncate mr-1">{dict.inventoryUi.stats[stat]}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        val > 0 ? 'text-[#4ade80]' : 'text-[#5e5178]'
                      }`}
                    >
                      {formatStatValue(stat, val, val > 0)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Filters + Inventory Grid + Inspector/Compare */}
        <div className="xl:col-span-7 space-y-4">
          <div className="pixel-panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                className="text-xs text-[#f5c451]"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {dict.inventoryUi.bagPanelTitle} ({filteredItems.length})
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#82739d] absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={dict.inventoryUi.searchPlaceholder}
                    className="border-2 border-[#2f2250] bg-[#0f0a1d] pl-7 pr-2 py-1 text-xs text-[#f1ecf9] focus:border-[#4e3882] focus:outline-none w-36 sm:w-44"
                  />
                </div>

                <select
                  value={rarityFilter}
                  onChange={(e) => setRarityFilter(e.target.value as Rarity | 'all')}
                  className="border-2 border-[#2f2250] bg-[#0f0a1d] px-2 py-1 text-xs text-[#f1ecf9] cursor-pointer"
                >
                  <option value="all">{dict.inventoryUi.filterAll}</option>
                  {RARITY_LIST.map((r) => (
                    <option key={r} value={r}>
                      {dict.heroes.rarities[r]}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as InventorySortKey)}
                  aria-label={dict.inventoryUi.sortLabel}
                  className="border-2 border-[#2f2250] bg-[#0f0a1d] px-2 py-1 text-xs text-[#f1ecf9] cursor-pointer"
                >
                  <option value="rarity">{dict.inventoryUi.sortRarity}</option>
                  <option value="power">{dict.inventoryUi.sortPower}</option>
                  <option value="type">{dict.inventoryUi.sortType}</option>
                  <option value="name">{dict.inventoryUi.sortName}</option>
                </select>
              </div>
            </div>

            {/* Type Filter Tabs + Toggles */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`px-2 py-1 text-[10px] border cursor-pointer ${
                  typeFilter === 'all'
                    ? 'border-[#f5c451] bg-[#241942] text-[#f5c451]'
                    : 'border-[#2f2250] bg-[#0f0a1d] text-[#b9add0] hover:border-[#4e3882]'
                }`}
              >
                {dict.inventoryUi.filterAll}
              </button>
              {ITEM_TYPES.map((tKey) => (
                <button
                  key={tKey}
                  type="button"
                  onClick={() => setTypeFilter(tKey)}
                  className={`px-2 py-1 text-[10px] border cursor-pointer ${
                    typeFilter === tKey
                      ? 'border-[#38bdf8] bg-[#16213e] text-[#38bdf8]'
                      : 'border-[#2f2250] bg-[#0f0a1d] text-[#b9add0] hover:border-[#4e3882]'
                  }`}
                >
                  {dict.inventoryUi.types[tKey]}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setOnlyUnequipped((v) => !v)}
                className={`px-2 py-1 text-[10px] border cursor-pointer ml-auto ${
                  onlyUnequipped
                    ? 'border-[#4ade80] bg-[#0d2418] text-[#4ade80]'
                    : 'border-[#2f2250] bg-[#0f0a1d] text-[#82739d]'
                }`}
              >
                {dict.inventoryUi.filterBagOnly}
              </button>
              <button
                type="button"
                onClick={() => setOnlyLocked((v) => !v)}
                className={`px-2 py-1 text-[10px] border cursor-pointer inline-flex items-center gap-1 ${
                  onlyLocked
                    ? 'border-[#f5c451] bg-[#2b2009] text-[#f5c451]'
                    : 'border-[#2f2250] bg-[#0f0a1d] text-[#82739d]'
                }`}
              >
                <Lock className="w-2.5 h-2.5" />
                {dict.inventoryUi.filterLockedOnly}
              </button>
            </div>

            {/* Inventory Slot Grid */}
            {filteredItems.length === 0 ? (
              <div className="border border-dashed border-[#4e3882] bg-[#0f0a1d] py-10 text-center text-xs text-[#82739d]">
                {dict.inventoryUi.emptyBag}
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-[300px] overflow-y-auto pr-1">
                {filteredItems.map((inst) => {
                  const def = getItemDefinition(inst.itemId);
                  if (!def) return null;
                  const isSelected = inst.instanceId === selectedInstanceId;
                  return (
                    <button
                      key={inst.instanceId}
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setSelectedInstanceId(inst.instanceId);
                        const allowed = getAllowedSlots(def);
                        setPreferredSlot(allowed[0] ?? null);
                      }}
                      title={getItemName(def)}
                      className={`relative aspect-square flex flex-col items-center justify-center p-1 border-2 bg-[#150e27] hover:bg-[#1e1538] cursor-pointer transition-colors ${RARITY_CARD_CLASS[def.rarity]} ${
                        isSelected ? 'ring-2 ring-[#f5c451]' : ''
                      }`}
                    >
                      <ItemIcon def={def} className={`w-6 h-6 ${RARITY_TEXT_CLASS[def.rarity]}`} />
                      {inst.locked && (
                        <Lock className="w-3 h-3 text-[#f5c451] absolute top-0.5 left-0.5" />
                      )}
                      {inst.equippedBy && (
                        <span className="absolute top-0.5 right-0.5 bg-[#090612] border border-[#38bdf8] px-1 text-[8px] font-mono text-[#38bdf8] leading-tight">
                          E
                        </span>
                      )}
                      {inst.enhancementLevel > 0 && (
                        <span className="absolute bottom-0.5 left-0.5 text-[9px] font-mono text-[#f5c451] leading-none">
                          +{inst.enhancementLevel}
                        </span>
                      )}
                      {inst.quantity > 1 && (
                        <span className="absolute bottom-0.5 right-0.5 bg-[#090612]/90 px-1 text-[9px] font-mono tabular-nums text-[#f1ecf9] leading-tight">
                          {inst.quantity}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Item Inspector + Side-by-Side Comparison */}
          <div className="pixel-panel p-4 space-y-3">
            <h3
              className="text-xs text-[#f5c451]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.inventoryUi.inspectorTitle}
            </h3>

            {!selectedItem || !selectedDef ? (
              <p className="text-xs text-[#82739d]">{dict.inventoryUi.selectItemHint}</p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2f2250] pb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 flex items-center justify-center border-2 bg-[#090612] ${RARITY_CARD_CLASS[selectedDef.rarity]}`}
                    >
                      <ItemIcon
                        def={selectedDef}
                        className={`w-6 h-6 ${RARITY_TEXT_CLASS[selectedDef.rarity]}`}
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-medium ${RARITY_TEXT_CLASS[selectedDef.rarity]}`}
                          style={{ fontFamily: 'var(--font-pixel)' }}
                        >
                          {getItemName(selectedDef)}
                          {selectedItem.enhancementLevel > 0 ? ` +${selectedItem.enhancementLevel}` : ''}
                        </span>
                        {selectedItem.equippedBy && (
                          <span className="border border-[#38bdf8] bg-[#0e2038] px-1.5 py-0.5 text-[9px] font-mono text-[#38bdf8]">
                            {dict.inventoryUi.equippedBadge} · {heroName(selectedItem.equippedBy)}
                          </span>
                        )}
                        {selectedItem.locked && (
                          <span className="border border-[#f5c451] bg-[#2a1f08] px-1.5 py-0.5 text-[9px] font-mono text-[#f5c451]">
                            {dict.inventoryUi.lockedBadge}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#b9add0] flex flex-wrap items-center gap-x-2">
                        <span>{dict.heroes.rarities[selectedDef.rarity]}</span>
                        <span className="text-[#4e3882]">·</span>
                        <span>{dict.inventoryUi.types[selectedDef.type]}</span>
                        {selectedAllowedSlots.length > 0 && (
                          <>
                            <span className="text-[#4e3882]">·</span>
                            <span>
                              {selectedAllowedSlots.map((s) => dict.inventoryUi.slots[s]).join(' / ')}
                            </span>
                          </>
                        )}
                        {selectedDef.maxStack > 1 && (
                          <>
                            <span className="text-[#4e3882]">·</span>
                            <span className="font-mono">
                              {dict.inventoryUi.stackLabel}: {selectedItem.quantity}/{selectedDef.maxStack}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {isEquippableItem(selectedDef) && (
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-[10px] text-[#82739d]">{dict.inventoryUi.powerDeltaLabel}</div>
                      <div className="text-sm text-[#38bdf8]">
                        {formatNumber(getItemPowerScore(selectedItem))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Slot Picker for Multi-Slot Items (e.g. Ring I / Ring II) */}
                {selectedAllowedSlots.length > 1 && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[#82739d]">{dict.inventoryUi.equipSlotChoiceLabel}:</span>
                    {selectedAllowedSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setPreferredSlot(slot)}
                        className={`px-2 py-1 border text-[11px] cursor-pointer ${
                          effectiveTargetSlot === slot
                            ? 'border-[#f5c451] bg-[#241942] text-[#f5c451]'
                            : 'border-[#2f2250] bg-[#0f0a1d] text-[#b9add0]'
                        }`}
                      >
                        {dict.inventoryUi.slots[slot]}
                      </button>
                    ))}
                  </div>
                )}

                {/* Stats + Side-by-Side Comparison */}
                {isEquippableItem(selectedDef) ? (
                  <div className="space-y-2">
                    {comparison ? (
                      <div className="border border-[#2f2250] bg-[#0f0a1d] p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#c084fc] font-medium">
                            {dict.inventoryUi.compareTitle}
                          </span>
                          <span
                            className={`font-mono tabular-nums ${
                              comparison.powerDelta > 0
                                ? 'text-[#4ade80]'
                                : comparison.powerDelta < 0
                                  ? 'text-[#f87171]'
                                  : 'text-[#82739d]'
                            }`}
                          >
                            {dict.inventoryUi.powerDeltaLabel}:{' '}
                            {comparison.powerDelta > 0 ? '+' : ''}
                            {formatNumber(comparison.powerDelta)}
                          </span>
                        </div>
                        {!currentlyEquippedInTarget && (
                          <div className="text-[10px] text-[#4ade80]/80">
                            {dict.inventoryUi.comparedToEmpty}
                          </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
                          {STAT_KEYS.filter(
                            (k) =>
                              comparison.stats[k].candidate !== 0 ||
                              comparison.stats[k].current !== 0,
                          ).map((k) => {
                            const row = comparison.stats[k];
                            return (
                              <div
                                key={k}
                                className="flex items-center justify-between border border-[#23193f] bg-[#150e27] px-2 py-1"
                              >
                                <span className="text-[#b9add0]">{dict.inventoryUi.stats[k]}</span>
                                <span className="font-mono tabular-nums flex items-center gap-1.5">
                                  <span className="text-[#f1ecf9]">
                                    {formatStatValue(k, row.candidate, true)}
                                  </span>
                                  <span
                                    className={
                                      row.delta > 0
                                        ? 'text-[#4ade80]'
                                        : row.delta < 0
                                          ? 'text-[#f87171]'
                                          : 'text-[#82739d]'
                                    }
                                  >
                                    ({formatStatValue(k, row.delta, true)})
                                  </span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                        {STAT_KEYS.filter((k) => getItemEffectiveStats(selectedItem)[k] > 0).map(
                          (k) => (
                            <div
                              key={k}
                              className="flex items-center justify-between border border-[#2f2250] bg-[#0f0a1d] px-2 py-1"
                            >
                              <span className="text-[#82739d]">{dict.inventoryUi.stats[k]}</span>
                              <span className="font-mono tabular-nums text-[#4ade80]">
                                {formatStatValue(k, getItemEffectiveStats(selectedItem)[k], true)}
                              </span>
                            </div>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-[#b9add0] space-y-1">
                    {selectedDef.type === 'consumable' && selectedDef.effect && (
                      <p className="text-[#4ade80]">
                        {t('inventoryUi.consumableGoldTemplate', {
                          amount: formatNumber(selectedDef.effect.value),
                        })}
                      </p>
                    )}
                    {selectedDef.salvageGold && selectedDef.type !== 'quest_item' && (
                      <p className="text-[#82739d] font-mono tabular-nums text-[11px]">
                        {t('inventoryUi.salvageValueTemplate', {
                          amount: formatNumber(selectedDef.salvageGold * selectedItem.quantity),
                        })}
                      </p>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {isEquippableItem(selectedDef) && (
                    selectedItem.equippedBy === selectedHeroId && selectedItem.equippedSlot ? (
                      <button
                        type="button"
                        onClick={() => handleUnequip(selectedItem.equippedSlot!)}
                        className="pixel-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {dict.inventoryUi.actionUnequip}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleEquip}
                        className="pixel-btn-primary px-3 py-1.5 text-xs cursor-pointer"
                        style={{ fontFamily: 'var(--font-pixel)' }}
                      >
                        {dict.inventoryUi.actionEquip}
                      </button>
                    )
                  )}

                  {selectedDef.type === 'consumable' && (
                    <button
                      type="button"
                      onClick={handleConsume}
                      className="pixel-btn-primary px-3 py-1.5 text-xs cursor-pointer"
                      style={{ fontFamily: 'var(--font-pixel)' }}
                    >
                      {dict.inventoryUi.actionUse}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleLock}
                    className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {selectedItem.locked ? (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-[#f5c451]" />
                        {dict.inventoryUi.actionUnlock}
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        {dict.inventoryUi.actionLock}
                      </>
                    )}
                  </button>

                  {selectedDef.type !== 'quest_item' && (
                    <button
                      type="button"
                      onClick={handleSalvage}
                      disabled={selectedItem.locked || selectedItem.equippedBy !== null}
                      className="border-2 border-[#e11d6b]/60 bg-[#2a0c1d] px-3 py-1.5 text-xs text-[#fecdd3] inline-flex items-center gap-1.5 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer hover:bg-[#3d112b]"
                      style={{ fontFamily: 'var(--font-pixel)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {dict.inventoryUi.actionSalvage}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

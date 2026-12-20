import { useEffect, useMemo, useState } from 'react';
import {
  Anvil,
  Award,
  Flame,
  Hammer,
  Layers,
  Lock,
  Recycle,
  ShieldAlert,
  Sparkles,
  Star,
  Wand2,
} from 'lucide-react';
import { PERCENT_STAT_KEYS, STAT_KEYS, type StatKey } from '../../modules/equipment/types';
import {
  MAX_AWAKENING_LEVEL,
  MAX_ENHANCEMENT_LEVEL,
  applyForgeDiscount,
  getXpForNextForgeLevel,
  hasRequiredMaterials,
  isRecipeDiscovered,
  isValuableItem,
  previewAwaken,
  previewCraft,
  previewDismantle,
  previewEnhance,
  previewFuse,
  previewImbueAttribute,
  useForge,
  type ForgeSection,
  type ForgeStatPreview,
} from '../../modules/forge';
import {
  RARITY_RANK,
  countItemQuantity,
  getItemDefinition,
  getItemPowerScore,
  isEquippableItem,
  useInventory,
} from '../../modules/inventory';
import { useI18n } from '../../modules/localization';
import type { Rarity } from '../../shared/types';
import { soundFX } from '../../game/audio';
import { PixelBlacksmithCanvas } from '../components/PixelBlacksmithCanvas';

const RARITY_TEXT_CLASS: Record<Rarity, string> = {
  common: 'text-[#b9add0]',
  uncommon: 'text-[#4ade80]',
  rare: 'text-[#38bdf8]',
  epic: 'text-[#c084fc]',
  legendary: 'text-[#f5c451]',
  mythic: 'text-[#f472b6]',
};

const RARITY_BORDER_CLASS: Record<Rarity, string> = {
  common: 'border-[#4b3e68]',
  uncommon: 'border-[#166534]',
  rare: 'border-[#0284c7]',
  epic: 'border-[#7e22ce]',
  legendary: 'border-[#ca8a04]',
  mythic: 'border-[#db2777]',
};

const FORGE_MATERIAL_IDS = [
  'item_obsidian_shard',
  'item_rose_essence',
  'item_void_dust',
  'item_iron_whetstone',
  'item_star_essence',
] as const;

type PendingConfirmation =
  | { kind: 'dismantle'; instanceId: string; itemLabel: string }
  | { kind: 'fuse'; primaryId: string; sacrificeId: string; itemLabel: string }
  | { kind: 'attributes'; instanceId: string; chosenStat: StatKey; replaceStat: StatKey; itemLabel: string };

export function ForgeView() {
  const { dict, formatNumber, formatPercent, formatDate, t } = useI18n();
  const { inventory } = useInventory();
  const {
    forgeState,
    allRecipes,
    spendableGold,
    discountPct,
    isForging,
    lastFeedback,
    performEnhance,
    performCraft,
    performFuse,
    performDismantle,
    performAwaken,
    performImbueAttribute,
    performDiscoverRecipe,
    clearFeedback,
  } = useForge();

  const [section, setSection] = useState<ForgeSection>('enhance');
  const [selectedInstanceId, setSelectedInstanceId] = useState<string>('');
  const [fusionPrimaryId, setFusionPrimaryId] = useState<string>('');
  const [fusionSacrificeId, setFusionSacrificeId] = useState<string>('');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(allRecipes[0]?.id ?? '');
  const [chosenStat, setChosenStat] = useState<StatKey>('attack');
  const [replaceStat, setReplaceStat] = useState<StatKey | undefined>(undefined);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);
  const [strikeNonce, setStrikeNonce] = useState(0);

  const f = dict.forgeUi;
  const invDict = dict.inventoryUi;

  const getItemName = (itemId: string, customFallback?: string): string => {
    const def = getItemDefinition(itemId);
    if (customFallback) return customFallback;
    if (!def) return itemId;
    return invDict.itemNames[def.localeKey as keyof typeof invDict.itemNames] ?? def.id;
  };

  // Bump canvas strike burst whenever a new feedback timestamp lands
  useEffect(() => {
    if (!lastFeedback) return;
    setStrikeNonce((n) => n + 1);
  }, [lastFeedback?.id]);

  // Compatible equipment list for Enhance / Awaken / Attributes
  const equippableItems = useMemo(
    () =>
      inventory.items
        .filter((it) => {
          const def = getItemDefinition(it.itemId);
          return Boolean(def && isEquippableItem(def));
        })
        .sort((a, b) => {
          const eqDiff = Number(b.equippedBy !== null) - Number(a.equippedBy !== null);
          if (eqDiff !== 0) return eqDiff;
          return getItemPowerScore(b) - getItemPowerScore(a);
        }),
    [inventory.items],
  );

  // Eligible items for Dismantle (unequipped & unlocked) or inspectable (unequipped)
  const dismantlableItems = useMemo(
    () =>
      inventory.items
        .filter((it) => {
          const def = getItemDefinition(it.itemId);
          if (!def) return false;
          if (def.type === 'quest_item') return false;
          if (it.equippedBy !== null) return false;
          return true;
        })
        .sort((a, b) => {
          if (a.locked !== b.locked) return Number(a.locked) - Number(b.locked);
          return getItemPowerScore(b) - getItemPowerScore(a);
        }),
    [inventory.items],
  );

  // Eligible fusion primary items (unequipped unlocked equippable items having >=2 unlocked copies)
  const fusionEligibleGroups = useMemo(() => {
    const counts = new Map<string, typeof inventory.items[number][]>();
    for (const item of inventory.items) {
      if (item.equippedBy !== null || item.locked) continue;
      const def = getItemDefinition(item.itemId);
      if (!def || !isEquippableItem(def)) continue;
      const list = counts.get(item.itemId) ?? [];
      list.push(item);
      counts.set(item.itemId, list);
    }
    return Array.from(counts.values())
      .filter((list) => list.length >= 2)
      .flat();
  }, [inventory.items]);

  // Keep selections valid when items change
  useEffect(() => {
    if (section === 'dismantle') {
      if (!dismantlableItems.some((i) => i.instanceId === selectedInstanceId)) {
        setSelectedInstanceId(dismantlableItems[0]?.instanceId ?? '');
      }
    } else if (section === 'enhance' || section === 'awaken' || section === 'attributes') {
      if (!equippableItems.some((i) => i.instanceId === selectedInstanceId)) {
        setSelectedInstanceId(equippableItems[0]?.instanceId ?? '');
      }
    }
  }, [section, equippableItems, dismantlableItems, selectedInstanceId]);

  useEffect(() => {
    if (!fusionEligibleGroups.some((i) => i.instanceId === fusionPrimaryId)) {
      const first = fusionEligibleGroups[0];
      setFusionPrimaryId(first?.instanceId ?? '');
      const pair = first
        ? fusionEligibleGroups.find((x) => x.itemId === first.itemId && x.instanceId !== first.instanceId)
        : undefined;
      setFusionSacrificeId(pair?.instanceId ?? '');
    } else {
      const primary = fusionEligibleGroups.find((i) => i.instanceId === fusionPrimaryId);
      if (
        !primary ||
        !fusionEligibleGroups.some(
          (x) =>
            x.instanceId === fusionSacrificeId &&
            x.itemId === primary.itemId &&
            x.instanceId !== primary.instanceId,
        )
      ) {
        const pair = primary
          ? fusionEligibleGroups.find((x) => x.itemId === primary.itemId && x.instanceId !== primary.instanceId)
          : undefined;
        setFusionSacrificeId(pair?.instanceId ?? '');
      }
    }
  }, [fusionEligibleGroups, fusionPrimaryId, fusionSacrificeId]);

  useEffect(() => {
    if (!allRecipes.some((r) => r.id === selectedRecipeId)) {
      setSelectedRecipeId(allRecipes[0]?.id ?? '');
    }
  }, [allRecipes, selectedRecipeId]);

  const selectedItem = useMemo(
    () => inventory.items.find((i) => i.instanceId === selectedInstanceId) ?? null,
    [inventory.items, selectedInstanceId],
  );

  const selectedRecipe = useMemo(
    () => allRecipes.find((r) => r.id === selectedRecipeId) ?? allRecipes[0] ?? null,
    [allRecipes, selectedRecipeId],
  );

  // Sync default replaceStat when item already holds 3 bonus attributes
  const existingBonusKeys = useMemo(
    () => (selectedItem?.bonusAttributes ? (Object.keys(selectedItem.bonusAttributes) as StatKey[]) : []),
    [selectedItem],
  );
  useEffect(() => {
    if (existingBonusKeys.length >= 3 && !existingBonusKeys.includes(chosenStat)) {
      if (!replaceStat || !existingBonusKeys.includes(replaceStat)) {
        setReplaceStat(existingBonusKeys[0]);
      }
    } else {
      setReplaceStat(undefined);
    }
  }, [existingBonusKeys, chosenStat, replaceStat]);

  // Compute live stat preview for the active tab
  const activePreview: ForgeStatPreview | null = useMemo(() => {
    if (section === 'enhance' && selectedInstanceId) {
      return previewEnhance(inventory, forgeState, selectedInstanceId);
    }
    if (section === 'craft' && selectedRecipe) {
      return previewCraft(forgeState, selectedRecipe);
    }
    if (section === 'fuse' && fusionPrimaryId && fusionSacrificeId) {
      return previewFuse(inventory, forgeState, fusionPrimaryId, fusionSacrificeId);
    }
    if (section === 'dismantle' && selectedInstanceId) {
      return previewDismantle(inventory, selectedInstanceId);
    }
    if (section === 'awaken' && selectedInstanceId) {
      return previewAwaken(inventory, forgeState, selectedInstanceId);
    }
    if (section === 'attributes' && selectedInstanceId) {
      return previewImbueAttribute(inventory, forgeState, selectedInstanceId, chosenStat, replaceStat);
    }
    return null;
  }, [
    section,
    inventory,
    forgeState,
    selectedInstanceId,
    selectedRecipe,
    fusionPrimaryId,
    fusionSacrificeId,
    chosenStat,
    replaceStat,
  ]);

  const discoveredCount = useMemo(
    () => allRecipes.filter((r) => isRecipeDiscovered(forgeState, r)).length,
    [allRecipes, forgeState],
  );

  const xpNeeded = getXpForNextForgeLevel(forgeState.forgeLevel);
  const xpPct = Math.min(100, Math.round((forgeState.forgeXp / Math.max(1, xpNeeded)) * 100));

  const formatStatVal = (key: StatKey, val: number) =>
    PERCENT_STAT_KEYS.has(key) ? formatPercent(val, 1) : formatNumber(val);

  const tabItems: Array<{ id: ForgeSection; label: string; icon: typeof Anvil }> = [
    { id: 'enhance', label: f.tabs.enhance, icon: Hammer },
    { id: 'craft', label: f.tabs.craft, icon: Anvil },
    { id: 'fuse', label: f.tabs.fuse, icon: Layers },
    { id: 'dismantle', label: f.tabs.dismantle, icon: Recycle },
    { id: 'awaken', label: f.tabs.awaken, icon: Star },
    { id: 'attributes', label: f.tabs.attributes, icon: Wand2 },
    { id: 'progression', label: f.tabs.progression, icon: Award },
  ];

  const canAffordPreview = useMemo(() => {
    if (!activePreview || !activePreview.valid) return false;
    if (activePreview.goldCost > spendableGold) return false;
    if (activePreview.materials.length > 0 && !hasRequiredMaterials(inventory, activePreview.materials)) {
      return false;
    }
    return true;
  }, [activePreview, spendableGold, inventory]);

  const handleTriggerAction = () => {
    if (isForging) return;
    soundFX.playUiClick();

    if (section === 'enhance' && selectedInstanceId) {
      void performEnhance(selectedInstanceId);
      return;
    }
    if (section === 'craft' && selectedRecipe) {
      void performCraft(selectedRecipe.id);
      return;
    }
    if (section === 'fuse' && fusionPrimaryId && fusionSacrificeId) {
      const p = inventory.items.find((i) => i.instanceId === fusionPrimaryId);
      if (!p) return;
      setPendingConfirm({
        kind: 'fuse',
        primaryId: fusionPrimaryId,
        sacrificeId: fusionSacrificeId,
        itemLabel: getItemName(p.itemId),
      });
      return;
    }
    if (section === 'dismantle' && selectedInstanceId) {
      const target = inventory.items.find((i) => i.instanceId === selectedInstanceId);
      if (!target) return;
      if (isValuableItem(target)) {
        setPendingConfirm({
          kind: 'dismantle',
          instanceId: selectedInstanceId,
          itemLabel: getItemName(target.itemId),
        });
      } else {
        void performDismantle(selectedInstanceId);
      }
      return;
    }
    if (section === 'awaken' && selectedInstanceId) {
      void performAwaken(selectedInstanceId);
      return;
    }
    if (section === 'attributes' && selectedInstanceId) {
      if (existingBonusKeys.length >= 3 && !existingBonusKeys.includes(chosenStat) && replaceStat) {
        setPendingConfirm({
          kind: 'attributes',
          instanceId: selectedInstanceId,
          chosenStat,
          replaceStat,
          itemLabel: selectedItem ? getItemName(selectedItem.itemId) : '',
        });
      } else {
        void performImbueAttribute(selectedInstanceId, chosenStat, replaceStat);
      }
    }
  };

  const handleConfirmPending = () => {
    if (!pendingConfirm) return;
    const req = pendingConfirm;
    setPendingConfirm(null);
    if (req.kind === 'dismantle') void performDismantle(req.instanceId);
    else if (req.kind === 'fuse') void performFuse(req.primaryId, req.sacrificeId);
    else if (req.kind === 'attributes') {
      void performImbueAttribute(req.instanceId, req.chosenStat, req.replaceStat);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Header + Animated Pixel-Art Blacksmith Scene */}
      <section className="pixel-panel p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#fb923c]" />
            <h2
              className="text-lg sm:text-xl tracking-wide text-[#f1ecf9]"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {f.heading}
            </h2>
          </div>
          <p className="text-xs text-[#b9add0] leading-relaxed">{f.subtitle}</p>
          <div className="text-[11px] text-[#38bdf8] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{f.labels.deterministicNote}</span>
          </div>

          {/* Blacksmith Level & Mastery Bar */}
          <div className="pt-2 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#f5c451]" style={{ fontFamily: 'var(--font-pixel)' }}>
                {f.forgeLevelLabel} {forgeState.forgeLevel}
              </span>
              <span className="text-[#4ade80] font-mono">
                {t('forgeUi.masteryDiscountTemplate', { pct: discountPct })}
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#120d1d] border border-[#32244e] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f59e0b] to-[#f472b6] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-[#82739d]">
              <span>
                {f.forgeXpLabel}: {formatNumber(forgeState.forgeXp)} / {formatNumber(xpNeeded)}
              </span>
              <span>
                {t('forgeUi.recipesUnlockedTemplate', {
                  count: discoveredCount,
                  total: allRecipes.length,
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Pixel-Art Animated Blacksmith Canvas */}
        <div className="lg:col-span-7 flex flex-col gap-2">
          <div className="relative h-36 sm:h-40 w-full border-2 border-[#3b2957] bg-[#0d0914] overflow-hidden shadow-[0_0_24px_rgba(249,115,22,0.12)]">
            <PixelBlacksmithCanvas
              activeSection={section}
              isForging={isForging}
              strikeNonce={strikeNonce}
              completionStatus={
                !lastFeedback ? 'idle' : lastFeedback.ok ? 'success' : 'error'
              }
              forgeLevel={forgeState.forgeLevel}
              ariaLabel={f.blacksmithAriaLabel}
            />
          </div>

          {/* Spendable Gold & Bag Material Stock Bar */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="border border-[#594423] bg-[#1a1328] px-2.5 py-1 flex items-center gap-1.5">
              <span className="text-[#82739d]">{f.spendableGoldLabel}:</span>
              <span className="font-mono font-bold text-[#f5c451]">{formatNumber(spendableGold)}</span>
            </div>
            {FORGE_MATERIAL_IDS.map((matId) => (
              <div
                key={matId}
                className="border border-[#2f2250] bg-[#150f22] px-2 py-1 flex items-center gap-1.5 text-[11px]"
              >
                <span className="text-[#b9add0]">{getItemName(matId)}</span>
                <span className="font-mono font-semibold text-[#38bdf8]">
                  {formatNumber(countItemQuantity(inventory, matId))}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Action Feedback Banner */}
      {lastFeedback && (
        <div
          className={`pixel-panel px-4 py-2.5 flex items-center justify-between gap-3 text-xs border-l-4 ${
            lastFeedback.ok
              ? 'border-l-[#4ade80] text-[#dcfce7]'
              : 'border-l-[#f43f5e] text-[#ffe4e6]'
          }`}
        >
          <span>
            {lastFeedback.ok
              ? lastFeedback.action === 'dismantle'
                ? t('forgeUi.feedback.dismantleSuccessTemplate', {
                    gold: formatNumber(lastFeedback.goldDelta ?? 0),
                    xp: formatNumber(lastFeedback.xpGained ?? 0),
                  })
                : t('forgeUi.feedback.successTemplate', {
                    detail: `${getItemName(lastFeedback.itemId ?? '', lastFeedback.itemNameFallback)} ${lastFeedback.detail ?? ''}`.trim(),
                    xp: formatNumber(lastFeedback.xpGained ?? 0),
                  })
              : f.errors[lastFeedback.error ?? 'ITEM_NOT_FOUND']}
          </span>
          <button
            type="button"
            onClick={clearFeedback}
            className="text-[11px] uppercase tracking-wider text-[#b9add0] hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 7 Forge Section Tabs */}
      <nav className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2" aria-label={f.heading}>
        {tabItems.map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setSection(tab.id);
              }}
              className={`px-3 py-2.5 border text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                active
                  ? 'border-[#f5c451] bg-[#261a3f] text-[#f5c451] shadow-[0_0_12px_rgba(245,196,81,0.2)]'
                  : 'border-[#2f2250] bg-[#140e22] text-[#b9add0] hover:border-[#6d4cb0] hover:text-[#f1ecf9]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-medium">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Section Description */}
      <div className="text-xs text-[#b9add0] px-1">{f.tabDescriptions[section]}</div>

      {/* SECTION 7: PROGRESSION, RECIPE COLLECTION & HISTORY */}
      {section === 'progression' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 pixel-panel p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#f1ecf9] flex items-center gap-2">
              <Anvil className="w-4 h-4 text-[#f5c451]" />
              {f.labels.recipeCollectionTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
              {allRecipes.map((recipe) => {
                const discovered = isRecipeDiscovered(forgeState, recipe);
                const levelOk = forgeState.forgeLevel >= recipe.requiredForgeLevel;
                const discoverGold = applyForgeDiscount(
                  recipe.discoveryGoldCost ?? 80,
                  forgeState.forgeLevel,
                );
                return (
                  <div
                    key={recipe.id}
                    className={`border p-3 bg-[#140e22] space-y-2 ${RARITY_BORDER_CLASS[recipe.targetRarity]}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className={`text-xs font-semibold ${RARITY_TEXT_CLASS[recipe.targetRarity]}`}>
                          {getItemName(recipe.outputItemId, recipe.customName)}
                        </div>
                        <div className="text-[11px] text-[#82739d]">
                          {dict.heroes.rarities[recipe.targetRarity]} ·{' '}
                          {t('forgeUi.labels.reqForgeLevelTemplate', {
                            level: recipe.requiredForgeLevel,
                          })}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 border font-mono ${
                          discovered
                            ? 'border-[#166534] bg-[#052e16] text-[#4ade80]'
                            : 'border-[#581c87] bg-[#2e1065] text-[#e9d5ff]'
                        }`}
                      >
                        {recipe.isCustom
                          ? f.labels.customBadge
                          : discovered
                            ? f.labels.discoveredBadge
                            : f.labels.lockedRecipeBadge}
                      </span>
                    </div>

                    {!discovered && (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] font-mono text-[#f5c451]">
                          {t('forgeUi.labels.discoverCostTemplate', {
                            gold: formatNumber(discoverGold),
                          })}
                        </span>
                        <button
                          type="button"
                          disabled={!levelOk || spendableGold < discoverGold || isForging}
                          onClick={() => void performDiscoverRecipe(recipe.id)}
                          className="pixel-btn-primary px-2.5 py-1 text-[11px] disabled:opacity-40 cursor-pointer"
                        >
                          {f.actions.discoverNow}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Crafting History */}
          <div className="lg:col-span-5 pixel-panel p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#f1ecf9] flex items-center justify-between">
              <span>{f.labels.historyTitle}</span>
              <span className="text-xs font-mono text-[#82739d]">
                {f.totalOperationsLabel}: {formatNumber(forgeState.totalOperations)}
              </span>
            </h3>
            {forgeState.history.length === 0 ? (
              <p className="text-xs text-[#82739d]">{f.labels.noHistory}</p>
            ) : (
              <ul className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {forgeState.history.map((h) => (
                  <li
                    key={h.id}
                    className="border border-[#2f2250] bg-[#140e22] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#f1ecf9] truncate">
                        {f.tabs[h.action]} · {getItemName(h.itemId, h.itemNameFallback)}
                      </div>
                      <div className="text-[11px] text-[#82739d] truncate">
                        {h.detail} · {formatDate(h.timestamp)}
                      </div>
                    </div>
                    <div className="text-right font-mono text-[11px] shrink-0">
                      <div className={h.goldDelta >= 0 ? 'text-[#4ade80]' : 'text-[#f5c451]'}>
                        {h.goldDelta >= 0 ? `+${formatNumber(h.goldDelta)}` : formatNumber(h.goldDelta)}g
                      </div>
                      <div className="text-[#c084fc]">+{h.xpGained} XP</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        /* WORKBENCH GRID FOR SECTIONS 1–6 */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Selection Column */}
          <div className="lg:col-span-6 pixel-panel p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#f1ecf9]">
              {section === 'craft'
                ? f.labels.recipeBook
                : section === 'fuse'
                  ? f.labels.primaryItem
                  : f.labels.selectGear}
            </h3>

            {/* CRAFT RECIPE LIST */}
            {section === 'craft' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[420px] overflow-y-auto pr-1">
                {allRecipes.map((recipe) => {
                  const discovered = isRecipeDiscovered(forgeState, recipe);
                  const active = selectedRecipe?.id === recipe.id;
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setSelectedRecipeId(recipe.id);
                      }}
                      className={`text-left border p-2.5 transition cursor-pointer ${
                        active
                          ? 'border-[#f5c451] bg-[#251a3b]'
                          : `${RARITY_BORDER_CLASS[recipe.targetRarity]} bg-[#140e22] hover:bg-[#1b132e]`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-xs font-semibold truncate ${RARITY_TEXT_CLASS[recipe.targetRarity]}`}>
                          {getItemName(recipe.outputItemId, recipe.customName)}
                          {(recipe.outputQuantity ?? 1) > 1 ? ` x${recipe.outputQuantity}` : ''}
                        </span>
                        {!discovered && <Lock className="w-3.5 h-3.5 text-[#c084fc] shrink-0" />}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#82739d]">
                        <span>
                          {t('forgeUi.labels.reqForgeLevelTemplate', {
                            level: recipe.requiredForgeLevel,
                          })}
                        </span>
                        <span className="font-mono text-[#f5c451]">
                          {formatNumber(applyForgeDiscount(recipe.currencyCost, forgeState.forgeLevel))}g
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* FUSION PAIR PICKERS */}
            {section === 'fuse' && (
              <div className="space-y-3">
                {fusionEligibleGroups.length === 0 ? (
                  <p className="text-xs text-[#82739d] py-6 text-center">{f.labels.noFusionPairs}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
                    {fusionEligibleGroups.map((item) => {
                      const def = getItemDefinition(item.itemId);
                      if (!def) return null;
                      const isPrimary = item.instanceId === fusionPrimaryId;
                      const isSacrifice = item.instanceId === fusionSacrificeId;
                      return (
                        <button
                          key={item.instanceId}
                          type="button"
                          onClick={() => {
                            soundFX.playUiClick();
                            const primary = fusionEligibleGroups.find((i) => i.instanceId === fusionPrimaryId);
                            if (primary && primary.itemId === item.itemId && item.instanceId !== primary.instanceId) {
                              setFusionSacrificeId(item.instanceId);
                            } else {
                              setFusionPrimaryId(item.instanceId);
                              const pair = fusionEligibleGroups.find(
                                (x) => x.itemId === item.itemId && x.instanceId !== item.instanceId,
                              );
                              setFusionSacrificeId(pair?.instanceId ?? '');
                            }
                          }}
                          className={`text-left border p-2.5 transition cursor-pointer ${
                            isPrimary
                              ? 'border-[#f5c451] bg-[#251a3b]'
                              : isSacrifice
                                ? 'border-[#38bdf8] bg-[#142336]'
                                : `${RARITY_BORDER_CLASS[def.rarity]} bg-[#140e22] hover:bg-[#1b132e]`
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className={`text-xs font-semibold truncate ${RARITY_TEXT_CLASS[def.rarity]}`}>
                              {getItemName(item.itemId)}
                            </span>
                            {isPrimary && (
                              <span className="text-[10px] px-1 bg-[#f5c451]/20 text-[#f5c451] font-mono">
                                #1
                              </span>
                            )}
                            {isSacrifice && (
                              <span className="text-[10px] px-1 bg-[#38bdf8]/20 text-[#38bdf8] font-mono">
                                #2
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[11px] font-mono text-[#82739d]">
                            +{item.enhancementLevel} · {item.awakeningLevel ?? 0}★ ·{' '}
                            {formatNumber(getItemPowerScore(item))} PWR
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ENHANCE / AWAKEN / ATTRIBUTES / DISMANTLE ITEM LIST */}
            {(section === 'enhance' ||
              section === 'awaken' ||
              section === 'attributes' ||
              section === 'dismantle') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[420px] overflow-y-auto pr-1">
                {(section === 'dismantle' ? dismantlableItems : equippableItems).length === 0 ? (
                  <p className="col-span-2 text-xs text-[#82739d] py-6 text-center">
                    {section === 'dismantle' ? f.labels.noDismantleItems : f.labels.noCompatibleItems}
                  </p>
                ) : (
                  (section === 'dismantle' ? dismantlableItems : equippableItems).map((item) => {
                    const def = getItemDefinition(item.itemId);
                    if (!def) return null;
                    const active = item.instanceId === selectedInstanceId;
                    return (
                      <button
                        key={item.instanceId}
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          setSelectedInstanceId(item.instanceId);
                        }}
                        className={`text-left border p-2.5 transition cursor-pointer ${
                          active
                            ? 'border-[#f5c451] bg-[#251a3b]'
                            : `${RARITY_BORDER_CLASS[def.rarity]} bg-[#140e22] hover:bg-[#1b132e]`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-xs font-semibold truncate ${RARITY_TEXT_CLASS[def.rarity]}`}>
                            {getItemName(item.itemId)}
                            {item.enhancementLevel > 0 ? ` +${item.enhancementLevel}` : ''}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {item.locked && <Lock className="w-3 h-3 text-[#f5c451]" />}
                            {item.equippedBy && (
                              <span className="text-[10px] px-1 bg-[#38bdf8]/20 text-[#38bdf8] font-mono">
                                EQ
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-[#82739d]">
                          <span>
                            {dict.heroes.rarities[def.rarity]}
                            {item.quantity > 1 ? ` x${item.quantity}` : ''}
                          </span>
                          <span>
                            {(item.awakeningLevel ?? 0) > 0 ? `${item.awakeningLevel}★ · ` : ''}
                            {isEquippableItem(def) ? `${formatNumber(getItemPowerScore(item))}` : ''}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Right Inspection, Attribute Comparison & Action Column */}
          <div className="lg:col-span-6 pixel-panel p-4 space-y-4">
            {/* Attribute Picker Controls on 'attributes' section */}
            {section === 'attributes' && selectedItem && (
              <div className="space-y-3 border-b border-[#2f2250] pb-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#82739d]">{f.labels.bonusAttributesTitle}</span>
                  <span className="font-mono text-[#c084fc]">{existingBonusKeys.length} / 3</span>
                </div>
                {existingBonusKeys.length === 0 ? (
                  <div className="text-xs text-[#82739d]">{f.labels.noneYet}</div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {existingBonusKeys.map((k) => {
                      const val = selectedItem.bonusAttributes?.[k] ?? 0;
                      return (
                        <span
                          key={k}
                          className="border border-[#7e22ce] bg-[#24123b] px-2 py-0.5 text-[11px] text-[#e9d5ff] font-mono"
                        >
                          {invDict.stats[k]} +{formatStatVal(k, val)}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div>
                  <label className="block text-xs text-[#b9add0] mb-1.5">
                    {f.labels.chooseAttribute}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {STAT_KEYS.map((sk) => {
                      const picked = chosenStat === sk;
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => setChosenStat(sk)}
                          className={`px-2 py-1.5 border text-[11px] text-left truncate cursor-pointer ${
                            picked
                              ? 'border-[#38bdf8] bg-[#162742] text-[#38bdf8]'
                              : 'border-[#2f2250] bg-[#120c1e] text-[#b9add0] hover:border-[#5b4191]'
                          }`}
                        >
                          {invDict.stats[sk]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {existingBonusKeys.length >= 3 && !existingBonusKeys.includes(chosenStat) && (
                  <div>
                    <label className="block text-xs text-[#f59e0b] mb-1">
                      {f.labels.replaceAttributeLabel}
                    </label>
                    <select
                      value={replaceStat ?? existingBonusKeys[0]}
                      onChange={(e) => setReplaceStat(e.target.value as StatKey)}
                      className="w-full border border-[#581c87] bg-[#120c1e] px-2.5 py-1.5 text-xs text-[#f1ecf9]"
                    >
                      {existingBonusKeys.map((ek) => (
                        <option key={ek} value={ek}>
                          {invDict.stats[ek]}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Preview Display */}
            {activePreview ? (
              <div className="space-y-3">
                {/* Item Header + Enhancement/Awakening Summary */}
                <div className="flex items-start justify-between gap-2 border-b border-[#2f2250] pb-2">
                  <div>
                    <div
                      className={`text-sm font-semibold ${
                        RARITY_TEXT_CLASS[getItemDefinition(activePreview.resultingItemId)?.rarity ?? 'common']
                      }`}
                    >
                      {getItemName(
                        activePreview.resultingItemId,
                        section === 'craft' ? selectedRecipe?.customName : undefined,
                      )}
                      {typeof activePreview.resultingEnhancement === 'number' &&
                      activePreview.resultingEnhancement > 0
                        ? ` +${activePreview.resultingEnhancement}`
                        : ''}
                    </div>
                    {typeof activePreview.resultingAwakening === 'number' && (
                      <div className="mt-1 flex items-center gap-1 text-xs text-[#f5c451]">
                        <span>{f.labels.awakeningStarsLabel}:</span>
                        {Array.from({ length: MAX_AWAKENING_LEVEL }, (_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < (activePreview.resultingAwakening ?? 0)
                                ? 'fill-[#f5c451] text-[#f5c451]'
                                : 'text-[#3f3159]'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-right font-mono text-xs">
                    <div className="text-[#82739d]">{f.labels.powerDiffLabel}</div>
                    <div
                      className={
                        activePreview.powerDelta > 0
                          ? 'text-[#4ade80] font-bold'
                          : activePreview.powerDelta < 0
                            ? 'text-[#fb7185]'
                            : 'text-[#b9add0]'
                      }
                    >
                      {formatNumber(activePreview.powerBefore)} → {formatNumber(activePreview.powerAfter)} (
                      {activePreview.powerDelta >= 0 ? `+${formatNumber(activePreview.powerDelta)}` : formatNumber(activePreview.powerDelta)})
                    </div>
                  </div>
                </div>

                {/* Before vs After Stat Diff */}
                <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1 text-xs">
                  {STAT_KEYS.filter(
                    (k) =>
                      activePreview.before[k] > 0 ||
                      activePreview.after[k] > 0 ||
                      activePreview.delta[k] !== 0,
                  ).map((key) => {
                    const diff = activePreview.delta[key];
                    return (
                      <div
                        key={key}
                        className="border border-[#261b3f] bg-[#130d21] px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-[#b9add0] truncate">{invDict.stats[key]}</span>
                        <span className="font-mono whitespace-nowrap">
                          <span className="text-[#f1ecf9]">{formatStatVal(key, activePreview.after[key])}</span>
                          {diff !== 0 && (
                            <span className={`ml-1 ${diff > 0 ? 'text-[#4ade80]' : 'text-[#fb7185]'}`}>
                              ({diff > 0 ? '+' : ''}
                              {formatStatVal(key, diff)})
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Required Materials OR Expected Dismantle Yield */}
                {activePreview.materials.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs text-[#82739d]">{f.labels.requiredMaterials}</div>
                    <div className="flex flex-wrap gap-2">
                      {activePreview.materials.map((ing) => {
                        const owned = countItemQuantity(inventory, ing.itemId);
                        const ok = owned >= ing.quantity;
                        return (
                          <div
                            key={ing.itemId}
                            className={`border px-2.5 py-1 text-xs flex items-center gap-1.5 ${
                              ok
                                ? 'border-[#2f2250] bg-[#140e22] text-[#f1ecf9]'
                                : 'border-[#881337] bg-[#2a0c18] text-[#fda4af]'
                            }`}
                          >
                            <span>{getItemName(ing.itemId)}</span>
                            <span className="font-mono">
                              {formatNumber(owned)} / {formatNumber(ing.quantity)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activePreview.materialYield.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs text-[#82739d]">{f.labels.yieldPreview}</div>
                    <div className="flex flex-wrap gap-2">
                      {activePreview.materialYield.map((mat) => (
                        <div
                          key={mat.itemId}
                          className="border border-[#166534] bg-[#072614] px-2.5 py-1 text-xs text-[#86efac]"
                        >
                          {getItemName(mat.itemId)} +{formatNumber(mat.quantity)}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Error/Lock Notice inside preview */}
                {!activePreview.valid && activePreview.error && (
                  <div className="border border-[#881337] bg-[#2a0c18] px-3 py-2 text-xs text-[#fda4af] flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{f.errors[activePreview.error]}</span>
                  </div>
                )}

                {/* Recipe Locked Notice on Craft tab */}
                {section === 'craft' && selectedRecipe && !isRecipeDiscovered(forgeState, selectedRecipe) && (
                  <div className="border border-[#6b21a8] bg-[#220f38] px-3 py-2 text-xs text-[#e9d5ff] flex items-center justify-between gap-2">
                    <span>{f.errors.RECIPE_LOCKED}</span>
                    {forgeState.forgeLevel >= selectedRecipe.requiredForgeLevel && (
                      <button
                        type="button"
                        onClick={() => void performDiscoverRecipe(selectedRecipe.id)}
                        className="pixel-btn-secondary px-2.5 py-1 text-[11px] shrink-0 cursor-pointer"
                      >
                        {f.actions.discoverNow}
                      </button>
                    )}
                  </div>
                )}

                {/* Cost + Execute Row */}
                <div className="border-t border-[#2f2250] pt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs text-[#82739d]">
                      {section === 'dismantle' ? f.labels.goldReward : f.labels.goldCost}
                    </div>
                    <div className="flex items-center gap-2 font-mono text-sm">
                      <span
                        className={
                          section === 'dismantle'
                            ? 'text-[#4ade80] font-bold'
                            : spendableGold >= activePreview.goldCost
                              ? 'text-[#f5c451] font-bold'
                              : 'text-[#fb7185] font-bold'
                        }
                      >
                        {section === 'dismantle'
                          ? `+${formatNumber(activePreview.goldReward)}`
                          : formatNumber(activePreview.goldCost)}{' '}
                        G
                      </span>
                      {activePreview.discountPct > 0 && section !== 'dismantle' && (
                        <span className="text-[10px] text-[#4ade80]">
                          ({t('forgeUi.labels.discountAppliedTemplate', { pct: activePreview.discountPct })})
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={
                      isForging ||
                      !canAffordPreview ||
                      (section === 'craft' &&
                        Boolean(
                          selectedRecipe &&
                            (!isRecipeDiscovered(forgeState, selectedRecipe) ||
                              forgeState.forgeLevel < selectedRecipe.requiredForgeLevel),
                        ))
                    }
                    onClick={handleTriggerAction}
                    className="pixel-btn-primary px-5 py-2.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {section === 'enhance'
                      ? f.actions.enhanceNow
                      : section === 'craft'
                        ? f.actions.craftNow
                        : section === 'fuse'
                          ? f.actions.fuseNow
                          : section === 'dismantle'
                            ? f.actions.dismantleNow
                            : section === 'awaken'
                              ? f.actions.awakenNow
                              : f.actions.imbueNow}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-[#82739d]">
                {section === 'fuse'
                  ? f.labels.noFusionPairs
                  : section === 'dismantle'
                    ? f.labels.noDismantleItems
                    : f.labels.noCompatibleItems}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Valuable Equipment Consumption */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="pixel-panel max-w-md w-full p-5 space-y-4 border-2 border-[#f5c451]">
            <div className="flex items-center gap-2 text-[#f5c451]">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-sm font-bold" style={{ fontFamily: 'var(--font-pixel)' }}>
                {f.confirmModal.title}
              </h3>
            </div>
            <p className="text-xs text-[#e5dff2] leading-relaxed">
              {pendingConfirm.kind === 'dismantle'
                ? t('forgeUi.confirmModal.valuableDismantleBody', { name: pendingConfirm.itemLabel })
                : pendingConfirm.kind === 'fuse'
                  ? t('forgeUi.confirmModal.fuseConsumeBody', { name: pendingConfirm.itemLabel })
                  : t('forgeUi.confirmModal.replaceAttrBody', { name: pendingConfirm.itemLabel })}
            </p>
            <p className="text-[11px] text-[#f59e0b]">{f.confirmModal.irreversibleWarning}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="pixel-btn-secondary px-4 py-2 text-xs cursor-pointer"
              >
                {f.actions.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmPending}
                className="pixel-btn-primary px-4 py-2 text-xs cursor-pointer"
              >
                {f.actions.confirmProceed}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

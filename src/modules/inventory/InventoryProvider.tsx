import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { gameEngine, gameEventBus } from '../../game/engine';
import type { HeroCombatBonus } from '../../game/combat/types';
import type { EquipmentSlot, FullStatBundle } from '../equipment/types';
import { useAuth } from '../auth';
import { useIdle } from '../idle';
import { ALLOWED_HERO_IDS } from '../save/types';
import {
  addItemToInventory,
  autoEquipBestForHero,
  autoEquipBestForSquad,
  computeAllHeroEquipmentBonuses,
  computeHeroEquipmentSummary,
  createStarterInventory,
  equipItem,
  getInventorySummary,
  salvageItem,
  syncStage10DropsIntoInventory,
  toggleItemLock,
  unequipSlot,
  useConsumable,
  validateInventoryState,
} from './inventoryLogic';
import type {
  ComputedHeroGearSummary,
  InventoryActionResult,
  InventoryState,
  InventorySummaryStats,
  OwnedItemInstance,
} from './types';

const INVENTORY_STORAGE_PREFIX = 'ivyadventure_dil_inventory_v1_';

function getStorageKey(uid: string | null): string {
  return `${INVENTORY_STORAGE_PREFIX}${uid ?? 'guest'}`;
}

function loadLocalInventory(uid: string | null): InventoryState {
  if (typeof window === 'undefined') return createStarterInventory();
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return createStarterInventory();
    const parsed = JSON.parse(raw);
    return validateInventoryState(parsed) ?? createStarterInventory();
  } catch {
    return createStarterInventory();
  }
}

function saveLocalInventory(uid: string | null, state: InventoryState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
  } catch {
    // Ignore storage quota or restricted iframe errors
  }
}

interface InventoryContextValue {
  inventory: InventoryState;
  summary: InventorySummaryStats;
  heroBonuses: Record<string, FullStatBundle>;
  getHeroSummary: (heroId: string) => ComputedHeroGearSummary;
  equip: (instanceId: string, heroId: string, preferredSlot?: EquipmentSlot) => InventoryActionResult<EquipmentSlot>;
  unequip: (heroId: string, slot: EquipmentSlot) => InventoryActionResult<OwnedItemInstance>;
  toggleLock: (instanceId: string) => InventoryActionResult<boolean>;
  consume: (instanceId: string) => InventoryActionResult<{ goldGained: number; itemId: string }>;
  salvage: (instanceId: string) => InventoryActionResult<{ goldGained: number }>;
  autoEquipHero: (heroId: string) => number;
  autoEquipSquad: () => number;
  addItemsBatch: (grants: ReadonlyArray<{ itemId: string; quantity: number }>) => number;
  replaceInventoryState: (nextState: InventoryState) => void;
  setPetSquadBonus: (bonus: HeroCombatBonus | null) => void;
}

const InventoryContext = createContext<InventoryContextValue | null>(null);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  const { idleState, creditGold } = useIdle();
  const activeUid = user?.uid ?? null;

  const [inventory, setInventory] = useState<InventoryState>(() => loadLocalInventory(null));
  const [petSquadBonus, setPetSquadBonusState] = useState<HeroCombatBonus | null>(null);
  const stateRef = useRef<InventoryState>(inventory);
  const petBonusRef = useRef<HeroCombatBonus | null>(null);
  const loadedKeyRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    stateRef.current = inventory;
    saveLocalInventory(activeUid, inventory);
  }, [inventory, activeUid]);

  // Hydrate per-UID inventory once auth resolves
  useEffect(() => {
    if (!authReady) return;
    const key = activeUid ?? '__guest__';
    if (loadedKeyRef.current === key) return;
    loadedKeyRef.current = key;
    const loaded = loadLocalInventory(activeUid);
    stateRef.current = loaded;
    setInventory(loaded);
  }, [authReady, activeUid]);

  // Sync Stage 10 material & equipment drops into inventory without duplicates
  useEffect(() => {
    if (!authReady) return;
    setInventory((prev) =>
      syncStage10DropsIntoInventory(prev, idleState.materials, idleState.equipmentDrops),
    );
  }, [authReady, idleState.materials, idleState.equipmentDrops]);

  const heroBonuses = useMemo(() => {
    const gear = computeAllHeroEquipmentBonuses(inventory, ALLOWED_HERO_IDS);
    if (!petSquadBonus) return gear;
    const merged: Record<string, FullStatBundle> = {};
    for (const heroId of ALLOWED_HERO_IDS) {
      const g = gear[heroId];
      merged[heroId] = {
        attack: (g?.attack ?? 0) + (petSquadBonus.attack ?? 0),
        defense: (g?.defense ?? 0) + (petSquadBonus.defense ?? 0),
        hp: (g?.hp ?? 0) + (petSquadBonus.hp ?? 0),
        critRate: (g?.critRate ?? 0) + (petSquadBonus.critRate ?? 0),
        critDamage: (g?.critDamage ?? 0) + (petSquadBonus.critDamage ?? 0),
        attackSpeed: (g?.attackSpeed ?? 0) + (petSquadBonus.attackSpeed ?? 0),
        skillPower: (g?.skillPower ?? 0) + (petSquadBonus.skillPower ?? 0),
        accuracy: (g?.accuracy ?? 0) + (petSquadBonus.accuracy ?? 0),
        evasion: (g?.evasion ?? 0) + (petSquadBonus.evasion ?? 0),
        healing: (g?.healing ?? 0) + (petSquadBonus.healing ?? 0),
        elementalDamage: (g?.elementalDamage ?? 0) + (petSquadBonus.elementalDamage ?? 0),
        resistance: (g?.resistance ?? 0) + (petSquadBonus.resistance ?? 0),
      };
    }
    return merged;
  }, [inventory, petSquadBonus]);

  // Push real computed equipment + set + pet bonuses into CombatEngine immediately & on scene ready
  useEffect(() => {
    gameEngine.applyHeroEquipmentBonuses(heroBonuses);
  }, [heroBonuses]);

  useEffect(() => {
    const offReady = gameEventBus.on('scene:ready', () => {
      const gear = computeAllHeroEquipmentBonuses(stateRef.current, ALLOWED_HERO_IDS);
      const pb = petBonusRef.current;
      if (!pb) {
        gameEngine.applyHeroEquipmentBonuses(gear);
        return;
      }
      const merged: Record<string, FullStatBundle> = {};
      for (const heroId of ALLOWED_HERO_IDS) {
        const g = gear[heroId];
        merged[heroId] = {
          attack: (g?.attack ?? 0) + (pb.attack ?? 0),
          defense: (g?.defense ?? 0) + (pb.defense ?? 0),
          hp: (g?.hp ?? 0) + (pb.hp ?? 0),
          critRate: (g?.critRate ?? 0) + (pb.critRate ?? 0),
          critDamage: (g?.critDamage ?? 0) + (pb.critDamage ?? 0),
          attackSpeed: (g?.attackSpeed ?? 0) + (pb.attackSpeed ?? 0),
          skillPower: (g?.skillPower ?? 0) + (pb.skillPower ?? 0),
          accuracy: (g?.accuracy ?? 0) + (pb.accuracy ?? 0),
          evasion: (g?.evasion ?? 0) + (pb.evasion ?? 0),
          healing: (g?.healing ?? 0) + (pb.healing ?? 0),
          elementalDamage: (g?.elementalDamage ?? 0) + (pb.elementalDamage ?? 0),
          resistance: (g?.resistance ?? 0) + (pb.resistance ?? 0),
        };
      }
      gameEngine.applyHeroEquipmentBonuses(merged);
    });
    return () => {
      offReady();
    };
  }, []);

  const summary = useMemo(() => getInventorySummary(inventory), [inventory]);

  const getHeroSummary = useCallback(
    (heroId: string) => computeHeroEquipmentSummary(inventory, heroId),
    [inventory],
  );

  const equip = useCallback(
    (instanceId: string, heroId: string, preferredSlot?: EquipmentSlot) => {
      const res = equipItem(stateRef.current, instanceId, heroId, preferredSlot);
      if (res.ok) {
        stateRef.current = res.state;
        setInventory(res.state);
      }
      return res;
    },
    [],
  );

  const unequip = useCallback((heroId: string, slot: EquipmentSlot) => {
    const res = unequipSlot(stateRef.current, heroId, slot);
    if (res.ok) {
      stateRef.current = res.state;
      setInventory(res.state);
    }
    return res;
  }, []);

  const toggleLock = useCallback((instanceId: string) => {
    const res = toggleItemLock(stateRef.current, instanceId);
    if (res.ok) {
      stateRef.current = res.state;
      setInventory(res.state);
    }
    return res;
  }, []);

  const consume = useCallback(
    (instanceId: string) => {
      const res = useConsumable(stateRef.current, instanceId);
      if (res.ok) {
        stateRef.current = res.state;
        setInventory(res.state);
        if (res.data && res.data.goldGained > 0) {
          creditGold(res.data.goldGained);
        }
      }
      return res;
    },
    [creditGold],
  );

  const salvage = useCallback(
    (instanceId: string) => {
      const res = salvageItem(stateRef.current, instanceId);
      if (res.ok) {
        stateRef.current = res.state;
        setInventory(res.state);
        if (res.data && res.data.goldGained > 0) {
          creditGold(res.data.goldGained);
        }
      }
      return res;
    },
    [creditGold],
  );

  const autoEquipHero = useCallback((heroId: string) => {
    const res = autoEquipBestForHero(stateRef.current, heroId);
    if (res.equippedCount > 0) {
      stateRef.current = res.state;
      setInventory(res.state);
    }
    return res.equippedCount;
  }, []);

  const autoEquipSquad = useCallback(() => {
    const res = autoEquipBestForSquad(stateRef.current, ALLOWED_HERO_IDS);
    if (res.equippedCount > 0) {
      stateRef.current = res.state;
      setInventory(res.state);
    }
    return res.equippedCount;
  }, []);

  const addItemsBatch = useCallback(
    (grants: ReadonlyArray<{ itemId: string; quantity: number }>) => {
      let current = stateRef.current;
      let added = 0;
      const nowIso = new Date().toISOString();
      for (const g of grants) {
        if (g.quantity <= 0) continue;
        const res = addItemToInventory(current, g.itemId, g.quantity, { nowIso });
        if (res.ok) {
          current = res.state;
          added += g.quantity;
        }
      }
      if (added > 0) {
        stateRef.current = current;
        setInventory(current);
      }
      return added;
    },
    [],
  );

  const replaceInventoryState = useCallback((nextState: InventoryState) => {
    stateRef.current = nextState;
    setInventory(nextState);
  }, []);

  const setPetSquadBonus = useCallback((bonus: HeroCombatBonus | null) => {
    petBonusRef.current = bonus;
    setPetSquadBonusState(bonus);
  }, []);

  const value = useMemo<InventoryContextValue>(
    () => ({
      inventory,
      summary,
      heroBonuses,
      getHeroSummary,
      equip,
      unequip,
      toggleLock,
      consume,
      salvage,
      autoEquipHero,
      autoEquipSquad,
      addItemsBatch,
      replaceInventoryState,
      setPetSquadBonus,
    }),
    [
      inventory,
      summary,
      heroBonuses,
      getHeroSummary,
      equip,
      unequip,
      toggleLock,
      consume,
      salvage,
      autoEquipHero,
      autoEquipSquad,
      addItemsBatch,
      replaceInventoryState,
      setPetSquadBonus,
    ],
  );

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export function useInventory(): InventoryContextValue {
  const ctx = useContext(InventoryContext);
  if (!ctx) {
    throw new Error('useInventory must be used inside InventoryProvider');
  }
  return ctx;
}

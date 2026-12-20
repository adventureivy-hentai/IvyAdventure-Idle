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
import { soundFX } from '../../game/audio/SoundFX';
import { useAuth } from '../auth';
import type { StatKey } from '../equipment/types';
import { useIdle } from '../idle';
import { useInventory } from '../inventory';
import {
  loadCustomForgeRecipesFromCloud,
  publishCustomForgeRecipesToCloud,
  recordForgeReceiptToCloud,
} from './forgeCloudService';
import {
  addCustomForgeRecipe,
  awakenEquipment,
  craftFromRecipe,
  createInitialForgeState,
  discoverRecipe,
  dismantleEquipment,
  enhanceEquipment,
  fuseEquipment,
  getAllRecipes,
  getBlacksmithDiscountPct,
  imbueAdditionalAttribute,
  validateForgeState,
} from './forgeLogic';
import type {
  ForgeErrorCode,
  ForgeOperationResult,
  ForgeProgressionState,
  ForgeRecipe,
  ForgeSection,
} from './types';

const FORGE_STORAGE_PREFIX = 'ivyadventure_dil_forge_v1_';

function getStorageKey(uid: string | null): string {
  return `${FORGE_STORAGE_PREFIX}${uid ?? 'guest'}`;
}

function loadLocalForgeState(uid: string | null): ForgeProgressionState {
  if (typeof window === 'undefined') return createInitialForgeState();
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return createInitialForgeState();
    const parsed = JSON.parse(raw);
    return validateForgeState(parsed) ?? createInitialForgeState();
  } catch {
    return createInitialForgeState();
  }
}

function saveLocalForgeState(uid: string | null, state: ForgeProgressionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
  } catch {
    // Ignore storage quota or restricted iframe errors
  }
}

export interface ForgeActionFeedback {
  readonly id: string;
  readonly ok: boolean;
  readonly action?: ForgeSection;
  readonly error?: ForgeErrorCode;
  readonly itemId?: string;
  readonly itemNameFallback?: string;
  readonly detail?: string;
  readonly goldDelta?: number;
  readonly xpGained?: number;
  readonly timestamp: number;
}

interface ForgeContextValue {
  forgeState: ForgeProgressionState;
  allRecipes: ForgeRecipe[];
  spendableGold: number;
  discountPct: number;
  isForging: boolean;
  lastFeedback: ForgeActionFeedback | null;
  performEnhance: (instanceId: string) => Promise<ForgeOperationResult>;
  performCraft: (recipeId: string) => Promise<ForgeOperationResult>;
  performFuse: (primaryId: string, sacrificeId: string) => Promise<ForgeOperationResult>;
  performDismantle: (instanceId: string) => Promise<ForgeOperationResult>;
  performAwaken: (instanceId: string) => Promise<ForgeOperationResult>;
  performImbueAttribute: (
    instanceId: string,
    chosenStat: StatKey,
    replaceStat?: StatKey,
  ) => Promise<ForgeOperationResult>;
  performDiscoverRecipe: (recipeId: string) => Promise<ForgeOperationResult>;
  createAdminCustomRecipe: (
    draft: Omit<ForgeRecipe, 'currencyId' | 'isCustom' | 'createdBy' | 'createdAt'>,
  ) => Promise<{ ok: boolean; syncedToCloud: boolean; recipe?: ForgeRecipe; error?: 'INVALID_RECIPE' }>;
  clearFeedback: () => void;
}

const ForgeContext = createContext<ForgeContextValue | null>(null);

export function ForgeProvider({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  const { idleState, spendGold, creditGold } = useIdle();
  const { inventory, replaceInventoryState } = useInventory();
  const activeUid = user?.uid ?? null;

  const [forgeState, setForgeState] = useState<ForgeProgressionState>(() => loadLocalForgeState(null));
  const [cloudRecipes, setCloudRecipes] = useState<ForgeRecipe[]>([]);
  const [isForging, setIsForging] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<ForgeActionFeedback | null>(null);

  const forgeRef = useRef<ForgeProgressionState>(forgeState);
  const invRef = useRef(inventory);
  const goldRef = useRef(idleState.gold);
  const loadedKeyRef = useRef<string | undefined>(undefined);
  const txLockRef = useRef(false);

  useEffect(() => {
    invRef.current = inventory;
  }, [inventory]);

  useEffect(() => {
    goldRef.current = idleState.gold;
  }, [idleState.gold]);

  useEffect(() => {
    forgeRef.current = forgeState;
    saveLocalForgeState(activeUid, forgeState);
  }, [forgeState, activeUid]);

  // Hydrate per-UID forge state once auth resolves
  useEffect(() => {
    if (!authReady) return;
    const key = activeUid ?? '__guest__';
    if (loadedKeyRef.current === key) return;
    loadedKeyRef.current = key;
    const loaded = loadLocalForgeState(activeUid);
    forgeRef.current = loaded;
    setForgeState(loaded);
  }, [authReady, activeUid]);

  // Load expandable admin-created custom recipes from /game_definitions/forge_recipes
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    void loadCustomForgeRecipesFromCloud().then((recipes) => {
      if (!cancelled && recipes.length > 0) {
        setCloudRecipes(recipes);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady]);

  const effectiveForgeState = useMemo<ForgeProgressionState>(() => {
    if (cloudRecipes.length === 0) return forgeState;
    const byId = new Map<string, ForgeRecipe>();
    for (const r of cloudRecipes) byId.set(r.id, r);
    for (const r of forgeState.customRecipes) byId.set(r.id, r);
    return {
      ...forgeState,
      customRecipes: Array.from(byId.values()),
    };
  }, [forgeState, cloudRecipes]);

  const allRecipes = useMemo(
    () => getAllRecipes(effectiveForgeState),
    [effectiveForgeState],
  );

  const discountPct = useMemo(
    () => getBlacksmithDiscountPct(forgeState.forgeLevel),
    [forgeState.forgeLevel],
  );

  const executeLockedTransaction = useCallback(
    async <T,>(
      action: ForgeSection,
      runner: () => ForgeOperationResult<T>,
    ): Promise<ForgeOperationResult<T>> => {
      if (txLockRef.current) {
        const errRes: ForgeOperationResult<T> = {
          ok: false,
          error: 'TRANSACTION_IN_PROGRESS',
          inventoryState: invRef.current,
          forgeState: forgeRef.current,
          goldDelta: 0,
        };
        setLastFeedback({
          id: `fb_${Date.now()}`,
          ok: false,
          action,
          error: 'TRANSACTION_IN_PROGRESS',
          timestamp: Date.now(),
        });
        return errRes;
      }

      txLockRef.current = true;
      setIsForging(true);
      soundFX.playAnvilStrike(false);

      try {
        const res = runner();
        if (!res.ok) {
          setLastFeedback({
            id: `fb_${Date.now()}`,
            ok: false,
            action,
            error: res.error ?? 'ITEM_NOT_FOUND',
            timestamp: Date.now(),
          });
          return res;
        }

        // Strict atomic currency guard: never allow negative gold or desynced items
        if (res.goldDelta < 0) {
          const spent = spendGold(Math.abs(res.goldDelta));
          if (!spent) {
            const failRes: ForgeOperationResult<T> = {
              ok: false,
              error: 'INSUFFICIENT_GOLD',
              inventoryState: invRef.current,
              forgeState: forgeRef.current,
              goldDelta: 0,
            };
            setLastFeedback({
              id: `fb_${Date.now()}`,
              ok: false,
              action,
              error: 'INSUFFICIENT_GOLD',
              timestamp: Date.now(),
            });
            return failRes;
          }
          goldRef.current = Math.max(0, goldRef.current + res.goldDelta);
        } else if (res.goldDelta > 0) {
          creditGold(res.goldDelta);
          goldRef.current += res.goldDelta;
        }

        invRef.current = res.inventoryState;
        replaceInventoryState(res.inventoryState);

        forgeRef.current = res.forgeState;
        setForgeState(res.forgeState);

        soundFX.playAnvilStrike(true);

        const latestHist = res.forgeState.history[0];
        setLastFeedback({
          id: `fb_${Date.now()}`,
          ok: true,
          action,
          itemId: res.receipt?.targetItemId ?? latestHist?.itemId,
          itemNameFallback: latestHist?.itemNameFallback,
          detail: latestHist?.detail,
          goldDelta: res.goldDelta,
          xpGained: res.receipt?.xpGained ?? 0,
          timestamp: Date.now(),
        });

        if (activeUid && res.receipt) {
          void recordForgeReceiptToCloud(activeUid, res.receipt);
        }

        // Crisp forge animation cooldown prevents conflicting simultaneous double-clicks
        await new Promise((resolve) => setTimeout(resolve, 260));
        return res;
      } finally {
        txLockRef.current = false;
        setIsForging(false);
      }
    },
    [activeUid, creditGold, replaceInventoryState, spendGold],
  );

  const performEnhance = useCallback(
    (instanceId: string) =>
      executeLockedTransaction('enhance', () =>
        enhanceEquipment(invRef.current, forgeRef.current, goldRef.current, instanceId),
      ),
    [executeLockedTransaction],
  );

  const performCraft = useCallback(
    (recipeId: string) =>
      executeLockedTransaction('craft', () =>
        craftFromRecipe(invRef.current, effectiveForgeState, recipeId, goldRef.current),
      ),
    [effectiveForgeState, executeLockedTransaction],
  );

  const performFuse = useCallback(
    (primaryId: string, sacrificeId: string) =>
      executeLockedTransaction('fuse', () =>
        fuseEquipment(invRef.current, forgeRef.current, goldRef.current, primaryId, sacrificeId),
      ),
    [executeLockedTransaction],
  );

  const performDismantle = useCallback(
    (instanceId: string) =>
      executeLockedTransaction('dismantle', () =>
        dismantleEquipment(invRef.current, forgeRef.current, instanceId),
      ),
    [executeLockedTransaction],
  );

  const performAwaken = useCallback(
    (instanceId: string) =>
      executeLockedTransaction('awaken', () =>
        awakenEquipment(invRef.current, forgeRef.current, goldRef.current, instanceId),
      ),
    [executeLockedTransaction],
  );

  const performImbueAttribute = useCallback(
    (instanceId: string, chosenStat: StatKey, replaceStat?: StatKey) =>
      executeLockedTransaction('attributes', () =>
        imbueAdditionalAttribute(
          invRef.current,
          forgeRef.current,
          goldRef.current,
          instanceId,
          chosenStat,
          replaceStat,
        ),
      ),
    [executeLockedTransaction],
  );

  const performDiscoverRecipe = useCallback(
    (recipeId: string) =>
      executeLockedTransaction('progression', () =>
        discoverRecipe(invRef.current, effectiveForgeState, recipeId, goldRef.current),
      ),
    [effectiveForgeState, executeLockedTransaction],
  );

  const createAdminCustomRecipe = useCallback(
    async (draft: Omit<ForgeRecipe, 'currencyId' | 'isCustom' | 'createdBy' | 'createdAt'>) => {
      const nowIso = new Date().toISOString();
      const candidate: ForgeRecipe = {
        ...draft,
        currencyId: 'gold',
        isCustom: true,
        createdBy: user?.email ?? 'admin',
        createdAt: nowIso,
      };
      const res = addCustomForgeRecipe(forgeRef.current, candidate, nowIso);
      if (!res.ok || !res.recipe) {
        return { ok: false, syncedToCloud: false, error: 'INVALID_RECIPE' as const };
      }

      forgeRef.current = res.forgeState;
      setForgeState(res.forgeState);

      const merged = [
        ...cloudRecipes.filter((r) => r.id !== res.recipe!.id),
        res.recipe,
      ];
      setCloudRecipes(merged);

      const synced = activeUid ? await publishCustomForgeRecipesToCloud(merged) : false;
      return { ok: true, syncedToCloud: synced, recipe: res.recipe };
    },
    [activeUid, cloudRecipes, user?.email],
  );

  const clearFeedback = useCallback(() => {
    setLastFeedback(null);
  }, []);

  const value = useMemo<ForgeContextValue>(
    () => ({
      forgeState: effectiveForgeState,
      allRecipes,
      spendableGold: idleState.gold,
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
      createAdminCustomRecipe,
      clearFeedback,
    }),
    [
      effectiveForgeState,
      allRecipes,
      idleState.gold,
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
      createAdminCustomRecipe,
      clearFeedback,
    ],
  );

  return <ForgeContext.Provider value={value}>{children}</ForgeContext.Provider>;
}

export function useForge(): ForgeContextValue {
  const ctx = useContext(ForgeContext);
  if (!ctx) {
    throw new Error('useForge must be used inside ForgeProvider');
  }
  return ctx;
}

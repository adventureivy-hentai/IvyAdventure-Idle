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
import { gameEngine, gameEventBus } from '../../game/engine';
import { useAuth } from '../auth';
import { useForge } from '../forge';
import { useIdle } from '../idle';
import { useInventory } from '../inventory';
import { useSave } from '../save';
import { useWorld } from '../world';
import { getPetById } from './petCatalog';
import {
  fetchAuthoritativeServerTimeMs,
  recordProgressionReceiptToCloud,
} from './progressionCloudService';
import {
  canUnlockPet,
  claimAchievementReward,
  claimQuestReward,
  computeActivePetCombatBonuses,
  consumeItemQuantityFromInventory,
  equipCosmeticRewardInState,
  getPetUpgradeCost,
  refreshQuestResetsIfNeeded,
  type ClaimOutcome,
  type ProgressionExternalSources,
} from './progressionLogic';
import {
  loadLocalProgressionState,
  saveLocalProgressionState,
} from './progressionPersistence';
import type { CosmeticRewardCategory, PlayerProgressionState } from './types';

interface ProgressionContextValue {
  progression: PlayerProgressionState;
  externalSources: ProgressionExternalSources;
  serverTimeVerified: boolean;
  syncServerClockNow: () => Promise<void>;
  claimQuest: (questId: string) => ClaimOutcome;
  claimAchievement: (achievementId: string) => ClaimOutcome;
  unlockPetById: (petId: string) => { ok: boolean; reason?: string };
  upgradePetById: (petId: string) => { ok: boolean; reason?: string };
  toggleEquipPet: (petId: string | null) => void;
  equipCosmetic: (rewardId: string | null, category: CosmeticRewardCategory) => void;
  performGuildTribute: () => { ok: boolean; reason?: string };
  sendAllianceSalute: () => void;
}

const ProgressionContext = createContext<ProgressionContextValue | null>(null);

export function ProgressionProvider({ children }: { children: ReactNode }) {
  const { user, profile, authReady } = useAuth();
  const { idleState, creditXpAndGold, spendGold } = useIdle();
  const { inventory, addItemsBatch, replaceInventoryState, setPetSquadBonus } = useInventory();
  const { forgeState } = useForge();
  const { worldState } = useWorld();
  const { vault } = useSave();

  const activeUid = user?.uid ?? null;
  const [progression, setProgression] = useState<PlayerProgressionState>(() =>
    loadLocalProgressionState(null),
  );
  const [serverTimeVerified, setServerTimeVerified] = useState(false);

  const stateRef = useRef<PlayerProgressionState>(progression);
  const loadedKeyRef = useRef<string | undefined>(undefined);
  const prevForgeOpsRef = useRef<number>(forgeState.totalOperations);
  const prevDungeonCountRef = useRef<number>(worldState.dungeonHistory.length);
  const prevTowerFloorRef = useRef<number>(worldState.towerHighestClearedFloor);

  useEffect(() => {
    stateRef.current = progression;
    saveLocalProgressionState(activeUid, progression);
  }, [progression, activeUid]);

  // Hydrate per-UID progression once auth resolves
  useEffect(() => {
    if (!authReady) return;
    const key = activeUid ?? '__guest__';
    if (loadedKeyRef.current === key) return;
    loadedKeyRef.current = key;
    const loaded = loadLocalProgressionState(activeUid);
    stateRef.current = loaded;
    setProgression(loaded);
    setServerTimeVerified(false);
  }, [authReady, activeUid]);

  // Sync authoritative server timestamp for Daily (UTC date) & Weekly (ISO week) resets
  const syncServerClockNow = useCallback(async () => {
    if (!activeUid) {
      setServerTimeVerified(false);
      setProgression((prev) => refreshQuestResetsIfNeeded(prev, Date.now()).nextState);
      return;
    }
    const serverMs = await fetchAuthoritativeServerTimeMs(activeUid);
    const effectiveMs = serverMs ?? Date.now();
    setServerTimeVerified(serverMs !== null);
    setProgression((prev) => {
      const res = refreshQuestResetsIfNeeded(prev, effectiveMs);
      if (res.dailyReset) {
        void recordProgressionReceiptToCloud(activeUid, {
          receiptId: `rst_daily_${res.nextState.counters.dailyDateKey}_${effectiveMs}`,
          kind: 'daily_reset',
          targetId: res.nextState.counters.dailyDateKey,
          gemsDelta: 0,
          goldDelta: 0,
          dateKey: res.nextState.counters.dailyDateKey,
        });
      }
      if (res.weeklyReset) {
        void recordProgressionReceiptToCloud(activeUid, {
          receiptId: `rst_weekly_${res.nextState.counters.weeklyKey}_${effectiveMs}`,
          kind: 'weekly_reset',
          targetId: res.nextState.counters.weeklyKey,
          gemsDelta: 0,
          goldDelta: 0,
          dateKey: res.nextState.counters.weeklyKey,
        });
      }
      return res.nextState;
    });
  }, [activeUid]);

  useEffect(() => {
    if (!authReady) return;
    void syncServerClockNow();
    const timer = setInterval(() => {
      void syncServerClockNow();
    }, 120_000);
    return () => clearInterval(timer);
  }, [authReady, syncServerClockNow]);

  // Track real live combat rewards (kills, wave clears, boss defeats)
  useEffect(() => {
    const offReward = gameEventBus.on('battle:reward', (ev) => {
      setProgression((prev) => {
        const synced = refreshQuestResetsIfNeeded(
          prev,
          prev.lastServerTimestampMs ?? Date.now(),
        ).nextState;
        const c = synced.counters;
        if (ev.kind === 'kill') {
          const bossMap =
            ev.isBoss && ev.enemyCharacterId
              ? {
                  ...c.bossesDefeatedById,
                  [ev.enemyCharacterId]: (c.bossesDefeatedById[ev.enemyCharacterId] ?? 0) + 1,
                }
              : c.bossesDefeatedById;
          return {
            ...synced,
            counters: {
              ...c,
              totalEnemiesDefeated: c.totalEnemiesDefeated + 1,
              totalBossesDefeated: c.totalBossesDefeated + (ev.isBoss ? 1 : 0),
              bossesDefeatedById: bossMap,
              dailyEnemiesDefeated: c.dailyEnemiesDefeated + 1,
              weeklyEnemiesDefeated: c.weeklyEnemiesDefeated + 1,
            },
          };
        }
        if (ev.kind === 'wave_clear') {
          return {
            ...synced,
            counters: {
              ...c,
              totalWavesCleared: c.totalWavesCleared + 1,
              dailyWavesCleared: c.dailyWavesCleared + 1,
            },
          };
        }
        return synced;
      });
    });

    const offEncounter = gameEventBus.on('battle:encounterResult', (ev) => {
      if (!ev.victory) return;
      setProgression((prev) => {
        const c = prev.counters;
        const bossMap = ev.bossDefeated && ev.bossId
          ? { ...c.bossesDefeatedById, [ev.bossId]: (c.bossesDefeatedById[ev.bossId] ?? 0) + 1 }
          : c.bossesDefeatedById;
        return {
          ...prev,
          counters: {
            ...c,
            totalBossesDefeated: c.totalBossesDefeated + (ev.bossDefeated ? 1 : 0),
            bossesDefeatedById: bossMap,
          },
        };
      });
    });

    return () => {
      offReward();
      offEncounter();
    };
  }, []);

  // Track real Forge operations incrementally for daily/weekly quests
  useEffect(() => {
    const delta = forgeState.totalOperations - prevForgeOpsRef.current;
    prevForgeOpsRef.current = forgeState.totalOperations;
    if (delta <= 0) return;
    setProgression((prev) => ({
      ...prev,
      counters: {
        ...prev.counters,
        dailyForgeOps: prev.counters.dailyForgeOps + delta,
        weeklyForgeOps: prev.counters.weeklyForgeOps + delta,
      },
    }));
  }, [forgeState.totalOperations]);

  // Track real Dungeon victories incrementally for daily/weekly quests
  useEffect(() => {
    const total = worldState.dungeonHistory.length;
    const prevCount = prevDungeonCountRef.current;
    prevDungeonCountRef.current = total;
    if (total <= prevCount) return;
    const latest = worldState.dungeonHistory[0];
    if (!latest?.victory) return;
    setProgression((prev) => ({
      ...prev,
      counters: {
        ...prev.counters,
        dailyDungeonRuns: prev.counters.dailyDungeonRuns + 1,
        weeklyDungeonRuns: prev.counters.weeklyDungeonRuns + 1,
      },
    }));
  }, [worldState.dungeonHistory]);

  // Track real Tower floor clears incrementally for weekly quests
  useEffect(() => {
    const floor = worldState.towerHighestClearedFloor;
    const prevFloor = prevTowerFloorRef.current;
    prevTowerFloorRef.current = floor;
    if (floor <= prevFloor) return;
    const gained = floor - prevFloor;
    setProgression((prev) => ({
      ...prev,
      counters: {
        ...prev.counters,
        weeklyTowerClears: prev.counters.weeklyTowerClears + gained,
      },
    }));
  }, [worldState.towerHighestClearedFloor]);

  // Push active Pet Passive Stats + Battlefield companion sprite cleanly whenever activePetId or pet levels change
  const activePetBonus = useMemo(
    () => computeActivePetCombatBonuses(progression),
    [progression],
  );

  useEffect(() => {
    setPetSquadBonus(activePetBonus);
    const activePetDef = progression.activePetId ? getPetById(progression.activePetId) : undefined;
    gameEngine.setActivePet(
      activePetDef
        ? { petId: activePetDef.id, hasBattlefieldSprite: activePetDef.hasBattlefieldSprite }
        : null,
    );
  }, [activePetBonus, progression.activePetId, setPetSquadBonus]);

  useEffect(() => {
    const offReady = gameEventBus.on('scene:ready', () => {
      const petId = stateRef.current.activePetId;
      const petDef = petId ? getPetById(petId) : undefined;
      gameEngine.setActivePet(
        petDef ? { petId: petDef.id, hasBattlefieldSprite: petDef.hasBattlefieldSprite } : null,
      );
    });
    return () => offReady();
  }, []);

  const externalSources = useMemo<ProgressionExternalSources>(
    () => ({
      worldState,
      inventory,
      forgeState,
      commanderLevel: Math.max(profile?.commanderLevel ?? 1, vault.commanderLevel),
      hasCustomizedProfile: Boolean(
        profile && (profile.avatarId !== 'hero_lyra_crimson' || profile.emailVerified),
      ),
    }),
    [worldState, inventory, forgeState, profile, vault.commanderLevel],
  );

  const claimQuest = useCallback(
    (questId: string): ClaimOutcome => {
      const nowMs = stateRef.current.lastServerTimestampMs ?? Date.now();
      const res = claimQuestReward(stateRef.current, questId, externalSources, nowMs);
      if (!res.ok) return res;

      stateRef.current = res.nextState;
      setProgression(res.nextState);
      soundFX.playUiClick();

      if (res.goldGranted > 0) creditXpAndGold(0, res.goldGranted);
      if (res.itemsGranted.length > 0) addItemsBatch(res.itemsGranted);
      if (activeUid && res.receipt) {
        void recordProgressionReceiptToCloud(activeUid, res.receipt);
      }
      return res;
    },
    [activeUid, externalSources, creditXpAndGold, addItemsBatch],
  );

  const claimAchievement = useCallback(
    (achievementId: string): ClaimOutcome => {
      const nowMs = stateRef.current.lastServerTimestampMs ?? Date.now();
      const res = claimAchievementReward(stateRef.current, achievementId, externalSources, nowMs);
      if (!res.ok) return res;

      stateRef.current = res.nextState;
      setProgression(res.nextState);
      soundFX.playUiClick();

      if (res.goldGranted > 0) creditXpAndGold(0, res.goldGranted);
      if (res.itemsGranted.length > 0) addItemsBatch(res.itemsGranted);
      if (activeUid && res.receipt) {
        void recordProgressionReceiptToCloud(activeUid, res.receipt);
      }
      return res;
    },
    [activeUid, externalSources, creditXpAndGold, addItemsBatch],
  );

  const unlockPetById = useCallback(
    (petId: string): { ok: boolean; reason?: string } => {
      const check = canUnlockPet(stateRef.current, petId, idleState.gold, inventory);
      if (!check.ok) return { ok: false, reason: check.reason };

      const petDef = check.petDef;
      if (petDef.unlockGoldCost > 0) {
        const paid = spendGold(petDef.unlockGoldCost);
        if (!paid) return { ok: false, reason: 'INSUFFICIENT_GOLD' };
      }

      if (petDef.unlockMaterial) {
        const nextInv = consumeItemQuantityFromInventory(
          inventory,
          petDef.unlockMaterial.itemId,
          petDef.unlockMaterial.quantity,
        );
        if (!nextInv) return { ok: false, reason: 'INSUFFICIENT_MATERIALS' };
        replaceInventoryState(nextInv);
      }

      const nowIso = new Date().toISOString();
      const next: PlayerProgressionState = {
        ...stateRef.current,
        ownedPets: {
          ...stateRef.current.ownedPets,
          [petId]: { petId, level: 1, xp: 0, unlockedAtIso: nowIso },
        },
        activePetId: stateRef.current.activePetId ?? petId,
      };
      stateRef.current = next;
      setProgression(next);
      soundFX.playUiClick();

      if (activeUid) {
        void recordProgressionReceiptToCloud(activeUid, {
          receiptId: `pet_unlock_${petId}_${Date.now()}`,
          kind: 'pet_unlock',
          targetId: petId,
          gemsDelta: 0,
          goldDelta: -petDef.unlockGoldCost,
          dateKey: next.counters.dailyDateKey,
        });
      }
      return { ok: true };
    },
    [activeUid, idleState.gold, inventory, spendGold, replaceInventoryState],
  );

  const upgradePetById = useCallback(
    (petId: string): { ok: boolean; reason?: string } => {
      const owned = stateRef.current.ownedPets[petId];
      const def = getPetById(petId);
      if (!owned || !def) return { ok: false, reason: 'NOT_OWNED' };
      if (owned.level >= def.maxLevel) return { ok: false, reason: 'MAX_LEVEL' };

      const cost = getPetUpgradeCost(def, owned.level);
      if (idleState.gold < cost.gold) return { ok: false, reason: 'INSUFFICIENT_GOLD' };

      if (cost.materialId && cost.materialQty > 0) {
        const nextInv = consumeItemQuantityFromInventory(inventory, cost.materialId, cost.materialQty);
        if (!nextInv) return { ok: false, reason: 'INSUFFICIENT_MATERIALS' };
        replaceInventoryState(nextInv);
      }

      if (cost.gold > 0 && !spendGold(cost.gold)) {
        return { ok: false, reason: 'INSUFFICIENT_GOLD' };
      }

      const next: PlayerProgressionState = {
        ...stateRef.current,
        ownedPets: {
          ...stateRef.current.ownedPets,
          [petId]: {
            ...owned,
            level: owned.level + 1,
            xp: owned.xp + 100,
          },
        },
      };
      stateRef.current = next;
      setProgression(next);
      soundFX.playUiClick();

      if (activeUid) {
        void recordProgressionReceiptToCloud(activeUid, {
          receiptId: `pet_upg_${petId}_lv${owned.level + 1}_${Date.now()}`,
          kind: 'pet_upgrade',
          targetId: petId,
          gemsDelta: 0,
          goldDelta: -cost.gold,
          dateKey: next.counters.dailyDateKey,
        });
      }
      return { ok: true };
    },
    [activeUid, idleState.gold, inventory, spendGold, replaceInventoryState],
  );

  const toggleEquipPet = useCallback((petId: string | null) => {
    if (petId !== null && !stateRef.current.ownedPets[petId]) return;
    soundFX.playUiClick();
    setProgression((prev) => ({
      ...prev,
      activePetId: prev.activePetId === petId ? null : petId,
    }));
  }, []);

  const equipCosmetic = useCallback(
    (rewardId: string | null, category: CosmeticRewardCategory) => {
      soundFX.playUiClick();
      setProgression((prev) => equipCosmeticRewardInState(prev, rewardId, category));
    },
    [],
  );

  const performGuildTribute = useCallback((): { ok: boolean; reason?: string } => {
    const tributeCost = 50;
    if (idleState.gold < tributeCost) return { ok: false, reason: 'INSUFFICIENT_GOLD' };
    if (!spendGold(tributeCost)) return { ok: false, reason: 'INSUFFICIENT_GOLD' };
    soundFX.playUiClick();
    setProgression((prev) => ({
      ...prev,
      counters: {
        ...prev.counters,
        totalGuildTributes: prev.counters.totalGuildTributes + 1,
      },
    }));
    return { ok: true };
  }, [idleState.gold, spendGold]);

  const sendAllianceSalute = useCallback(() => {
    soundFX.playUiClick();
    setProgression((prev) => ({
      ...prev,
      counters: {
        ...prev.counters,
        totalSocialSalutes: prev.counters.totalSocialSalutes + 1,
      },
    }));
  }, []);

  const value = useMemo<ProgressionContextValue>(
    () => ({
      progression,
      externalSources,
      serverTimeVerified,
      syncServerClockNow,
      claimQuest,
      claimAchievement,
      unlockPetById,
      upgradePetById,
      toggleEquipPet,
      equipCosmetic,
      performGuildTribute,
      sendAllianceSalute,
    }),
    [
      progression,
      externalSources,
      serverTimeVerified,
      syncServerClockNow,
      claimQuest,
      claimAchievement,
      unlockPetById,
      upgradePetById,
      toggleEquipPet,
      equipCosmetic,
      performGuildTribute,
      sendAllianceSalute,
    ],
  );

  return <ProgressionContext.Provider value={value}>{children}</ProgressionContext.Provider>;
}

export function useProgression(): ProgressionContextValue {
  const ctx = useContext(ProgressionContext);
  if (!ctx) {
    throw new Error('useProgression must be used inside ProgressionProvider');
  }
  return ctx;
}

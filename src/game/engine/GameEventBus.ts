import type { BiomeKey } from '../battlefield/types';
import type { CombatHudSnapshot, EncounterConfig, EncounterMode, HeroCombatBonus, UnitDamageStats } from '../combat/types';
import type { BattleSpeed, FxIntensity } from '../../shared/types';
import type { CombatRewardTick } from '../../modules/idle/types';

export interface EncounterResultPayload {
  readonly victory: boolean;
  readonly mode: EncounterMode;
  readonly regionId?: string;
  readonly dungeonId?: string;
  readonly difficulty?: string;
  readonly towerFloor?: number;
  readonly stage: number;
  readonly elapsedSec: number;
  readonly bossId?: string;
  readonly bossDefeated: boolean;
  readonly stats: readonly UnitDamageStats[];
}

export type LoadingStepKey =
  | 'loadingStepInit'
  | 'loadingStepSprites'
  | 'loadingStepEnvironments'
  | 'loadingStepAnimations'
  | 'loadingStepReady';

export interface LoadingProgressPayload {
  readonly progress: number;
  readonly stepKey: LoadingStepKey;
}

export interface FxSettingsPayload {
  readonly intensity: FxIntensity;
  readonly reducedMotion: boolean;
}

export interface ReloadCharacterPayload {
  readonly characterId: string;
  readonly customImageUrl?: string;
}

export interface ActivePetPayload {
  readonly petId: string;
  readonly hasBattlefieldSprite: boolean;
}

type EventMap = {
  'boot:progress': LoadingProgressPayload;
  'boot:complete': undefined;
  'scene:ready': { biome: BiomeKey };
  'battle:hud': CombatHudSnapshot;
  'battle:reward': CombatRewardTick;
  'battle:encounterResult': EncounterResultPayload;
  'cmd:setBiome': BiomeKey;
  'cmd:launchEncounter': EncounterConfig | null;
  'cmd:setPaused': boolean;
  'cmd:setSpeed': BattleSpeed;
  'cmd:setFx': FxSettingsPayload;
  'cmd:resetScene': undefined;
  'cmd:nextWave': undefined;
  'cmd:reloadCharacter': ReloadCharacterPayload;
  'cmd:applyEquipmentBonuses': Record<string, HeroCombatBonus>;
  'cmd:setActivePet': ActivePetPayload | null;
};

type Listener<K extends keyof EventMap> = EventMap[K] extends undefined
  ? () => void
  : (payload: EventMap[K]) => void;

class TypedGameEventBus {
  private readonly listeners = new Map<keyof EventMap, Set<(...args: unknown[]) => void>>();

  public on<K extends keyof EventMap>(event: K, listener: Listener<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as (...args: unknown[]) => void);
    return () => {
      this.off(event, listener);
    };
  }

  public off<K extends keyof EventMap>(event: K, listener: Listener<K>): void {
    this.listeners.get(event)?.delete(listener as (...args: unknown[]) => void);
  }

  public emit<K extends keyof EventMap>(
    event: K,
    ...args: EventMap[K] extends undefined ? [] : [EventMap[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const listener of set) {
      listener(...args);
    }
  }

  public clearAll(): void {
    this.listeners.clear();
  }
}

export const gameEventBus = new TypedGameEventBus();

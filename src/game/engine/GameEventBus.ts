import type { BiomeKey } from '../battlefield/types';
import type { BattleSpeed, FxIntensity } from '../../shared/types';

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

export interface BossHudSnapshot {
  readonly name: string;
  readonly hp: number;
  readonly maxHp: number;
}

export interface BattleHudSnapshot {
  readonly stage: number;
  readonly wave: number;
  readonly totalWaves: number;
  readonly defeatedInWave: number;
  readonly totalInWave: number;
  readonly waveTransition: boolean;
  readonly boss: BossHudSnapshot | null;
}

export interface ReloadCharacterPayload {
  readonly characterId: string;
  readonly customImageUrl?: string;
}

type EventMap = {
  'boot:progress': LoadingProgressPayload;
  'boot:complete': undefined;
  'scene:ready': { biome: BiomeKey };
  'battle:hud': BattleHudSnapshot;
  'cmd:setBiome': BiomeKey;
  'cmd:setPaused': boolean;
  'cmd:setSpeed': BattleSpeed;
  'cmd:setFx': FxSettingsPayload;
  'cmd:resetScene': undefined;
  'cmd:nextWave': undefined;
  'cmd:reloadCharacter': ReloadCharacterPayload;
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

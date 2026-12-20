import Phaser from 'phaser';
import { createPhaserConfig } from './engineConfig';
import { gameEventBus, type ActivePetPayload } from './GameEventBus';
import type { BiomeKey } from '../battlefield/types';
import type { EncounterConfig, HeroCombatBonus } from '../combat/types';
import type { BattleSpeed, FxIntensity } from '../../shared/types';

export class GameEngine {
  private game: Phaser.Game | null = null;
  private mountedContainer: HTMLElement | null = null;

  public mount(container: HTMLElement): void {
    if (this.game && this.mountedContainer === container) return;
    if (this.game) {
      this.destroy();
    }
    this.mountedContainer = container;
    this.game = new Phaser.Game(createPhaserConfig(container));
  }

  public setBiome(biome: BiomeKey): void {
    gameEventBus.emit('cmd:setBiome', biome);
  }

  public launchEncounter(config: EncounterConfig | null): void {
    gameEventBus.emit('cmd:launchEncounter', config);
  }

  public setPaused(paused: boolean): void {
    gameEventBus.emit('cmd:setPaused', paused);
  }

  public setSpeed(speed: BattleSpeed): void {
    gameEventBus.emit('cmd:setSpeed', speed);
  }

  public setFxSettings(intensity: FxIntensity, reducedMotion: boolean): void {
    gameEventBus.emit('cmd:setFx', { intensity, reducedMotion });
  }

  public resetScene(): void {
    gameEventBus.emit('cmd:resetScene');
  }

  public nextWave(): void {
    gameEventBus.emit('cmd:nextWave');
  }

  public reloadCharacter(characterId: string, customImageUrl?: string): void {
    gameEventBus.emit('cmd:reloadCharacter', { characterId, customImageUrl });
  }

  public applyHeroEquipmentBonuses(bonuses: Record<string, HeroCombatBonus>): void {
    gameEventBus.emit('cmd:applyEquipmentBonuses', bonuses);
  }

  public setActivePet(pet: ActivePetPayload | null): void {
    gameEventBus.emit('cmd:setActivePet', pet);
  }

  public destroy(): void {
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
    this.mountedContainer = null;
  }
}

export const gameEngine = new GameEngine();

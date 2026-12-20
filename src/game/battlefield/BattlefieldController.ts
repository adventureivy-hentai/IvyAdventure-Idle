import { getBiomeByKey } from './EnvironmentRegistry';
import type { BiomeDefinition, BiomeKey } from './types';
import type { BattleSpeed } from '../../shared/types';

export class BattlefieldController {
  private activeBiomeKey: BiomeKey = 'ruined_village';
  private paused = false;
  private speed: BattleSpeed = 1;

  public getBiome(): BiomeDefinition {
    return getBiomeByKey(this.activeBiomeKey);
  }

  public setBiome(key: BiomeKey): BiomeDefinition {
    this.activeBiomeKey = key;
    return this.getBiome();
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public getSpeed(): BattleSpeed {
    return this.speed;
  }

  public setSpeed(speed: BattleSpeed): void {
    this.speed = speed;
  }
}

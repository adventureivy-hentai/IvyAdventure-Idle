import Phaser from 'phaser';
import {
  ALL_ANIMATION_STATES,
  characterAnimationRegistry,
  type AnimationStateKey,
  type CharacterCategory,
} from '../registry/CharacterAnimationRegistry';

export interface PlayAnimationOptions {
  readonly ignoreIfPlaying?: boolean;
  readonly onComplete?: () => void;
}

/**
 * Reusable animation controller wrapping a Phaser Sprite.
 * Combat code triggers semantic states ("attack", "skill", "hurt", "death")
 * and never touches raw frame numbers or sheet coordinates.
 */
export class CharacterAnimationController {
  public readonly characterId: string;
  public readonly category: CharacterCategory;
  protected readonly sprite: Phaser.GameObjects.Sprite;
  private currentState: AnimationStateKey | null = null;
  private speedMultiplier = 1;

  constructor(
    characterId: string,
    sprite: Phaser.GameObjects.Sprite,
    category: CharacterCategory = 'hero',
  ) {
    this.characterId = characterId;
    this.sprite = sprite;
    this.category = category;
    this.applyConfigTransform();
  }

  public applyConfigTransform(): void {
    const cfg = characterAnimationRegistry.get(this.characterId);
    if (!cfg || !this.sprite.active) return;
    this.sprite.setOrigin(cfg.originX, cfg.originY);
    this.sprite.setScale(cfg.scale);
  }

  public getCurrentState(): AnimationStateKey | null {
    return this.currentState;
  }

  public getAvailableStates(): readonly AnimationStateKey[] {
    return ALL_ANIMATION_STATES.filter((state) => {
      const resolved = characterAnimationRegistry.resolveAnimation(this.characterId, state);
      return resolved !== null && !resolved.usedFallback;
    });
  }

  public setSpeedMultiplier(multiplier: number): void {
    this.speedMultiplier = Math.max(0.1, multiplier);
    if (this.sprite.active) {
      this.sprite.anims.timeScale = this.speedMultiplier;
    }
  }

  public play(state: AnimationStateKey, options?: PlayAnimationOptions): boolean {
    if (!this.sprite.active) return false;
    const resolved = characterAnimationRegistry.resolveAnimation(this.characterId, state);
    if (!resolved) return false;
    if (!this.sprite.scene.anims.exists(resolved.phaserKey)) return false;

    this.currentState = state;
    this.sprite.anims.timeScale = this.speedMultiplier;
    this.sprite.play(resolved.phaserKey, options?.ignoreIfPlaying ?? false);

    if (options?.onComplete) {
      this.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        if (this.sprite.active) {
          options.onComplete?.();
        }
      });
    }
    return true;
  }

  public playOnceThen(state: AnimationStateKey, nextState: AnimationStateKey): boolean {
    return this.play(state, {
      onComplete: () => {
        if (this.sprite.active && this.currentState === state) {
          this.play(nextState);
        }
      },
    });
  }
}

export class HeroAnimationController extends CharacterAnimationController {
  constructor(characterId: string, sprite: Phaser.GameObjects.Sprite) {
    super(characterId, sprite, 'hero');
  }

  public playIdle(): boolean {
    return this.play('idle', { ignoreIfPlaying: true });
  }

  public playAttack(): boolean {
    return this.playOnceThen('attack', 'idle');
  }

  public playSkill(): boolean {
    return this.playOnceThen('skill', 'idle');
  }

  public playHurt(): boolean {
    return this.playOnceThen('hurt', 'idle');
  }

  public playVictory(): boolean {
    return this.play('victory', { ignoreIfPlaying: true });
  }
}

export class MonsterAnimationController extends CharacterAnimationController {
  constructor(characterId: string, sprite: Phaser.GameObjects.Sprite) {
    super(characterId, sprite, 'monster');
  }

  public playMarch(): boolean {
    return this.play('walk', { ignoreIfPlaying: true });
  }

  public playAttack(): boolean {
    return this.playOnceThen('attack', 'walk');
  }

  public playHurt(): boolean {
    return this.playOnceThen('hurt', 'walk');
  }

  public playDeath(): boolean {
    return this.play('death');
  }
}

export class BossAnimationController extends CharacterAnimationController {
  constructor(characterId: string, sprite: Phaser.GameObjects.Sprite) {
    super(characterId, sprite, 'boss');
  }

  public playMarch(): boolean {
    return this.play('walk', { ignoreIfPlaying: true });
  }

  public playSignatureSkill(): boolean {
    return this.playOnceThen('skill', 'walk');
  }

  public playAttack(): boolean {
    return this.playOnceThen('attack', 'walk');
  }

  public playHurt(): boolean {
    return this.playOnceThen('hurt', 'walk');
  }

  public playDeath(): boolean {
    return this.play('death');
  }
}

export class PetAnimationController extends CharacterAnimationController {
  constructor(characterId: string, sprite: Phaser.GameObjects.Sprite) {
    super(characterId, sprite, 'pet');
  }

  public playHover(): boolean {
    return this.play('idle', { ignoreIfPlaying: true });
  }

  public playAssist(): boolean {
    return this.playOnceThen('skill', 'idle');
  }
}

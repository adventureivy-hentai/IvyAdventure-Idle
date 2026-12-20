import Phaser from 'phaser';
import {
  buildSpriteSheetCanvas,
  getSpriteDefinition,
  registerBiomeTextures,
} from '../assets';
import { ENVIRONMENT_REGISTRY } from '../battlefield/EnvironmentRegistry';
import {
  characterAnimationRegistry,
  DEFAULT_CHARACTER_CONFIGS,
  getCharacterTextureKey,
  type CharacterAnimationConfig,
} from '../registry';
import { gameEventBus } from '../engine/GameEventBus';

function loadHtmlImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public create(): void {
    void this.runBootSequence();
  }

  private async runBootSequence(): Promise<void> {
    gameEventBus.emit('boot:progress', { progress: 12, stepKey: 'loadingStepInit' });

    // Seed registry with permanent character IDs and fallback configs
    characterAnimationRegistry.registerMany(DEFAULT_CHARACTER_CONFIGS);
    characterAnimationRegistry.clearPhaserAnimationTracking();

    // Load manifest.json + spritesheet.png for every registered character
    const configs = characterAnimationRegistry.getAll();
    const total = configs.length;

    for (let i = 0; i < total; i++) {
      const fallbackCfg = configs[i];
      const diskCfg = await characterAnimationRegistry.loadManifestFromDisk(fallbackCfg.id);
      const activeCfg: CharacterAnimationConfig = diskCfg ?? fallbackCfg;

      const img = await loadHtmlImage(activeCfg.spriteSheet);
      if (img) {
        characterAnimationRegistry.registerTextureInPhaser(this.textures, activeCfg, img, activeCfg.spriteSheet);
      } else {
        // Fallback procedural placeholder if disk spritesheet is temporarily missing
        const fallbackDef = getSpriteDefinition(
          activeCfg.id === 'ivy_knight' ? 'sheet_hero_kael' : activeCfg.id.replace('hero_', 'sheet_hero_').replace('mon_', 'sheet_mon_').replace('boss_', 'sheet_boss_'),
        );
        if (fallbackDef) {
          const canvas = buildSpriteSheetCanvas(fallbackDef);
          characterAnimationRegistry.registerTextureInPhaser(this.textures, activeCfg, canvas);
        } else {
          // Ensure a clean transparent placeholder texture exists so sprite creation never crashes
          const texKey = getCharacterTextureKey(activeCfg.id);
          if (!this.textures.exists(texKey)) {
            const c = document.createElement('canvas');
            c.width = activeCfg.frameWidth;
            c.height = activeCfg.frameHeight;
            this.textures.addSpriteSheet(texKey, c as unknown as HTMLImageElement, {
              frameWidth: activeCfg.frameWidth,
              frameHeight: activeCfg.frameHeight,
            });
          }
        }
      }

      const pct = 12 + Math.round(((i + 1) / Math.max(1, total)) * 48);
      gameEventBus.emit('boot:progress', { progress: pct, stepKey: 'loadingStepSprites' });
    }

    // Load torch flame prop spritesheet (environment prop)
    const torchDef = getSpriteDefinition('sheet_prop_torch');
    if (torchDef && !this.textures.exists('sheet_prop_torch')) {
      const torchCanvas = buildSpriteSheetCanvas(torchDef);
      this.textures.addSpriteSheet('sheet_prop_torch', torchCanvas as unknown as HTMLImageElement, {
        frameWidth: torchDef.width,
        frameHeight: torchDef.height,
      });
    }

    // Register gothic parallax environments
    gameEventBus.emit('boot:progress', { progress: 76, stepKey: 'loadingStepEnvironments' });
    for (const biome of ENVIRONMENT_REGISTRY) {
      registerBiomeTextures(this.textures, biome);
    }

    // Register all character animations through CharacterAnimationRegistry
    gameEventBus.emit('boot:progress', { progress: 92, stepKey: 'loadingStepAnimations' });
    for (const cfg of characterAnimationRegistry.getAll()) {
      characterAnimationRegistry.registerAnimationsInPhaser(this.anims, this.textures, cfg.id, true);
    }
    if (!this.anims.exists('anim_torch_burn') && this.textures.exists('sheet_prop_torch')) {
      this.anims.create({
        key: 'anim_torch_burn',
        frames: this.anims.generateFrameNumbers('sheet_prop_torch', { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1,
      });
    }

    gameEventBus.emit('boot:progress', { progress: 100, stepKey: 'loadingStepReady' });
    this.time.delayedCall(160, () => {
      gameEventBus.emit('boot:complete');
      this.scene.start('BattlefieldScene');
    });
  }
}

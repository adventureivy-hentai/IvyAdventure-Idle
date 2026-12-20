import Phaser from 'phaser';
import { BATTLEFIELD_LOGICAL_HEIGHT, BATTLEFIELD_LOGICAL_WIDTH } from '../../shared/constants';
import { BattlefieldController } from '../battlefield/BattlefieldController';
import type { BiomeDefinition, BiomeKey } from '../battlefield/types';
import { COMBAT_CONSTANTS, WAVE_DEFINITIONS, type WaveSpawnEntry } from '../combat/combatConstants';
import { STARTER_HERO_REGISTRY } from '../../modules/heroes';
import { getMonsterById } from '../monsters';
import { BOSS_REGISTRY } from '../bosses';
import {
  characterAnimationRegistry,
  getCharacterTextureKey,
} from '../registry';
import {
  BossAnimationController,
  HeroAnimationController,
  MonsterAnimationController,
} from '../controllers';
import { VfxManager } from '../vfx/VfxManager';
import { soundFX } from '../audio/SoundFX';
import { gameEventBus } from '../engine/GameEventBus';
import type { FxIntensity } from '../../shared/types';

interface HeroActor {
  readonly id: string;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Ellipse;
  readonly animController: HeroAnimationController;
  readonly homeX: number;
  readonly homeY: number;
  readonly attackStyle: 'melee' | 'ranged';
  readonly attackPower: number;
  readonly accentHex: number;
  readonly textHex: string;
  busy: boolean;
}

interface EnemyActor {
  readonly instanceId: number;
  readonly characterId: string;
  readonly name: string;
  readonly isBoss: boolean;
  readonly isRanged: boolean;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Ellipse;
  readonly animController: MonsterAnimationController | BossAnimationController;
  readonly hpBg: Phaser.GameObjects.Rectangle;
  readonly hpFill: Phaser.GameObjects.Rectangle;
  readonly targetX: number;
  readonly baseY: number;
  readonly walkSpeed: number;
  readonly attackPower: number;
  readonly hoverAmplitude: number;
  readonly phase: number;
  hp: number;
  readonly maxHp: number;
  state: 'walking' | 'fighting' | 'dying' | 'dead';
  attackTimer: number;
}

interface AmbientMote {
  readonly rect: Phaser.GameObjects.Rectangle;
  speedX: number;
  speedY: number;
  phase: number;
}

const HERO_TEXT_HEX_BY_ID: Record<string, string> = {
  hero_lyra_crimson: '#fbcfe8',
  hero_kael_shadow: '#ddd6fe',
  hero_soren_gale: '#bae6fd',
  hero_mira_thorn: '#f5d0fe',
  hero_vael_astral: '#a5f3fc',
};

export class BattlefieldScene extends Phaser.Scene {
  private readonly controller = new BattlefieldController();
  private vfx!: VfxManager;

  private skyImage!: Phaser.GameObjects.Image;
  private cloudsLayer!: Phaser.GameObjects.TileSprite;
  private farLayer!: Phaser.GameObjects.TileSprite;
  private midLayer!: Phaser.GameObjects.TileSprite;
  private groundLayer!: Phaser.GameObjects.TileSprite;
  private fogLayer!: Phaser.GameObjects.TileSprite;

  private torches: Phaser.GameObjects.Sprite[] = [];
  private torchHalos: Phaser.GameObjects.Arc[] = [];
  private ambientMotes: AmbientMote[] = [];

  private heroes: HeroActor[] = [];
  private enemies: EnemyActor[] = [];

  private stageNumber = 1;
  private waveIndex = 0;
  private defeatedInWave = 0;
  private totalInWave = 0;
  private waveTransition = false;
  private waveDelayMs = 0;
  private pendingSpawns: { entry: WaveSpawnEntry; remainingMs: number }[] = [];
  private enemyInstanceSeq = 1;

  private elapsedTime = 0;
  private heroActionTimerMs = 600;
  private heroTurnIdx = 0;

  private fxIntensity: FxIntensity = 'normal';
  private reducedMotion = false;
  private unsubscribers: (() => void)[] = [];

  constructor() {
    super('BattlefieldScene');
  }

  public create(): void {
    this.vfx = new VfxManager(this);
    this.torches = [];
    this.torchHalos = [];
    this.ambientMotes = [];
    this.heroes = [];
    this.enemies = [];
    this.pendingSpawns = [];
    this.stageNumber = 1;
    this.waveIndex = 0;
    this.waveTransition = false;
    this.waveDelayMs = 0;

    const biome = this.controller.getBiome();

    this.buildEnvironment(biome);
    this.buildTorches(biome);
    this.buildHeroes();
    this.buildAmbientMotes(biome);
    this.bindEvents();

    this.startWave(0);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup, this);

    gameEventBus.emit('scene:ready', { biome: biome.key });
  }

  private buildEnvironment(biome: BiomeDefinition): void {
    this.skyImage = this.add.image(0, 0, `bg_sky_${biome.key}`).setOrigin(0, 0).setDepth(0);
    this.cloudsLayer = this.add
      .tileSprite(0, 0, BATTLEFIELD_LOGICAL_WIDTH, BATTLEFIELD_LOGICAL_HEIGHT, `bg_clouds_${biome.key}`)
      .setOrigin(0, 0)
      .setDepth(1);
    this.farLayer = this.add
      .tileSprite(0, 0, BATTLEFIELD_LOGICAL_WIDTH, BATTLEFIELD_LOGICAL_HEIGHT, `bg_far_${biome.key}`)
      .setOrigin(0, 0)
      .setDepth(2);
    this.midLayer = this.add
      .tileSprite(0, 0, BATTLEFIELD_LOGICAL_WIDTH, BATTLEFIELD_LOGICAL_HEIGHT, `bg_mid_${biome.key}`)
      .setOrigin(0, 0)
      .setDepth(4);
    this.groundLayer = this.add
      .tileSprite(0, 0, BATTLEFIELD_LOGICAL_WIDTH, BATTLEFIELD_LOGICAL_HEIGHT, `bg_ground_${biome.key}`)
      .setOrigin(0, 0)
      .setDepth(6);
    this.fogLayer = this.add
      .tileSprite(0, 192, BATTLEFIELD_LOGICAL_WIDTH, 48, `bg_fog_${biome.key}`)
      .setOrigin(0, 0)
      .setDepth(18)
      .setAlpha(0.7);
  }

  private buildTorches(biome: BiomeDefinition): void {
    const torchPositions = [22, 128, 256, 382, 490];
    const haloColor = Phaser.Display.Color.HexStringToColor(biome.lanternGlow).color;

    for (const tx of torchPositions) {
      const halo = this.add
        .circle(tx, 204, 24, haloColor, 0.16)
        .setDepth(8)
        .setBlendMode(Phaser.BlendModes.ADD);
      const torch = this.add
        .sprite(tx, 232, 'sheet_prop_torch')
        .setOrigin(0.5, 1)
        .setScale(1.8)
        .setDepth(9);
      if (this.anims.exists('anim_torch_burn')) {
        torch.play('anim_torch_burn');
      }
      this.torchHalos.push(halo);
      this.torches.push(torch);
    }
  }

  private applyBiome(key: BiomeKey): void {
    const biome = this.controller.setBiome(key);
    this.skyImage.setTexture(`bg_sky_${biome.key}`);
    this.cloudsLayer.setTexture(`bg_clouds_${biome.key}`);
    this.farLayer.setTexture(`bg_far_${biome.key}`);
    this.midLayer.setTexture(`bg_mid_${biome.key}`);
    this.groundLayer.setTexture(`bg_ground_${biome.key}`);
    this.fogLayer.setTexture(`bg_fog_${biome.key}`);

    const haloColor = Phaser.Display.Color.HexStringToColor(biome.lanternGlow).color;
    for (const halo of this.torchHalos) {
      halo.setFillStyle(haloColor, 0.16);
    }
    this.rebuildAmbientMotes(biome);
    gameEventBus.emit('scene:ready', { biome: biome.key });
  }

  private buildHeroes(): void {
    STARTER_HERO_REGISTRY.slice(0, 5).forEach((heroDef, idx) => {
      const slot = COMBAT_CONSTANTS.heroSlotOffsets[idx];
      const texKey = getCharacterTextureKey(heroDef.id);
      const shadow = this.add
        .ellipse(slot.x, slot.y + 3, 28, 7, 0x05020a, 0.65)
        .setDepth(10 + idx * 0.1);

      const sprite = this.add
        .sprite(slot.x, slot.y, texKey)
        .setDepth(12 + (slot.y - 220) * 0.1);

      const animController = new HeroAnimationController(heroDef.id, sprite);
      animController.playIdle();

      this.heroes.push({
        id: heroDef.id,
        sprite,
        shadow,
        animController,
        homeX: slot.x,
        homeY: slot.y,
        attackStyle: heroDef.attackStyle,
        attackPower: heroDef.baseStats.attack,
        accentHex: Phaser.Display.Color.HexStringToColor(heroDef.accentHex).color,
        textHex: HERO_TEXT_HEX_BY_ID[heroDef.id] ?? '#fbcfe8',
        busy: false,
      });
    });
  }

  private buildAmbientMotes(biome: BiomeDefinition): void {
    const baseCount = this.reducedMotion
      ? 10
      : this.fxIntensity === 'low'
        ? 14
        : this.fxIntensity === 'high'
          ? 42
          : 26;

    for (let i = 0; i < baseCount; i++) {
      const colorHex = Phaser.Display.Color.HexStringToColor(
        biome.particleColors[i % biome.particleColors.length],
      ).color;
      const size = Math.random() > 0.65 ? 2 : 1;
      const rect = this.add
        .rectangle(
          Math.random() * BATTLEFIELD_LOGICAL_WIDTH,
          Math.random() * 230,
          size,
          size,
          colorHex,
          0.35 + Math.random() * 0.55,
        )
        .setDepth(19);
      this.ambientMotes.push({
        rect,
        speedX: -6 - Math.random() * 14,
        speedY: -4 - Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private rebuildAmbientMotes(biome: BiomeDefinition): void {
    for (const mote of this.ambientMotes) {
      mote.rect.destroy();
    }
    this.ambientMotes = [];
    this.buildAmbientMotes(biome);
  }

  private async hotSwapCharacter(characterId: string, customImageUrl?: string): Promise<void> {
    const cfg = customImageUrl
      ? characterAnimationRegistry.get(characterId)
      : (await characterAnimationRegistry.loadManifestFromDisk(characterId, true)) ??
        characterAnimationRegistry.get(characterId);
    if (!cfg) return;

    const src = customImageUrl ?? `${cfg.spriteSheet}?v=${Date.now()}`;
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = src;
    });
    if (!img) return;

    const texKey = characterAnimationRegistry.registerTextureInPhaser(this.textures, cfg, img, src);
    characterAnimationRegistry.registerAnimationsInPhaser(this.anims, this.textures, characterId, true);

    // Refresh any live actors matching this permanent ID
    for (const hero of this.heroes) {
      if (hero.id === characterId && hero.sprite.active) {
        hero.sprite.setTexture(texKey);
        hero.animController.applyConfigTransform();
        hero.animController.playIdle();
      }
    }
    for (const enemy of this.enemies) {
      if (enemy.characterId === characterId && enemy.sprite.active) {
        enemy.sprite.setTexture(texKey);
        enemy.animController.applyConfigTransform();
        enemy.animController.play('walk');
      }
    }
  }

  private clearEnemies(): void {
    for (const e of this.enemies) {
      e.sprite.destroy();
      e.shadow.destroy();
      e.hpBg.destroy();
      e.hpFill.destroy();
    }
    this.enemies = [];
    this.pendingSpawns = [];
  }

  private startWave(index: number): void {
    this.clearEnemies();
    this.waveIndex = index % WAVE_DEFINITIONS.length;
    const wave = WAVE_DEFINITIONS[this.waveIndex];
    this.defeatedInWave = 0;
    this.totalInWave = wave.spawns.length;
    this.waveTransition = false;
    this.waveDelayMs = 0;

    this.pendingSpawns = wave.spawns.map((entry) => ({
      entry,
      remainingMs: entry.spawnDelayMs,
    }));

    this.processPendingSpawns(0);
    this.emitHud();
  }

  private spawnWaveEntry(entry: WaveSpawnEntry): void {
    const startX = BATTLEFIELD_LOGICAL_WIDTH + 34;

    if (entry.kind === 'boss') {
      const boss = BOSS_REGISTRY[0];
      const texKey = getCharacterTextureKey(boss.id);
      const shadow = this.add.ellipse(startX, entry.slotY + 3, 54, 10, 0x05020a, 0.72).setDepth(11);
      const sprite = this.add.sprite(startX, entry.slotY, texKey).setFlipX(true).setDepth(15);
      const animController = new BossAnimationController(boss.id, sprite);
      animController.playMarch();

      const hpBg = this.add.rectangle(startX, entry.slotY - 78, 48, 5, 0x090612, 0.9).setDepth(21);
      const hpFill = this.add
        .rectangle(startX - 23, entry.slotY - 78, 46, 3, 0xe11d6b, 1)
        .setOrigin(0, 0.5)
        .setDepth(22);

      this.enemies.push({
        instanceId: this.enemyInstanceSeq++,
        characterId: boss.id,
        name: boss.name,
        isBoss: true,
        isRanged: false,
        sprite,
        shadow,
        animController,
        hpBg,
        hpFill,
        targetX: entry.slotOffsetX,
        baseY: entry.slotY,
        walkSpeed: boss.walkSpeed,
        attackPower: boss.attack,
        hoverAmplitude: 1,
        phase: Math.random() * Math.PI * 2,
        hp: boss.maxHp,
        maxHp: boss.maxHp,
        state: 'walking',
        attackTimer: 1600,
      });
      this.emitHud();
      return;
    }

    const mon = getMonsterById(entry.entityId);
    if (!mon) return;

    const texKey = getCharacterTextureKey(mon.id);
    const shadow = this.add.ellipse(startX, entry.slotY + 3, 28, 7, 0x05020a, 0.65).setDepth(10);
    const sprite = this.add
      .sprite(startX, entry.slotY, texKey)
      .setFlipX(true)
      .setDepth(12 + (entry.slotY - 220) * 0.1);
    const animController = new MonsterAnimationController(mon.id, sprite);
    animController.playMarch();

    const hpBarWidth = 28;
    const hpBg = this.add
      .rectangle(startX, entry.slotY - 46, hpBarWidth, 4, 0x090612, 0.85)
      .setDepth(21);
    const hpFill = this.add
      .rectangle(startX - (hpBarWidth - 2) / 2, entry.slotY - 46, hpBarWidth - 2, 2, 0xf472b6, 1)
      .setOrigin(0, 0.5)
      .setDepth(22);

    this.enemies.push({
      instanceId: this.enemyInstanceSeq++,
      characterId: mon.id,
      name: mon.name,
      isBoss: false,
      isRanged: Boolean(mon.isRanged),
      sprite,
      shadow,
      animController,
      hpBg,
      hpFill,
      targetX: entry.slotOffsetX,
      baseY: entry.slotY,
      walkSpeed: mon.walkSpeed,
      attackPower: mon.attack,
      hoverAmplitude: mon.hoverAmplitude,
      phase: Math.random() * Math.PI * 2,
      hp: mon.maxHp,
      maxHp: mon.maxHp,
      state: 'walking',
      attackTimer: 1400 + Math.random() * 800,
    });
  }

  private processPendingSpawns(scaledDeltaMs: number): void {
    const remaining: typeof this.pendingSpawns = [];
    for (const item of this.pendingSpawns) {
      item.remainingMs -= scaledDeltaMs;
      if (item.remainingMs <= 0) {
        this.spawnWaveEntry(item.entry);
      } else {
        remaining.push(item);
      }
    }
    this.pendingSpawns = remaining;
  }

  private emitHud(): void {
    const activeBoss = this.enemies.find((e) => e.isBoss && e.state !== 'dead');
    gameEventBus.emit('battle:hud', {
      stage: this.stageNumber,
      wave: this.waveIndex + 1,
      totalWaves: WAVE_DEFINITIONS.length,
      defeatedInWave: this.defeatedInWave,
      totalInWave: this.totalInWave,
      waveTransition: this.waveTransition,
      boss: activeBoss
        ? {
            name: activeBoss.name,
            hp: Math.max(0, Math.round(activeBoss.hp)),
            maxHp: activeBoss.maxHp,
          }
        : null,
    });
  }

  private bindEvents(): void {
    this.unsubscribers.push(
      gameEventBus.on('cmd:setBiome', (biomeKey) => this.applyBiome(biomeKey)),
      gameEventBus.on('cmd:setPaused', (paused) => {
        this.controller.setPaused(paused);
        const ts = paused ? 0 : this.controller.getSpeed();
        this.tweens.timeScale = ts;
        this.anims.globalTimeScale = ts;
      }),
      gameEventBus.on('cmd:setSpeed', (speed) => {
        this.controller.setSpeed(speed);
        if (!this.controller.isPaused()) {
          this.tweens.timeScale = speed;
          this.anims.globalTimeScale = speed;
        }
      }),
      gameEventBus.on('cmd:setFx', ({ intensity, reducedMotion }) => {
        this.fxIntensity = intensity;
        this.reducedMotion = reducedMotion;
        this.vfx.updateSettings({ intensity, reducedMotion });
        this.rebuildAmbientMotes(this.controller.getBiome());
      }),
      gameEventBus.on('cmd:nextWave', () => {
        const nextIdx = this.waveIndex + 1;
        if (nextIdx >= WAVE_DEFINITIONS.length) {
          this.stageNumber += 1;
          this.startWave(0);
        } else {
          this.startWave(nextIdx);
        }
      }),
      gameEventBus.on('cmd:resetScene', () => {
        this.stageNumber = 1;
        this.startWave(0);
      }),
      gameEventBus.on('cmd:reloadCharacter', ({ characterId, customImageUrl }) => {
        void this.hotSwapCharacter(characterId, customImageUrl);
      }),
    );
  }

  public update(_time: number, delta: number): void {
    if (this.controller.isPaused()) return;

    const speed = this.controller.getSpeed();
    const scaledMs = delta * speed;
    const dt = scaledMs / 1000;
    this.elapsedTime += dt;

    if (!this.reducedMotion) {
      this.cloudsLayer.tilePositionX += dt * 7;
      this.farLayer.tilePositionX += dt * 4;
      this.midLayer.tilePositionX += dt * 11;
      this.groundLayer.tilePositionX += dt * 16;
      this.fogLayer.tilePositionX += dt * 22;
    }

    this.torchHalos.forEach((halo, idx) => {
      const flicker = 0.13 + Math.sin(this.elapsedTime * 7 + idx * 1.7) * 0.04;
      halo.setAlpha(this.reducedMotion ? 0.14 : flicker);
    });

    for (const mote of this.ambientMotes) {
      if (!this.reducedMotion) {
        mote.rect.x += (mote.speedX + Math.sin(this.elapsedTime * 2 + mote.phase) * 5) * dt;
        mote.rect.y += mote.speedY * dt;
      }
      if (mote.rect.x < -4) mote.rect.x = BATTLEFIELD_LOGICAL_WIDTH + 4;
      if (mote.rect.y < -4) {
        mote.rect.y = 232;
        mote.rect.x = Math.random() * BATTLEFIELD_LOGICAL_WIDTH;
      }
    }

    this.processPendingSpawns(scaledMs);

    if (this.waveTransition) {
      this.waveDelayMs -= scaledMs;
      if (this.waveDelayMs <= 0) {
        const nextIdx = this.waveIndex + 1;
        if (nextIdx >= WAVE_DEFINITIONS.length) {
          this.stageNumber += 1;
          this.startWave(0);
        } else {
          this.startWave(nextIdx);
        }
      }
      return;
    }

    for (const enemy of this.enemies) {
      if (enemy.state === 'dead' || enemy.state === 'dying') continue;

      if (enemy.state === 'walking') {
        enemy.sprite.x -= enemy.walkSpeed * dt;
        if (enemy.sprite.x <= enemy.targetX) {
          enemy.sprite.x = enemy.targetX;
          enemy.state = 'fighting';
        }
      }

      if (enemy.hoverAmplitude > 0) {
        enemy.sprite.y = Math.round(
          enemy.baseY + Math.sin(this.elapsedTime * 3.4 + enemy.phase) * enemy.hoverAmplitude,
        );
      }

      const barYOffset = enemy.isBoss ? 84 : 48;
      enemy.shadow.x = enemy.sprite.x;
      enemy.hpBg.setPosition(enemy.sprite.x, enemy.sprite.y - barYOffset);
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      const innerW = enemy.isBoss ? 46 : 26;
      enemy.hpFill.setPosition(enemy.sprite.x - innerW / 2, enemy.sprite.y - barYOffset);
      enemy.hpFill.width = Math.max(0, innerW * ratio);

      if (enemy.state === 'fighting') {
        enemy.attackTimer -= scaledMs;
        if (enemy.attackTimer <= 0) {
          this.triggerEnemyAttack(enemy);
          enemy.attackTimer = COMBAT_CONSTANTS.enemyActionCooldownMs + Math.random() * 500;
        }
      }
    }

    this.heroActionTimerMs -= scaledMs;
    if (this.heroActionTimerMs <= 0) {
      const liveTarget = this.enemies.find(
        (e) => (e.state === 'walking' || e.state === 'fighting') && e.sprite.x < BATTLEFIELD_LOGICAL_WIDTH - 12,
      );
      if (liveTarget) {
        this.triggerHeroAttack(liveTarget);
        this.heroActionTimerMs = COMBAT_CONSTANTS.heroActionCooldownMs;
      } else {
        this.heroActionTimerMs = 240;
      }
    }
  }

  private triggerHeroAttack(target: EnemyActor): void {
    const hero = this.heroes[this.heroTurnIdx % this.heroes.length];
    this.heroTurnIdx += 1;
    if (!hero || hero.busy) return;

    hero.busy = true;
    const useSkill = Math.random() > 0.72;
    if (useSkill) {
      hero.animController.playSkill();
    } else {
      hero.animController.playAttack();
    }

    const power = useSkill ? Math.round(hero.attackPower * 1.45) : hero.attackPower;

    if (hero.attackStyle === 'ranged') {
      const orb = this.add.circle(hero.homeX + 16, hero.homeY - 26, useSkill ? 6 : 4, hero.accentHex, 1).setDepth(24);
      const core = this.add.circle(hero.homeX + 16, hero.homeY - 26, useSkill ? 3 : 2, 0xffffff, 1).setDepth(25);
      this.tweens.add({
        targets: [orb, core],
        x: target.sprite.x - 6,
        y: target.sprite.y - 20,
        duration: 280,
        ease: 'Quad.easeIn',
        onComplete: () => {
          orb.destroy();
          core.destroy();
          this.damageEnemy(target, power, hero.accentHex, hero.textHex, 'astral');
          hero.busy = false;
        },
      });
    } else {
      const lungeX = Math.max(hero.homeX + 26, Math.min(target.sprite.x - 30, 290));
      this.tweens.add({
        targets: [hero.sprite, hero.shadow],
        x: lungeX,
        duration: 145,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.vfx.spawnSlashArc(target.sprite.x - 6, target.sprite.y - 20, hero.accentHex);
          this.damageEnemy(target, power, hero.accentHex, hero.textHex, 'slash');
          this.tweens.add({
            targets: [hero.sprite, hero.shadow],
            x: hero.homeX,
            duration: 190,
            ease: 'Quad.easeInOut',
            onComplete: () => {
              hero.busy = false;
            },
          });
        },
      });
    }
  }

  private triggerEnemyAttack(enemy: EnemyActor): void {
    const frontline = this.heroes[Math.floor(Math.random() * 2)];
    if (!frontline || enemy.state !== 'fighting') return;

    enemy.animController.playAttack();

    if (enemy.isRanged) {
      const bolt = this.add.circle(enemy.sprite.x - 10, enemy.sprite.y - 20, 3, 0x38bdf8, 1).setDepth(24);
      this.tweens.add({
        targets: bolt,
        x: frontline.homeX + 6,
        y: frontline.homeY - 22,
        duration: 300,
        ease: 'Quad.easeIn',
        onComplete: () => {
          bolt.destroy();
          this.playHeroHitReaction(frontline, enemy.attackPower);
        },
      });
    } else {
      const originX = enemy.sprite.x;
      this.tweens.add({
        targets: [enemy.sprite, enemy.shadow],
        x: originX - 18,
        duration: 130,
        yoyo: true,
        ease: 'Quad.easeOut',
        onYoyo: () => {
          if (enemy.state === 'fighting') {
            this.playHeroHitReaction(frontline, enemy.attackPower);
          }
        },
      });
    }
  }

  private playHeroHitReaction(hero: HeroActor, power: number): void {
    if (!hero.sprite.active || hero.busy) return;
    hero.animController.playHurt();
    hero.sprite.setTint(0xf472b6).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(90, () => {
      if (hero.sprite.active) {
        hero.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });
    this.vfx.spawnImpactBurst({
      x: hero.homeX,
      y: hero.homeY - 18,
      colorHex: 0xe11d6b,
      count: 6,
      speed: 14,
    });
    this.vfx.spawnDamageNumber(hero.homeX, hero.homeY - 40, power, false, '#fda4af');
  }

  private damageEnemy(
    target: EnemyActor,
    basePower: number,
    burstHex: number,
    textHex: string,
    soundKind: 'slash' | 'astral',
  ): void {
    if (target.state === 'dead' || target.state === 'dying' || !target.sprite.active) return;

    const isCrit = Math.random() > 0.7;
    const damage = Math.round(basePower * (isCrit ? 1.85 : 0.95 + Math.random() * 0.25));
    target.hp -= damage;

    soundFX.playHit(soundKind);
    target.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(COMBAT_CONSTANTS.hitFlashDurationMs, () => {
      if (target.sprite.active && target.state !== 'dead') {
        target.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    if (target.hp > 0) {
      target.animController.playHurt();
      this.tweens.add({
        targets: target.sprite,
        x: target.sprite.x + (isCrit ? 6 : 3),
        duration: 60,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }

    if (!this.reducedMotion && isCrit) {
      this.cameras.main.shake(80, 0.004);
    }

    this.vfx.spawnImpactBurst({
      x: target.sprite.x,
      y: target.sprite.y - (target.isBoss ? 30 : 18),
      colorHex: burstHex,
      count: isCrit ? 14 : 8,
      speed: isCrit ? 26 : 18,
    });

    this.vfx.spawnDamageNumber(
      target.sprite.x + (Math.random() * 14 - 7),
      target.sprite.y - (target.isBoss ? 64 : 36),
      damage,
      isCrit,
      isCrit ? '#f5c451' : textHex,
    );

    if (target.hp <= 0) {
      this.killEnemy(target);
    } else if (target.isBoss) {
      this.emitHud();
    }
  }

  private killEnemy(target: EnemyActor): void {
    target.state = 'dying';
    target.hp = 0;
    target.hpBg.destroy();
    target.hpFill.destroy();

    target.animController.playDeath();
    this.vfx.spawnImpactBurst({
      x: target.sprite.x,
      y: target.sprite.y - (target.isBoss ? 28 : 16),
      colorHex: target.isBoss ? 0xe11d6b : 0xc084fc,
      count: target.isBoss ? 28 : 14,
      speed: target.isBoss ? 40 : 24,
    });

    this.tweens.add({
      targets: [target.sprite, target.shadow],
      alpha: 0,
      duration: 420,
      ease: 'Quad.easeOut',
      onComplete: () => {
        target.sprite.destroy();
        target.shadow.destroy();
        target.state = 'dead';
      },
    });

    this.defeatedInWave += 1;
    this.emitHud();

    if (this.defeatedInWave >= this.totalInWave) {
      this.waveTransition = true;
      for (const hero of this.heroes) {
        if (!hero.busy) hero.animController.playVictory();
      }
      const isFinalWave = this.waveIndex === WAVE_DEFINITIONS.length - 1;
      this.waveDelayMs = isFinalWave
        ? COMBAT_CONSTANTS.loopResetDelayMs
        : COMBAT_CONSTANTS.waveAdvanceDelayMs;
      this.emitHud();
    }
  }

  private cleanup(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
  }
}

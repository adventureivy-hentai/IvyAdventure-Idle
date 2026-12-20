import Phaser from 'phaser';
import { BATTLEFIELD_LOGICAL_HEIGHT, BATTLEFIELD_LOGICAL_WIDTH } from '../../shared/constants';
import { BattlefieldController } from '../battlefield/BattlefieldController';
import type { BiomeDefinition, BiomeKey } from '../battlefield/types';
import {
  CombatEngine,
  getElementColorHex,
  type CombatEvent,
  type CombatState,
  type CombatUnit,
  type StatusEffectType,
} from '../combat';
import {
  characterAnimationRegistry,
  getCharacterTextureKey,
  type AnimationStateKey,
} from '../registry';
import {
  BossAnimationController,
  CharacterAnimationController,
  HeroAnimationController,
  MonsterAnimationController,
  PetAnimationController,
} from '../controllers';
import { VfxManager } from '../vfx/VfxManager';
import { soundFX } from '../audio/SoundFX';
import { gameEventBus, type ActivePetPayload } from '../engine/GameEventBus';
import type { FxIntensity } from '../../shared/types';

interface UnitView {
  readonly unitId: string;
  readonly characterId: string;
  readonly isAlly: boolean;
  readonly isBoss: boolean;
  readonly isElite: boolean;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Ellipse;
  readonly hpBg: Phaser.GameObjects.Rectangle;
  readonly hpFill: Phaser.GameObjects.Rectangle;
  readonly shieldFill: Phaser.GameObjects.Rectangle;
  readonly eliteBadge?: Phaser.GameObjects.Rectangle;
  readonly statusDots: Phaser.GameObjects.Rectangle[];
  readonly animController: CharacterAnimationController;
  readonly barWidth: number;
  readonly barYOffset: number;
  readonly phase: number;
}

interface AmbientMote {
  readonly rect: Phaser.GameObjects.Rectangle;
  speedX: number;
  speedY: number;
  phase: number;
}

const STATE_TO_ANIM: Record<CombatState, AnimationStateKey> = {
  Idle: 'idle',
  Moving: 'walk',
  Attacking: 'attack',
  Casting: 'skill',
  TakingDamage: 'hurt',
  Dead: 'death',
  Victory: 'victory',
};

const STATUS_DOT_COLOR: Record<StatusEffectType, number> = {
  burn: 0xf97316,
  bleed: 0xe11d6b,
  chill: 0x38bdf8,
  curse: 0x9b5de5,
  atk_up: 0xf5c451,
  def_up: 0xa5f3fc,
};

/**
 * Pure Phaser renderer connected to the headless CombatEngine.
 * Zero combat math happens in this file — every animation, projectile,
 * damage number, heal, shield bar, and status indicator reacts to real CombatEvents.
 */
export class BattlefieldScene extends Phaser.Scene {
  private readonly controller = new BattlefieldController();
  private combatEngine!: CombatEngine;
  private vfx!: VfxManager;

  private skyImage!: Phaser.GameObjects.Image;
  private cloudsLayer!: Phaser.GameObjects.TileSprite;
  private farLayer!: Phaser.GameObjects.TileSprite;
  private midLayer!: Phaser.GameObjects.TileSprite;
  private groundLayer!: Phaser.GameObjects.TileSprite;
  private fogLayer!: Phaser.GameObjects.TileSprite;

  private torchHalos: Phaser.GameObjects.Arc[] = [];
  private ambientMotes: AmbientMote[] = [];
  private unitViews = new Map<string, UnitView>();
  private petView: {
    petId: string;
    baseX: number;
    baseY: number;
    sprite: Phaser.GameObjects.Sprite;
    shadow: Phaser.GameObjects.Ellipse;
    animController: PetAnimationController;
  } | null = null;
  private activePetPayload: ActivePetPayload | null = null;

  private elapsedTime = 0;
  private hudEmitTimerMs = 0;
  private fxIntensity: FxIntensity = 'normal';
  private reducedMotion = false;
  private unsubscribers: (() => void)[] = [];

  constructor() {
    super('BattlefieldScene');
  }

  public create(): void {
    this.vfx = new VfxManager(this);
    this.torchHalos = [];
    this.ambientMotes = [];
    this.unitViews.clear();

    const biome = this.controller.getBiome();
    this.buildEnvironment(biome);
    this.buildTorches(biome);
    this.buildAmbientMotes(biome);

    // Boot real headless CombatEngine and attach rendering listener
    this.combatEngine = new CombatEngine();
    this.unsubscribers.push(this.combatEngine.onEvent((ev) => this.handleCombatEvent(ev)));

    // Create sprites for all initial heroes and already-spawned enemies
    for (const unit of this.combatEngine.getAllUnits()) {
      this.createUnitView(unit);
    }

    this.bindEvents();
    this.emitHudSnapshot();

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

  private createUnitView(unit: CombatUnit): UnitView {
    const existing = this.unitViews.get(unit.id);
    if (existing) this.destroyUnitView(unit.id);

    const texKey = getCharacterTextureKey(unit.characterId);
    const isAlly = unit.team === 'ally';

    const shadowW = unit.isBoss ? 54 : unit.isElite ? 34 : 28;
    const shadow = this.add
      .ellipse(unit.positionX, unit.positionY + 3, shadowW, unit.isBoss ? 10 : 7, 0x05020a, 0.7)
      .setDepth(10 + (unit.positionY - 220) * 0.05);

    const sprite = this.add
      .sprite(unit.positionX, unit.positionY, texKey)
      .setFlipX(!isAlly)
      .setDepth(12 + (unit.positionY - 220) * 0.1);

    let animController: CharacterAnimationController;
    if (isAlly) {
      animController = new HeroAnimationController(unit.characterId, sprite);
    } else if (unit.isBoss) {
      animController = new BossAnimationController(unit.characterId, sprite);
    } else {
      animController = new MonsterAnimationController(unit.characterId, sprite);
    }

    if (unit.isElite) {
      sprite.setScale(sprite.scaleX * 1.14);
    }

    const barWidth = unit.isBoss ? 52 : unit.isElite ? 36 : 28;
    const barYOffset = unit.isBoss ? 86 : unit.isElite ? 60 : isAlly ? 56 : 48;

    const hpBg = this.add
      .rectangle(unit.positionX, unit.positionY - barYOffset, barWidth, 4, 0x090612, 0.9)
      .setDepth(21);
    const hpFill = this.add
      .rectangle(
        unit.positionX - (barWidth - 2) / 2,
        unit.positionY - barYOffset,
        barWidth - 2,
        2,
        isAlly ? 0x38bdf8 : unit.isBoss ? 0xe11d6b : unit.isElite ? 0xf5c451 : 0xf472b6,
        1,
      )
      .setOrigin(0, 0.5)
      .setDepth(22);

    const shieldFill = this.add
      .rectangle(
        unit.positionX - (barWidth - 2) / 2,
        unit.positionY - barYOffset - 2,
        0,
        2,
        0xa5f3fc,
        0.95,
      )
      .setOrigin(0, 0.5)
      .setDepth(23);

    const eliteBadge = unit.isElite
      ? this.add
          .rectangle(unit.positionX, unit.positionY - barYOffset - 6, 5, 5, 0xf5c451, 1)
          .setRotation(Math.PI / 4)
          .setDepth(23)
      : undefined;

    const view: UnitView = {
      unitId: unit.id,
      characterId: unit.characterId,
      isAlly,
      isBoss: unit.isBoss,
      isElite: unit.isElite,
      sprite,
      shadow,
      hpBg,
      hpFill,
      shieldFill,
      eliteBadge,
      statusDots: [],
      animController,
      barWidth,
      barYOffset,
      phase: Math.random() * Math.PI * 2,
    };

    this.unitViews.set(unit.id, view);
    animController.play(STATE_TO_ANIM[unit.state], { ignoreIfPlaying: true });
    return view;
  }

  private destroyUnitView(unitId: string): void {
    const view = this.unitViews.get(unitId);
    if (!view) return;
    view.sprite.destroy();
    view.shadow.destroy();
    view.hpBg.destroy();
    view.hpFill.destroy();
    view.shieldFill.destroy();
    view.eliteBadge?.destroy();
    view.statusDots.forEach((d) => d.destroy());
    this.unitViews.delete(unitId);
  }

  private clearEnemyViews(): void {
    for (const [id, view] of this.unitViews.entries()) {
      if (!view.isAlly) {
        this.destroyUnitView(id);
      }
    }
  }

  private handleCombatEvent(ev: CombatEvent): void {
    switch (ev.type) {
      case 'wave_started': {
        this.clearEnemyViews();
        this.emitHudSnapshot();
        break;
      }
      case 'unit_spawned': {
        this.createUnitView(ev.unit);
        this.emitHudSnapshot();
        break;
      }
      case 'state_changed': {
        const view = this.unitViews.get(ev.unitId);
        if (view && view.sprite.active) {
          view.animController.play(STATE_TO_ANIM[ev.next], {
            ignoreIfPlaying: ev.next === 'Idle' || ev.next === 'Moving' || ev.next === 'Victory',
          });
        }
        break;
      }
      case 'attack': {
        const attacker = this.unitViews.get(ev.attackerId);
        const target = this.unitViews.get(ev.targetId);
        if (!attacker || !target) break;
        const colorHex = Phaser.Display.Color.HexStringToColor(ev.accentHex).color;

        if (ev.style === 'ranged') {
          const sx = attacker.sprite.x + (attacker.isAlly ? 14 : -14);
          const sy = attacker.sprite.y - 24;
          const orb = this.add.circle(sx, sy, 4, colorHex, 1).setDepth(24);
          const core = this.add.circle(sx, sy, 2, 0xffffff, 1).setDepth(25);
          this.tweens.add({
            targets: [orb, core],
            x: target.sprite.x,
            y: target.sprite.y - 20,
            duration: 210,
            ease: 'Quad.easeIn',
            onComplete: () => {
              orb.destroy();
              core.destroy();
            },
          });
        } else {
          const dir = attacker.isAlly ? 1 : -1;
          this.tweens.add({
            targets: [attacker.sprite, attacker.shadow],
            x: attacker.sprite.x + dir * 24,
            duration: 110,
            yoyo: true,
            ease: 'Quad.easeOut',
          });
          this.vfx.spawnSlashArc(target.sprite.x - dir * 6, target.sprite.y - 20, colorHex);
        }
        break;
      }
      case 'skill_cast': {
        const caster = this.unitViews.get(ev.casterId);
        const colorHex = Phaser.Display.Color.HexStringToColor(ev.accentHex).color;
        if (caster) {
          this.vfx.spawnAuraRing(caster.sprite.x, caster.sprite.y - 18, colorHex, 18);
          this.vfx.spawnFloatingText(
            caster.sprite.x,
            caster.sprite.y - caster.barYOffset - 12,
            ev.skill.name,
            ev.accentHex,
          );
          if (caster.isAlly && this.petView && this.petView.sprite.active) {
            this.petView.animController.playAssist();
          }
        }
        for (const tid of ev.targetIds) {
          const tView = this.unitViews.get(tid);
          if (!tView) continue;
          this.vfx.spawnAuraRing(tView.sprite.x, tView.sprite.y - 18, colorHex, 16);
        }
        break;
      }
      case 'damage': {
        const target = this.unitViews.get(ev.targetId);
        if (!target || !target.sprite.active) break;

        const elemHexStr = getElementColorHex(ev.element);
        const elemHex = Phaser.Display.Color.HexStringToColor(elemHexStr).color;
        const { finalDamage, isCrit, shieldAbsorbed, hpLost, evaded } = ev.result;

        if (evaded) {
          this.vfx.spawnFloatingText(
            target.sprite.x + (Math.random() * 10 - 5),
            target.sprite.y - target.barYOffset - 4,
            'MISS',
            '#b9add0',
            false,
          );
          break;
        }

        if (!ev.isDoT) {
          soundFX.playHit(ev.element === 'astral' || ev.element === 'arcane' ? 'astral' : 'slash');
          target.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
          this.time.delayedCall(90, () => {
            if (target.sprite.active) {
              target.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
            }
          });
          if (!this.reducedMotion && isCrit) {
            this.cameras.main.shake(75, 0.004);
          }
        }

        this.vfx.spawnImpactBurst({
          x: target.sprite.x,
          y: target.sprite.y - (target.isBoss ? 28 : 18),
          colorHex: elemHex,
          count: ev.isDoT ? 4 : isCrit ? 14 : 7,
          speed: isCrit ? 24 : 16,
        });

        const textColor =
          hpLost === 0 && shieldAbsorbed > 0
            ? '#a5f3fc'
            : isCrit
              ? '#f5c451'
              : ev.isDoT
                ? '#fb923c'
                : elemHexStr;
        const label = isCrit ? `${finalDamage}!` : `${finalDamage}`;
        this.vfx.spawnFloatingText(
          target.sprite.x + (Math.random() * 14 - 7),
          target.sprite.y - target.barYOffset - 4,
          label,
          textColor,
          isCrit,
        );
        break;
      }
      case 'heal': {
        const target = this.unitViews.get(ev.targetId);
        if (!target || !target.sprite.active) break;
        this.vfx.spawnAuraRing(target.sprite.x, target.sprite.y - 16, 0x34d399, 14);
        this.vfx.spawnFloatingText(
          target.sprite.x,
          target.sprite.y - target.barYOffset - 10,
          `+${ev.amount}`,
          '#6ee7b7',
          ev.isCrit,
        );
        break;
      }
      case 'shield_applied': {
        const target = this.unitViews.get(ev.targetId);
        if (!target || !target.sprite.active) break;
        this.vfx.spawnAuraRing(target.sprite.x, target.sprite.y - 16, 0xa5f3fc, 15);
        this.vfx.spawnFloatingText(
          target.sprite.x,
          target.sprite.y - target.barYOffset - 10,
          `+${ev.amount} SHD`,
          '#a5f3fc',
        );
        break;
      }
      case 'unit_died': {
        const view = this.unitViews.get(ev.unitId);
        if (!view) break;
        view.hpBg.setVisible(false);
        view.hpFill.setVisible(false);
        view.shieldFill.setVisible(false);
        view.eliteBadge?.setVisible(false);
        view.statusDots.forEach((d) => d.setVisible(false));

        this.vfx.spawnImpactBurst({
          x: view.sprite.x,
          y: view.sprite.y - (view.isBoss ? 28 : 16),
          colorHex: view.isBoss ? 0xe11d6b : 0xc084fc,
          count: view.isBoss ? 28 : 14,
          speed: view.isBoss ? 38 : 22,
        });

        if (!view.isAlly) {
          const snap = this.combatEngine.getHudSnapshot();
          gameEventBus.emit('battle:reward', {
            kind: 'kill',
            stage: snap.stage,
            wave: snap.wave,
            isElite: view.isElite,
            isBoss: view.isBoss,
            enemyCharacterId: view.characterId,
          });
          this.tweens.add({
            targets: [view.sprite, view.shadow],
            alpha: 0,
            duration: 420,
            ease: 'Quad.easeOut',
            onComplete: () => this.destroyUnitView(ev.unitId),
          });
        }
        this.emitHudSnapshot();
        break;
      }
      case 'wave_cleared': {
        gameEventBus.emit('battle:reward', {
          kind: 'wave_clear',
          stage: ev.stage,
          wave: ev.wave,
        });
        this.emitHudSnapshot();
        break;
      }
      case 'stage_cleared': {
        gameEventBus.emit('battle:reward', {
          kind: 'stage_clear',
          stage: ev.stage,
          wave: 3,
        });
        this.emitHudSnapshot();
        break;
      }
      case 'defeat_reset': {
        this.emitHudSnapshot();
        break;
      }
      case 'encounter_completed': {
        gameEventBus.emit('battle:encounterResult', {
          victory: ev.victory,
          mode: ev.mode,
          regionId: ev.regionId,
          dungeonId: ev.dungeonId,
          difficulty: ev.difficulty,
          towerFloor: ev.towerFloor,
          stage: ev.stage,
          elapsedSec: ev.elapsedSec,
          bossId: ev.bossId,
          bossDefeated: ev.bossDefeated,
          stats: ev.stats,
        });
        this.emitHudSnapshot();
        break;
      }
    }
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

    for (const view of this.unitViews.values()) {
      if (view.characterId === characterId && view.sprite.active) {
        view.sprite.setTexture(texKey);
        view.animController.applyConfigTransform();
        if (view.isElite) view.sprite.setScale(view.sprite.scaleX * 1.14);
        const unit = this.combatEngine.getUnitById(view.unitId);
        if (unit) view.animController.play(STATE_TO_ANIM[unit.state]);
      }
    }

    if (this.petView && this.petView.petId === characterId && this.petView.sprite.active) {
      this.petView.sprite.setTexture(texKey);
      this.petView.animController.applyConfigTransform();
      this.petView.animController.playHover();
    }
  }

  private applyActivePet(payload: ActivePetPayload | null): void {
    this.activePetPayload = payload;
    if (this.petView) {
      this.petView.sprite.destroy();
      this.petView.shadow.destroy();
      this.petView = null;
    }
    if (!payload || !payload.hasBattlefieldSprite) return;

    const texKey = getCharacterTextureKey(payload.petId);
    if (!this.textures.exists(texKey)) return;

    const baseX = 52;
    const baseY = 198;
    const shadow = this.add.ellipse(baseX, baseY + 3, 20, 5, 0x05020a, 0.65).setDepth(10);
    const sprite = this.add.sprite(baseX, baseY, texKey).setDepth(11.5);
    const animController = new PetAnimationController(payload.petId, sprite);
    animController.playHover();

    this.petView = {
      petId: payload.petId,
      baseX,
      baseY,
      sprite,
      shadow,
      animController,
    };
  }

  private syncUnitViews(dt: number): void {
    for (const unit of this.combatEngine.getAllUnits()) {
      const view = this.unitViews.get(unit.id);
      if (!view || !view.sprite.active || unit.state === 'Dead') continue;

      // Sync world position driven by CombatEngine
      if (!view.isAlly) {
        view.sprite.x = unit.positionX;
        view.shadow.x = unit.positionX;
      }
      const hoverY =
        unit.hoverAmplitude > 0
          ? Math.sin(this.elapsedTime * 3.4 + view.phase) * unit.hoverAmplitude
          : 0;
      view.sprite.y = Math.round(unit.positionY + hoverY);

      // Sync HP + Shield bars
      const innerW = view.barWidth - 2;
      const barY = view.sprite.y - view.barYOffset;
      view.hpBg.setPosition(view.sprite.x, barY);
      view.hpFill.setPosition(view.sprite.x - innerW / 2, barY);
      view.hpFill.width = Math.max(0, innerW * (unit.hp / unit.maxHp));

      const shieldRatio = Math.min(1, unit.shield / unit.maxHp);
      view.shieldFill.setPosition(view.sprite.x - innerW / 2, barY - 3);
      view.shieldFill.width = unit.shield > 0 ? Math.max(2, innerW * shieldRatio) : 0;

      if (view.eliteBadge) {
        view.eliteBadge.setPosition(view.sprite.x, barY - 8);
      }

      // Sync crisp status effect dots above HP bar
      view.statusDots.forEach((d) => d.destroy());
      view.statusDots.length = 0;
      const shown = unit.statuses.slice(0, 4);
      const startX = view.sprite.x - ((shown.length - 1) * 5) / 2;
      shown.forEach((st, idx) => {
        const dot = this.add
          .rectangle(startX + idx * 5, barY - 7, 3, 3, STATUS_DOT_COLOR[st.type], 1)
          .setDepth(24);
        view.statusDots.push(dot);
      });

      // Avoid unused warning on dt
      void dt;
    }
  }

  private emitHudSnapshot(): void {
    gameEventBus.emit('battle:hud', this.combatEngine.getHudSnapshot());
  }

  private bindEvents(): void {
    this.unsubscribers.push(
      gameEventBus.on('cmd:setBiome', (biomeKey) => this.applyBiome(biomeKey)),
      gameEventBus.on('cmd:launchEncounter', (config) => {
        if (config?.biomeKey) {
          this.applyBiome(config.biomeKey as BiomeKey);
        }
        for (const id of Array.from(this.unitViews.keys())) {
          this.destroyUnitView(id);
        }
        this.controller.setPaused(false);
        this.combatEngine.setPaused(false);
        this.combatEngine.configureEncounter(config);
        this.emitHudSnapshot();
      }),
      gameEventBus.on('cmd:setPaused', (paused) => {
        this.controller.setPaused(paused);
        this.combatEngine.setPaused(paused);
        const ts = paused ? 0 : this.controller.getSpeed();
        this.tweens.timeScale = ts;
        this.anims.globalTimeScale = ts;
      }),
      gameEventBus.on('cmd:setSpeed', (speed) => {
        this.controller.setSpeed(speed);
        this.combatEngine.setSpeed(speed);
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
        this.combatEngine.advanceWave();
        this.emitHudSnapshot();
      }),
      gameEventBus.on('cmd:resetScene', () => {
        for (const id of Array.from(this.unitViews.keys())) {
          this.destroyUnitView(id);
        }
        this.combatEngine.restartStage();
        this.emitHudSnapshot();
      }),
      gameEventBus.on('cmd:reloadCharacter', ({ characterId, customImageUrl }) => {
        void this.hotSwapCharacter(characterId, customImageUrl);
      }),
      gameEventBus.on('cmd:applyEquipmentBonuses', (bonuses) => {
        this.combatEngine.applyHeroEquipmentBonuses(bonuses);
        this.emitHudSnapshot();
      }),
      gameEventBus.on('cmd:setActivePet', (payload) => {
        this.applyActivePet(payload);
      }),
    );

    if (this.activePetPayload) {
      this.applyActivePet(this.activePetPayload);
    }
  }

  public update(_time: number, delta: number): void {
    if (this.controller.isPaused()) return;

    const clampedDelta = Math.min(delta, 80);
    const dt = (clampedDelta * this.controller.getSpeed()) / 1000;
    this.elapsedTime += dt;

    // Parallax scrolling
    if (!this.reducedMotion) {
      this.cloudsLayer.tilePositionX += dt * 7;
      this.farLayer.tilePositionX += dt * 4;
      this.midLayer.tilePositionX += dt * 11;
      this.groundLayer.tilePositionX += dt * 16;
      this.fogLayer.tilePositionX += dt * 22;
    }

    // Flickering torches & ambient motes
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

    // Tick pure combat engine simulation
    this.combatEngine.tick(clampedDelta);

    // Sync rendered sprites, bars, shields, and status dots
    this.syncUnitViews(dt);

    // Gentle hover motion for active companion pet sprite
    if (this.petView && this.petView.sprite.active) {
      const hoverOffset = this.reducedMotion ? 0 : Math.sin(this.elapsedTime * 3.1) * 4;
      this.petView.sprite.y = Math.round(this.petView.baseY + hoverOffset);
    }

    // Push live combat HUD snapshot smoothly (~5Hz)
    this.hudEmitTimerMs += clampedDelta;
    if (this.hudEmitTimerMs >= 200) {
      this.hudEmitTimerMs = 0;
      this.emitHudSnapshot();
    }
  }

  private cleanup(): void {
    if (this.petView) {
      this.petView.sprite.destroy();
      this.petView.shadow.destroy();
      this.petView = null;
    }
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
  }
}

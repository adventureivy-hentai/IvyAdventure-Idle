import Phaser from 'phaser';
import type { VfxBurstOptions, VfxSettingsSnapshot } from './types';

export class VfxManager {
  private readonly scene: Phaser.Scene;
  private settings: VfxSettingsSnapshot = {
    intensity: 'normal',
    reducedMotion: false,
  };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public updateSettings(next: VfxSettingsSnapshot): void {
    this.settings = next;
  }

  public spawnImpactBurst(options: VfxBurstOptions): void {
    const multiplier = this.settings.reducedMotion
      ? 0.35
      : this.settings.intensity === 'low'
        ? 0.5
        : this.settings.intensity === 'high'
          ? 1.5
          : 1;

    const total = Math.max(2, Math.round(options.count * multiplier));

    for (let i = 0; i < total; i++) {
      const angle = (Math.PI * 2 * i) / total + Math.random() * 0.45;
      const dist = options.speed * (0.45 + Math.random() * 0.85);
      const size = Math.random() > 0.4 ? 2 : 3;
      const pixel = this.scene.add
        .rectangle(options.x, options.y, size, size, options.colorHex, 1)
        .setDepth(24);

      this.scene.tweens.add({
        targets: pixel,
        x: Math.round(options.x + Math.cos(angle) * dist),
        y: Math.round(options.y + Math.sin(angle) * dist - 4),
        alpha: 0,
        duration: 280 + Math.random() * 160,
        ease: 'Quad.easeOut',
        onComplete: () => pixel.destroy(),
      });
    }
  }

  public spawnSlashArc(x: number, y: number, colorHex: number): void {
    const slash = this.scene.add.graphics().setDepth(23);
    slash.lineStyle(3, colorHex, 0.95);
    slash.beginPath();
    slash.arc(x - 6, y, 18, -Math.PI * 0.42, Math.PI * 0.42, false);
    slash.strokePath();

    slash.lineStyle(1, 0xffffff, 0.9);
    slash.beginPath();
    slash.arc(x - 4, y, 17, -Math.PI * 0.35, Math.PI * 0.32, false);
    slash.strokePath();

    this.scene.tweens.add({
      targets: slash,
      alpha: 0,
      x: 6,
      duration: 220,
      ease: 'Cubic.easeOut',
      onComplete: () => slash.destroy(),
    });
  }

  public spawnAuraRing(x: number, y: number, colorHex: number, radius = 22): void {
    const ring = this.scene.add.circle(x, y, radius * 0.5, colorHex, 0).setDepth(22);
    ring.setStrokeStyle(2, colorHex, 0.9);
    this.scene.tweens.add({
      targets: ring,
      scaleX: 2.1,
      scaleY: 1.5,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  public spawnFloatingText(
    x: number,
    y: number,
    label: string,
    color: string,
    large = false,
  ): void {
    const text = this.scene.add
      .text(Math.round(x), Math.round(y), label, {
        fontFamily: 'Silkscreen, monospace',
        fontSize: large ? '11px' : '9px',
        color,
        stroke: '#090612',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.scene.tweens.add({
      targets: text,
      y: Math.round(y - (large ? 26 : 19)),
      alpha: 0,
      duration: large ? 780 : 620,
      ease: 'Cubic.easeOut',
      onComplete: () => text.destroy(),
    });
  }

  public spawnDamageNumber(x: number, y: number, value: number, isCrit: boolean, color: string): void {
    this.spawnFloatingText(x, y, isCrit ? `${value}!` : `${value}`, color, isCrit);
  }
}

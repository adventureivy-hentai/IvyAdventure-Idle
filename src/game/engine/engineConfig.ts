import Phaser from 'phaser';
import { BATTLEFIELD_LOGICAL_HEIGHT, BATTLEFIELD_LOGICAL_WIDTH } from '../../shared/constants';
import { BootScene } from '../scenes/BootScene';
import { BattlefieldScene } from '../scenes/BattlefieldScene';

export function createPhaserConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: BATTLEFIELD_LOGICAL_WIDTH,
    height: BATTLEFIELD_LOGICAL_HEIGHT,
    backgroundColor: '#090612',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: BATTLEFIELD_LOGICAL_WIDTH,
      height: BATTLEFIELD_LOGICAL_HEIGHT,
    },
    scene: [BootScene, BattlefieldScene],
  };
}

import type { VfxId } from '../../shared/ids';
import type { FxIntensity } from '../../shared/types';

export interface VfxBurstOptions {
  readonly id?: VfxId;
  readonly x: number;
  readonly y: number;
  readonly colorHex: number;
  readonly count: number;
  readonly speed: number;
}

export interface VfxSettingsSnapshot {
  readonly intensity: FxIntensity;
  readonly reducedMotion: boolean;
}

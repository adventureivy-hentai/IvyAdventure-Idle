import type { GameSettings } from './types';

export const GAME_TITLE = 'IVYADVENTURE';
export const GAME_SUBTITLE = 'DARK IDLE LEGENDS';
export const STAGE_ID = 'stage-02';
export const SETTINGS_STORAGE_KEY = 'ivyadventure_dil_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  locale: 'en',
  audioEnabled: false,
  scanlinesEnabled: true,
  reducedMotion: false,
  fxIntensity: 'normal',
  battleSpeed: 1,
};

/** Logical internal pixel-art resolution scaled crisply with nearest-neighbor. */
export const BATTLEFIELD_LOGICAL_WIDTH = 512;
export const BATTLEFIELD_LOGICAL_HEIGHT = 288;

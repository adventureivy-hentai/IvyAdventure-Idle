import { GOTHIC_PALETTE } from '../characters/characterPalette';
import { SPRITE_DEFINITIONS, type PixelSpriteDefinition } from './spriteDefinitions';

export function renderSpriteFrameToCanvas(
  definition: PixelSpriteDefinition,
  frameIndex: number,
  pixelScale = 1,
): HTMLCanvasElement {
  const frame = definition.frames[frameIndex] ?? definition.frames[0];
  const canvas = document.createElement('canvas');
  canvas.width = definition.width * pixelScale;
  canvas.height = definition.height * pixelScale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < frame.length; y++) {
    const row = frame[y];
    for (let x = 0; x < row.length; x++) {
      const symbol = row[x];
      const color = GOTHIC_PALETTE[symbol];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * pixelScale, y * pixelScale, pixelScale, pixelScale);
    }
  }
  return canvas;
}

/**
 * Packs all frames of a definition horizontally into a single atlas spritesheet canvas.
 */
export function buildSpriteSheetCanvas(definition: PixelSpriteDefinition): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = definition.width * definition.frames.length;
  canvas.height = definition.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  definition.frames.forEach((frame, frameIndex) => {
    const offsetX = frameIndex * definition.width;
    for (let y = 0; y < frame.length; y++) {
      const row = frame[y];
      for (let x = 0; x < row.length; x++) {
        const symbol = row[x];
        const color = GOTHIC_PALETTE[symbol];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(offsetX + x, y, 1, 1);
      }
    }
  });

  return canvas;
}

/**
 * Registers every packed horizontal spritesheet in Phaser so real multi-frame
 * animations (idle, walk, attack, hit, death) drive every sprite.
 */
export function registerAllPixelSprites(textures: Phaser.Textures.TextureManager): void {
  for (const def of SPRITE_DEFINITIONS) {
    if (textures.exists(def.key)) continue;
    const sheetCanvas = buildSpriteSheetCanvas(def);
    textures.addSpriteSheet(def.key, sheetCanvas as unknown as HTMLImageElement, {
      frameWidth: def.width,
      frameHeight: def.height,
    });
  }
}

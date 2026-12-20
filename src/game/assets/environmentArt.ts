import type { BiomeDefinition } from '../battlefield/types';
import { BATTLEFIELD_LOGICAL_HEIGHT, BATTLEFIELD_LOGICAL_WIDTH } from '../../shared/constants';

function createLayerCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawSkyAndMoon(biome: BiomeDefinition): HTMLCanvasElement {
  const w = BATTLEFIELD_LOGICAL_WIDTH;
  const h = BATTLEFIELD_LOGICAL_HEIGHT;
  const [canvas, ctx] = createLayerCanvas(w, h);

  // Dithered twilight/dusk gradient sky
  const bands = 16;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const y0 = Math.floor((h * i) / bands);
    const bh = Math.ceil(h / bands) + 1;
    ctx.fillStyle = t < 0.4 ? biome.skyTop : t < 0.72 ? biome.skyMid : biome.skyHorizon;
    ctx.fillRect(0, y0, w, bh);
  }

  // Checker dither seams for authentic pixel-art sky transition
  const ditherBand = (y: number, color: string) => {
    ctx.fillStyle = color;
    for (let x = 0; x < w; x += 4) {
      ctx.fillRect(x, y, 2, 1);
      ctx.fillRect(x + 2, y + 2, 2, 1);
      ctx.fillRect(x, y + 4, 2, 1);
    }
  };
  ditherBand(Math.floor(h * 0.37), biome.skyMid);
  ditherBand(Math.floor(h * 0.68), biome.skyHorizon);

  // Twinkling pixel stars
  const rand = seededRand(biome.key.length * 9173 + 99);
  for (let i = 0; i < 74; i++) {
    const sx = Math.floor(rand() * w);
    const sy = Math.floor(rand() * (h * 0.54));
    ctx.fillStyle = rand() > 0.72 ? '#ffffff' : '#9c8ac2';
    ctx.fillRect(sx, sy, 1, 1);
    if (rand() > 0.92) {
      ctx.fillStyle = biome.accentRune;
      ctx.fillRect(sx + 1, sy, 1, 1);
      ctx.fillRect(sx - 1, sy, 1, 1);
      ctx.fillRect(sx, sy + 1, 1, 1);
      ctx.fillRect(sx, sy - 1, 1, 1);
    }
  }

  // Eclipse Moon
  const mx = 264;
  const my = 78;
  const drawDisc = (cx: number, cy: number, r: number, color: string, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    for (let dy = -r; dy <= r; dy++) {
      const span = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(cx - span, cy + dy, span * 2, 1);
    }
    ctx.restore();
  };

  drawDisc(mx, my, 52, biome.moonHalo, 0.14);
  drawDisc(mx, my, 40, biome.moonHalo, 0.24);
  drawDisc(mx, my, 31, biome.moonCore, 0.95);
  drawDisc(mx + 8, my - 4, 24, biome.skyTop, 0.9);
  drawDisc(mx + 8, my - 4, 24, biome.moonHalo, 0.14);

  return canvas;
}

function drawCloudsLayer(biome: BiomeDefinition): HTMLCanvasElement {
  const w = BATTLEFIELD_LOGICAL_WIDTH;
  const h = BATTLEFIELD_LOGICAL_HEIGHT;
  const [canvas, ctx] = createLayerCanvas(w, h);

  const puffs = [
    { x: 34, y: 46, rw: 58, rh: 12 },
    { x: 162, y: 66, rw: 76, rh: 14 },
    { x: 312, y: 42, rw: 64, rh: 11 },
    { x: 432, y: 74, rw: 62, rh: 13 },
    { x: 96, y: 108, rw: 54, rh: 9 },
    { x: 372, y: 106, rw: 72, rh: 10 },
  ];

  for (const puff of puffs) {
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = biome.cloudColor;
    ctx.fillRect(puff.x, puff.y, puff.rw, puff.rh);
    ctx.fillRect(puff.x + 10, puff.y - 5, puff.rw - 20, 5);
    ctx.fillRect(puff.x + 20, puff.y - 8, puff.rw - 42, 4);
    ctx.fillStyle = biome.cloudHighlight;
    ctx.fillRect(puff.x + 12, puff.y - 5, puff.rw - 24, 2);
    ctx.restore();
  }

  return canvas;
}

function drawFarTowersLayer(biome: BiomeDefinition): HTMLCanvasElement {
  const w = BATTLEFIELD_LOGICAL_WIDTH;
  const h = BATTLEFIELD_LOGICAL_HEIGHT;
  const [canvas, ctx] = createLayerCanvas(w, h);

  // Rolling ridge horizon
  ctx.fillStyle = biome.farSilhouette;
  for (let x = 0; x < w; x++) {
    const ridge = Math.sin(x * 0.019) * 16 + Math.cos(x * 0.055) * 9 + Math.sin(x * 0.14) * 3;
    const topY = Math.floor(172 + ridge);
    ctx.fillRect(x, topY, 1, h - topY);
  }

  // Dark distant gothic towers & spires
  const towers = [44, 118, 212, 310, 398, 468];
  towers.forEach((tx, idx) => {
    const tw = idx % 2 === 0 ? 24 : 18;
    const th = idx === 2 || idx === 3 ? 116 : idx === 0 ? 96 : 84;
    const topY = 232 - th;
    ctx.fillStyle = biome.farSilhouette;
    ctx.fillRect(tx - tw / 2, topY + 26, tw, th);
    // Pointed gothic roof
    for (let r = 0; r < 26; r++) {
      const span = Math.max(1, Math.floor((r / 26) * (tw * 0.65)));
      ctx.fillRect(tx - span, topY + r, span * 2, 1);
    }
    ctx.fillRect(tx, topY - 12, 1, 12);
    // Cross finial on main spire
    if (idx === 2) {
      ctx.fillRect(tx - 3, topY - 9, 7, 1);
    }
    // Faint glowing tower lancet windows
    ctx.fillStyle = idx % 2 === 0 ? biome.windowGlow : biome.windowAltGlow;
    ctx.fillRect(tx - 3, topY + 42, 2, 6);
    ctx.fillRect(tx + 2, topY + 42, 2, 6);
    ctx.fillRect(tx - 1, topY + 58, 2, 8);
  });

  return canvas;
}

function drawMidVillageLayer(biome: BiomeDefinition): HTMLCanvasElement {
  const w = BATTLEFIELD_LOGICAL_WIDTH;
  const h = BATTLEFIELD_LOGICAL_HEIGHT;
  const [canvas, ctx] = createLayerCanvas(w, h);

  const groundY = 232;

  // Low stone wall & wrought-iron cemetery railing across back edge
  ctx.fillStyle = biome.midSilhouette;
  ctx.fillRect(0, groundY - 22, w, 22);
  for (let x = 0; x < w; x += 6) {
    ctx.fillRect(x, groundY - 30, 1, 8);
  }
  ctx.fillRect(0, groundY - 28, w, 1);

  // Ancient ruined gothic cottages, crooked gables & archway ruins
  const buildings = [
    { x: 10, bw: 58, bh: 66, ruinedRight: true, glow: biome.windowGlow },
    { x: 86, bw: 44, bh: 88, ruinedRight: false, glow: biome.windowAltGlow },
    { x: 158, bw: 68, bh: 54, ruinedRight: true, glow: biome.windowGlow },
    { x: 256, bw: 52, bh: 92, ruinedRight: false, glow: biome.windowAltGlow },
    { x: 332, bw: 64, bh: 62, ruinedRight: true, glow: biome.windowGlow },
    { x: 422, bw: 70, bh: 74, ruinedRight: false, glow: biome.windowAltGlow },
  ];

  for (const b of buildings) {
    const topY = groundY - b.bh;
    // Stone masonry body
    ctx.fillStyle = biome.buildingColor;
    ctx.fillRect(b.x, topY, b.bw, b.bh);

    // Subtle stone corner highlights
    ctx.fillStyle = biome.midSilhouette;
    for (let sy = topY + 6; sy < groundY; sy += 10) {
      ctx.fillRect(b.x + 2, sy, 6, 3);
      ctx.fillRect(b.x + b.bw - 10, sy + 4, 7, 3);
    }

    // Steep gothic slate roof (broken edge if ruined)
    ctx.fillStyle = biome.roofColor;
    for (let r = 0; r < 24; r++) {
      const overhang = 5;
      const span = Math.max(2, Math.floor((r / 24) * (b.bw / 2 + overhang)));
      const rx = Math.floor(b.x + b.bw / 2 - span);
      const rw = b.ruinedRight && r < 10 ? Math.max(2, span) : span * 2;
      ctx.fillRect(rx, topY - 24 + r, rw, 1);
    }

    // Broken brick notch on ruined buildings
    if (b.ruinedRight) {
      ctx.clearRect(b.x + b.bw - 12, topY, 12, 10);
      ctx.clearRect(b.x + b.bw - 7, topY + 10, 7, 7);
    }

    // Glowing gothic windows
    ctx.fillStyle = '#090612';
    const winXs = b.bw > 56 ? [b.x + 12, b.x + b.bw - 22] : [b.x + Math.floor(b.bw / 2) - 5];
    for (const wx of winXs) {
      ctx.fillRect(wx - 1, topY + 16, 12, 18);
      ctx.fillStyle = b.glow;
      ctx.fillRect(wx + 1, topY + 18, 8, 14);
      // Mullion cross
      ctx.fillStyle = '#090612';
      ctx.fillRect(wx + 4, topY + 18, 2, 14);
      ctx.fillRect(wx + 1, topY + 24, 8, 2);
      // Warm bright core dot
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(wx + 2, topY + 20, 2, 3);
      ctx.fillStyle = '#090612';
    }

    // Magical climbing vines & glowing blossoms
    ctx.fillStyle = biome.floraColor;
    for (let v = 0; v < 26; v += 3) {
      const vx = b.x + 4 + Math.floor(Math.sin(v * 0.5) * 3);
      const vy = groundY - v - 2;
      ctx.fillRect(vx, vy, 3, 4);
      if (v % 9 === 0) {
        ctx.fillStyle = biome.floraGlow;
        ctx.fillRect(vx + 1, vy + 1, 2, 2);
        ctx.fillStyle = biome.floraColor;
      }
    }
  }

  // Magical gnarled shrubbery & glowing mushrooms along village road edge
  const bushes = [24, 144, 238, 318, 408, 496];
  for (const bx of bushes) {
    ctx.fillStyle = biome.floraColor;
    ctx.fillRect(bx - 10, groundY - 9, 20, 9);
    ctx.fillRect(bx - 6, groundY - 13, 12, 5);
    ctx.fillStyle = biome.floraGlow;
    ctx.fillRect(bx - 5, groundY - 10, 2, 2);
    ctx.fillRect(bx + 3, groundY - 7, 2, 2);
    ctx.fillStyle = biome.accentRune;
    ctx.fillRect(bx, groundY - 12, 2, 2);
  }

  return canvas;
}

function drawGroundLayer(biome: BiomeDefinition): HTMLCanvasElement {
  const w = BATTLEFIELD_LOGICAL_WIDTH;
  const h = BATTLEFIELD_LOGICAL_HEIGHT;
  const [canvas, ctx] = createLayerCanvas(w, h);

  const topY = 232;
  ctx.fillStyle = biome.bridgeBrick;
  ctx.fillRect(0, topY, w, h - topY);

  // Cobblestone road deck
  ctx.fillStyle = biome.bridgeTop;
  ctx.fillRect(0, topY, w, 12);

  // Rim highlight
  ctx.fillStyle = biome.bridgeEdge;
  ctx.fillRect(0, topY, w, 2);

  // Cobblestone mortar lines
  ctx.fillStyle = '#090612';
  for (let x = 0; x < w; x += 24) {
    ctx.fillRect(x, topY, 2, 12);
    ctx.fillRect(x + 12, topY + 12, 2, 14);
    ctx.fillRect(x, topY + 26, 2, 16);
  }
  for (let y = topY + 12; y < h; y += 14) {
    ctx.fillRect(0, y, w, 2);
  }

  // Mossy/magical rune cracks along stone platform
  for (let x = 28; x < w; x += 84) {
    ctx.fillStyle = biome.floraGlow;
    ctx.fillRect(x, topY + 1, 6, 1);
    ctx.fillStyle = biome.accentRune;
    ctx.fillRect(x + 18, topY + 16, 8, 2);
    ctx.fillRect(x + 21, topY + 14, 2, 6);
  }

  return canvas;
}

function drawFogLayer(biome: BiomeDefinition): HTMLCanvasElement {
  const w = BATTLEFIELD_LOGICAL_WIDTH;
  const h = 48;
  const [canvas, ctx] = createLayerCanvas(w, h);

  ctx.fillStyle = biome.fogColor;
  const patches = [
    { x: 10, y: 20, rw: 120, rh: 18 },
    { x: 165, y: 14, rw: 140, rh: 20 },
    { x: 340, y: 22, rw: 132, rh: 16 },
  ];
  for (const p of patches) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillRect(p.x, p.y, p.rw, p.rh);
    ctx.globalAlpha = 0.14;
    ctx.fillRect(p.x + 16, p.y - 6, p.rw - 32, 6);
    ctx.restore();
  }

  return canvas;
}

export function registerBiomeTextures(
  textures: Phaser.Textures.TextureManager,
  biome: BiomeDefinition,
): void {
  const layers: readonly [string, () => HTMLCanvasElement][] = [
    [`bg_sky_${biome.key}`, () => drawSkyAndMoon(biome)],
    [`bg_clouds_${biome.key}`, () => drawCloudsLayer(biome)],
    [`bg_far_${biome.key}`, () => drawFarTowersLayer(biome)],
    [`bg_mid_${biome.key}`, () => drawMidVillageLayer(biome)],
    [`bg_ground_${biome.key}`, () => drawGroundLayer(biome)],
    [`bg_fog_${biome.key}`, () => drawFogLayer(biome)],
  ];

  for (const [key, factory] of layers) {
    if (!textures.exists(key)) {
      textures.addCanvas(key, factory());
    }
  }
}

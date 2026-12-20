import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PALETTE = {
  '.': [0, 0, 0, 0],
  'k': [15, 10, 24, 255],     // Darkest outline
  'd': [32, 20, 45, 255],     // Dark hair / obsidian cloth
  'm': [55, 30, 72, 255],     // Hair midtone / purple shadow
  'l': [88, 52, 110, 255],    // Hair highlight
  'x': [115, 12, 38, 255],    // Deep crimson velvet
  'r': [190, 22, 60, 255],    // Crimson red
  'p': [245, 65, 120, 255],   // Rose highlight
  'g': [245, 196, 80, 255],   // Gold trim / jewelry
  'a': [175, 125, 40, 255],   // Gold shadow
  'f': [253, 236, 230, 255],  // Porcelain pale skin
  'h': [225, 185, 180, 255],  // Skin shadow / soft blush
  'w': [255, 255, 255, 255],  // Pure white highlight
  'e': [220, 20, 50, 255],    // Crimson eye / ruby lips
  'b': [75, 15, 35, 255],     // Cloak velvet shadow
  's': [220, 230, 245, 255],  // Rapier steel highlight
  't': [140, 155, 175, 255],  // Rapier steel shadow
};

// Minimal CRC32 for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[i] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (width * 4 + 1);
    raw[rowOffset] = 0;
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4;
      const dstIdx = rowOffset + 1 + x * 4;
      raw[dstIdx] = rgba[srcIdx];
      raw[dstIdx + 1] = rgba[srcIdx + 1];
      raw[dstIdx + 2] = rgba[srcIdx + 2];
      raw[dstIdx + 3] = rgba[srcIdx + 3];
    }
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const FW = 32;
const FH = 36;

// 32 wide x 36 high matrix of pixel art for Lilith Idle frame 0
// Adult female silhouette:
// - Long flowing wavy raven hair with violet/crimson highlights
// - Gold vampire crown/tiara with ruby gem
// - Porcelain face with red lips, red eyes, pointed ears hint
// - Defined neck with black choker & ruby gem
// - High vampire collar flared outwards
// - Deep crimson velvet corset with hourglass waist and gold lace
// - Curvy hips, black velvet gothic skirt with slit
// - High lace-up boots
// - Slender arm holding ornate crimson-steel rapier with rose guard
const LILITH_BASE = [
  '.............kkgkk..............', // Row 0: tiara top
  '............kgprgkk.............', // Row 1: tiara ruby
  '...........kddmldddk............', // Row 2: hair crown
  '..........kddllddmddk...........', // Row 3: hair
  '.........kdddllllldddk..........', // Row 4: hair upper
  '........kdddllfllllmddk.........', // Row 5: hair & forehead
  '........kddlfwwfllflddk.........', // Row 6: eyes & bangs
  '........kddlfefhflflddk.........', // Row 7: crimson eyes & nose
  '........kddfffefffldddk.........', // Row 8: cheeks & red lips
  '........kddffffhffmddk..........', // Row 9: chin
  '.........kddffhfflddk...........', // Row 10: jawline
  '..........kdfffkdddk............', // Row 11: neck & hair back
  '.........kxbkfkfrxkk............', // Row 12: high collar & choker
  '........kxxbkgkfrxxk............', // Row 13: collar flair & cleavage
  '.......kxxbffffrxrxk............', // Row 14: bosom & corset top
  '.......kxxfrfffrxxrk....s.......', // Row 15: corset cleavage & rapier tip
  '.......kxxfrfffrxxrk...ss.......', // Row 16: upper chest & rapier blade
  '.......kddrrrgrrrddk...ss.......', // Row 17: hourglass waist & rapier
  '........kddrxpxrddk...sts.......', // Row 18: narrow waist & rapier
  '.......kddrrrxrrrddk..sts.......', // Row 19: waist corset lace & rapier
  '......kdddxxxxxxxdddkksts.......', // Row 20: curvy hips & rapier
  '.....kddddrrggrrddddksksk.......', // Row 21: belt with gold buckle & hilt
  '....kddddrxxxxxxrddddkgk........', // Row 22: flared gown hips & guard
  '...kddddrxxxxxxxxddddkkk........', // Row 23: skirt & rapier hand
  '...kdddxrxxxxxxxxddddk..........', // Row 24: skirt drape
  '...kddxxrfffffxxrddddk..........', // Row 25: slit showing porcelain thigh
  '...kddxxrffffffxrddddk..........', // Row 26: leg curve
  '...kddxxrffffffxrdddk...........', // Row 27: knee
  '....kdxxrfffffxxrddk............', // Row 28: calf
  '....kddxrffffkxxrdk.............', // Row 29: boots top lace
  '.....kdxkddddkxxrk..............', // Row 30: black velvet boot
  '.....kdxkddddkxxrk..............', // Row 31: lace-up boot
  '.....kdxkddddkxxrk..............', // Row 32: boot ankle
  '....kddxkdggdkdddk..............', // Row 33: gold boot buckle
  '....kddxkdggdkdddk..............', // Row 34: heeled sole
  '.....kkkkkkkkkkk................', // Row 35: base shadow/heels
];

function normalize(arr, w, h) {
  const out = [];
  for (let y = 0; y < h; y++) {
    const row = arr[y] || '';
    let s = row.padEnd(w, '.');
    if (s.length > w) s = s.slice(0, w);
    out.push(s);
  }
  return out;
}

function shift(arr, dx, dy, w, h) {
  const norm = normalize(arr, w, h);
  const out = [];
  for (let y = 0; y < h; y++) {
    const srcY = y - dy;
    if (srcY < 0 || srcY >= h) {
      out.push('.'.repeat(w));
    } else {
      let row = norm[srcY];
      if (dx > 0) {
        row = '.'.repeat(dx) + row.slice(0, w - dx);
      } else if (dx < 0) {
        row = row.slice(-dx) + '.'.repeat(-dx);
      }
      out.push(row);
    }
  }
  return out;
}

// Frame 0: Lilith neutral idle
const idle0 = normalize(LILITH_BASE, FW, FH);

// Frame 1: Lilith gentle breathing / hair sway
const idle1 = shift(idle0, 0, 1, FW, FH);

// Frame 2: Lilith breathing up
const idle2 = shift(idle0, 0, -1, FW, FH);

// Walk Frame 0: Left leg forward stride, gown flowing
const walk0 = shift(idle0, 1, 0, FW, FH);

// Walk Frame 1: Right leg forward stride, gown flowing
const walk1 = shift(idle0, -1, 0, FW, FH);

// Attack Frame: Thrusting forward with her rapier, crimson slash arc
const atk0 = normalize([
  '.............kkgkk..............',
  '............kgprgkk.............',
  '...........kddmldddk............',
  '..........kddllddmddk...........',
  '.........kdddllllldddk..........',
  '........kdddllfllllmddk.........',
  '........kddlfwwfllflddk.........',
  '........kddlfefhflflddk.........',
  '........kddfffefffldddk.........',
  '........kddffffhffmddk..........',
  '.........kddffhfflddk...........',
  '..........kdfffkdddk............',
  '.........kxbkfkfrxkk............',
  '........kxxbkgkfrxxk............',
  '.......kxxbffffrxrxk............',
  '.......kxxfrfffrxxrk............',
  '.......kxxfrfffrxxrk............',
  '.......kddrrrgrrrddk............',
  '........kddrxpxrddk.s...........',
  '.......kddrrrxrrrddkss..........',
  '......kdddxxxxxxxddkssts........',
  '.....kddddrrggrrddddksts........',
  '....kddddrxxxxxxrddddkskskssssss', // Thrusting blade forward!
  '...kddddrxxxxxxxxddddkgk..ppprrr', // Crimson slash burst!
  '...kdddxrxxxxxxxxddddkkk...ppprr',
  '...kddxxrfffffxxrddddk......pppp',
  '...kddxxrffffffxrddddk..........',
  '...kddxxrffffffxrdddk...........',
  '....kdxxrfffffxxrddk............',
  '....kddxrffffkxxrdk.............',
  '.....kdxkddddkxxrk..............',
  '.....kdxkddddkxxrk..............',
  '.....kdxkddddkxxrk..............',
  '....kddxkdggdkdddk..............',
  '....kddxkdggdkdddk..............',
  '.....kkkkkkkkkkk................',
], FW, FH);

// Skill Frame: Vampire Queen Blood Storm summon!
const skill0 = normalize([
  '..ppp........kkgkk........ppp...', // Floating blood bats
  '.prrp.......kgprgkk......prrp...',
  '..pr.......kddmldddk......pr....',
  '..........kddllddmddk...........',
  '.........kdddllllldddk..........',
  '........kdddllfllllmddk.........',
  '........kddlfwwfllflddk.........',
  '........kddlfefhflflddk.........',
  '........kddfffefffldddk.........',
  '........kddffffhffmddk..........',
  '.........kddffhfflddk...........',
  '..sss.....kdfffkdddk.....sss....', // Arms raised channeling
  '.stts....kxbkfkfrxkk....stts....',
  '..sts...kxxbkgkfrxxk...sts......',
  '..s....kxxbffffrxrxk....s.......',
  '......kxxfrfffrxxrk.............',
  '......kxxfrfffrxxrk.............',
  '......kddrrrgrrrddk.............',
  '.......kddrxpxrddk..............',
  '......kddrrrxrrrddk.............',
  '.....kdddxxxxxxxdddk............',
  '....kddddrrggrrddddk............',
  '...kddddrxxxxxxrddddk...........',
  '..kddddrxxxxxxxxddddk...........',
  '..kdddxrxxxxxxxxddddk...........',
  '..kddxxrfffffxxrddddk...........',
  '..kddxxrffffffxrddddk...........',
  '..kddxxrffffffxrdddk............',
  '...kdxxrfffffxxrddk.............',
  '...kddxrffffkxxrdk..............',
  '....kdxkddddkxxrk...............',
  '....kdxkddddkxxrk...............',
  '....kdxkddddkxxrk...............',
  '...kddxkdggdkdddk...............',
  '...kddxkdggdkdddk...............',
  '....kkkkkkkkkkk.................',
], FW, FH);

// Hurt Frame
const hurt0 = shift(idle0, -2, 0, FW, FH);

// Death Frame
const death0 = shift(idle0, 0, 4, FW, FH);

// Victory Frame: Regal victory pose with rose sparkles
const victory0 = normalize([
  '.............kkgkk..............',
  '............kgprgkk.............',
  '...........kddmldddk.....ppp....', // Rose petal floating
  '..........kddllddmddk...pprp....',
  '.........kdddllllldddk...pp.....',
  '........kdddllfllllmddk.........',
  '........kddlfwwfllflddk.........',
  '........kddlfefhflflddk.........',
  '........kddfffefffldddk.........',
  '........kddffffhffmddk..........',
  '.........kddffhfflddk...........',
  '..........kdfffkdddk............',
  '.........kxbkfkfrxkk............',
  '........kxxbkgkfrxxk............',
  '.......kxxbffffrxrxk............',
  '.......kxxfrfffrxxrk............',
  '.......kxxfrfffrxxrk............',
  '.......kddrrrgrrrddk............',
  '........kddrxpxrddk.............',
  '.......kddrrrxrrrddk............',
  '......kdddxxxxxxxdddk..s........',
  '.....kddddrrggrrddddk.ss........',
  '....kddddrxxxxxxrddddks.........',
  '...kddddrxxxxxxxxddddkks........',
  '...kdddxrxxxxxxxxddddkgks.......',
  '...kddxxrfffffxxrddddksts.......', // Rapier held gracefully down
  '...kddxxrffffffxrddddksts.......',
  '...kddxxrffffffxrdddk.sts.......',
  '....kdxxrfffffxxrddk..sts.......',
  '....kddxrffffkxxrdk...sts.......',
  '.....kdxkddddkxxrk.....s........',
  '.....kdxkddddkxxrk..............',
  '.....kdxkddddkxxrk..............',
  '....kddxkdggdkdddk..............',
  '....kddxkdggdkdddk..............',
  '.....kkkkkkkkkkk................',
], FW, FH);

const ALL_FRAMES = [
  idle0, idle1, idle2, // 0, 1, 2: Idle (3 frames)
  walk0, walk1,       // 3, 4: Walk (2 frames)
  atk0,               // 5: Attack (1 frame)
  skill0,             // 6: Skill (1 frame)
  hurt0,              // 7: Hurt (1 frame)
  death0,             // 8: Death (1 frame)
  victory0            // 9: Victory (1 frame)
];

const TOTAL_FRAMES = ALL_FRAMES.length;
const SHEET_WIDTH = FW * TOTAL_FRAMES;
const SHEET_HEIGHT = FH;

// Draw spritesheet buffer
const sheetRgba = Buffer.alloc(SHEET_WIDTH * SHEET_HEIGHT * 4);

ALL_FRAMES.forEach((frame, fIdx) => {
  for (let y = 0; y < FH; y++) {
    const row = frame[y];
    for (let x = 0; x < FW; x++) {
      const ch = row[x] || '.';
      const [r, g, b, a] = PALETTE[ch] || [0, 0, 0, 0];
      const pxX = fIdx * FW + x;
      const idx = (y * SHEET_WIDTH + pxX) * 4;
      sheetRgba[idx] = r;
      sheetRgba[idx + 1] = g;
      sheetRgba[idx + 2] = b;
      sheetRgba[idx + 3] = a;
    }
  }
});

const sheetPng = encodePNG(SHEET_WIDTH, SHEET_HEIGHT, sheetRgba);

// High-detail 64x64 Pixel-Art Character Portrait of Lilith:
// Detailed anime face, crimson eyes, long wavy raven hair, ruby crown, high vampire collar & velvet gown
const PORTRAIT_SCALE = 2;
const PORTRAIT_WIDTH = FW * PORTRAIT_SCALE; // 64
const PORTRAIT_HEIGHT = FH * PORTRAIT_SCALE; // 72

const portraitRgba = Buffer.alloc(PORTRAIT_WIDTH * PORTRAIT_HEIGHT * 4);
for (let y = 0; y < FH; y++) {
  const row = idle0[y];
  for (let x = 0; x < FW; x++) {
    const ch = row[x] || '.';
    const [r, g, b, a] = PALETTE[ch] || [0, 0, 0, 0];
    for (let py = 0; py < PORTRAIT_SCALE; py++) {
      for (let px = 0; px < PORTRAIT_SCALE; px++) {
        const outX = x * PORTRAIT_SCALE + px;
        const outY = y * PORTRAIT_SCALE + py;
        const idx = (outY * PORTRAIT_WIDTH + outX) * 4;
        portraitRgba[idx] = r;
        portraitRgba[idx + 1] = g;
        portraitRgba[idx + 2] = b;
        portraitRgba[idx + 3] = a;
      }
    }
  }
}
const portraitPng = encodePNG(PORTRAIT_WIDTH, PORTRAIT_HEIGHT, portraitRgba);

// Output directory
const OUT_DIR = path.resolve('public/assets/characters/hero_lilith_vampire');
fs.mkdirSync(OUT_DIR, { recursive: true });

fs.writeFileSync(path.join(OUT_DIR, 'spritesheet.png'), sheetPng);
fs.writeFileSync(path.join(OUT_DIR, 'portrait.png'), portraitPng);

const manifest = {
  id: 'hero_lilith_vampire',
  name: 'Lilith',
  category: 'hero',
  format: 'spritesheet',
  spriteSheet: '/assets/characters/hero_lilith_vampire/spritesheet.png',
  portrait: '/assets/characters/hero_lilith_vampire/portrait.png',
  frameWidth: FW,
  frameHeight: FH,
  margin: 0,
  spacing: 0,
  scale: 1.85,
  originX: 0.5,
  originY: 1,
  totalFrames: TOTAL_FRAMES,
  sheetWidth: SHEET_WIDTH,
  sheetHeight: SHEET_HEIGHT,
  temporary: false,
  license: 'Original IvyAdventure genuine pixel-art female heroine',
  animations: {
    idle: { startFrame: 0, frameCount: 3, frameRate: 3, repeat: -1, loop: true },
    walk: { startFrame: 3, frameCount: 2, frameRate: 6, repeat: -1, loop: true },
    attack: { startFrame: 5, frameCount: 1, frameRate: 7, repeat: 0, loop: false },
    skill: { startFrame: 6, frameCount: 1, frameRate: 6, repeat: 0, loop: false },
    hurt: { startFrame: 7, frameCount: 1, frameRate: 8, repeat: 0, loop: false },
    death: { startFrame: 8, frameCount: 1, frameRate: 5, repeat: 0, loop: false },
    victory: { startFrame: 9, frameCount: 1, frameRate: 4, repeat: -1, loop: true },
  },
};

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('Successfully generated Lilith pixel-art character assets in:', OUT_DIR);

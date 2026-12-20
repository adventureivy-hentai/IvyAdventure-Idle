/**
 * Generator for all 10 female pixel-art heroines in IVYADVENTURE: DARK IDLE LEGENDS.
 * Pure Node.js (uses node:fs, node:path, node:zlib).
 *
 * Each hero has:
 * - 32x36 frame size
 * - Curvy adult female silhouette, defined waist, anime face, long hair, detailed gothic outfit
 * - Complete 10-frame spritesheet:
 *   0, 1, 2: Idle (3 frames)
 *   3, 4: Walk (2 frames)
 *   5: Attack (1 frame)
 *   6: Skill (1 frame)
 *   7: Hurt (1 frame)
 *   8: Death (1 frame)
 *   9: Victory (1 frame)
 * - 64x72 pixel-art portrait
 * - manifest.json compatible with CharacterAnimationRegistry
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const FW = 32;
const FH = 36;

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

// ---------------------------------------------------------------------------
// CHARACTER PALETTES & MATRICES
// ---------------------------------------------------------------------------

const HEROES_DATA = [
  // 1. LILITH — Vampire Queen
  {
    id: 'hero_lilith_vampire',
    name: 'Lilith',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [15, 10, 24, 255],     // Dark outline
      'd': [32, 20, 45, 255],     // Raven hair
      'm': [55, 30, 72, 255],     // Hair midtone
      'l': [88, 52, 110, 255],    // Hair highlight
      'x': [115, 12, 38, 255],    // Crimson velvet
      'r': [190, 22, 60, 255],    // Crimson red
      'p': [245, 65, 120, 255],   // Rose highlight
      'g': [245, 196, 80, 255],   // Gold trim / tiara
      'a': [175, 125, 40, 255],   // Gold shadow
      'f': [253, 236, 230, 255],  // Porcelain pale skin
      'h': [225, 185, 180, 255],  // Skin shadow / soft blush
      'w': [255, 255, 255, 255],  // Pure white highlight
      'e': [220, 20, 50, 255],    // Crimson eyes
      'b': [75, 15, 35, 255],     // Collar shadow
      's': [220, 230, 245, 255],  // Rapier steel
      't': [140, 155, 175, 255],  // Rapier shadow
    },
    base: [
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
      '.......kxxfrfffrxxrk....s.......',
      '.......kxxfrfffrxxrk...ss.......',
      '.......kddrrrgrrrddk...ss.......',
      '........kddrxpxrddk...sts.......',
      '.......kddrrrxrrrddk..sts.......',
      '......kdddxxxxxxxdddkksts.......',
      '.....kddddrrggrrddddksksk.......',
      '....kddddrxxxxxxrddddkgk........',
      '...kddddrxxxxxxxxddddkkk........',
      '...kdddxrxxxxxxxxddddk..........',
      '...kddxxrfffffxxrddddk..........',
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
    ],
    attack: [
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
      '....kddddrxxxxxxrddddkskskssssss',
      '...kddddrxxxxxxxxddddkgk..ppprrr',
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
    ],
    skill: [
      '..ppp........kkgkk........ppp...',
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
      '..sss.....kdfffkdddk.....sss....',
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
    ],
    victory: [
      '.............kkgkk..............',
      '............kgprgkk.............',
      '...........kddmldddk.....ppp....',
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
      '...kddxxrfffffxxrddddksts.......',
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
    ]
  },

  // 2. SERAPHINE — Dark Priestess
  {
    id: 'hero_seraphine_priestess',
    name: 'Seraphine',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [18, 12, 28, 255],     // Dark outline
      'w': [255, 255, 255, 255],  // Platinum white hair & robes
      'l': [225, 228, 240, 255],  // Hair midtone
      'd': [148, 155, 185, 255],  // Hair shadow
      'v': [192, 132, 252, 255],  // Violet silk midtone
      'u': [126, 34, 206, 255],   // Deep violet shadow
      'g': [251, 191, 36, 255],   // Gold halo & embroidery
      'a': [180, 83, 9, 255],     // Gold shadow
      'f': [253, 242, 236, 255],  // Pale peach skin
      'h': [235, 195, 185, 255],  // Skin shadow
      'e': [168, 85, 247, 255],   // Amethyst violet eyes
      'c': [56, 189, 248, 255],   // Floating arcane starlight crystal
      's': [224, 242, 254, 255],  // Crystal highlight
      'm': [90, 50, 130, 255],    // Dark vestment trim
    },
    base: [
      '............kgggkk..............', // Golden halo coronet
      '...........kgwwwgkk.............',
      '..........kwwlwdwwk...s.........', // Platinum flowing hair & floating crystal
      '.........kwwlwddwwk..scs........',
      '........kwwllddldwwk..s.........',
      '.......kwwlldfflldwwk...........', // Hair framing soft face
      '.......kwwlffeffldwwk...........', // Amethyst eyes
      '.......kwwffffhfldwwk...........', // Delicate chin
      '........kwwfffhldwwk............',
      '.........kwwfffldwk.............',
      '.........kggkfkggk..............', // Gold high collar
      '........kgvvkvkvvgk.............', // Violet silken cleavage
      '.......kgvvffffvvgk.............', // Bustline & gold brocade
      '.......kvvffffvfvgk.............',
      '.......kvvwwffwwvgk.............', // White silk wrap
      '.......kddwwgwwddk..............', // Cinched narrow waist with gold sash
      '........kddwgwddk...............', // Hourglass silhouette
      '.......kddwwgwwddk..............', // Hip flair
      '......kddvvvggvvvddk............', // Layered violet gown
      '.....kddvvvvvvvvvddk............',
      '....kddvvvwwwwvvvddk............', // White draped front panel
      '...kddvvvwwwwwwvvvddk...........',
      '...kddvvvwwwwwwvvvddk...........',
      '...kddvvvwwffwwwvvddk...........', // Slit showing silken stocking thigh
      '....kddvvwwffffwvvddk...........',
      '....kddvvwwffffwvvddk...........',
      '.....kddvvwwffwwvddk............',
      '.....kddvvwwggwwvddk............', // Gold lace around knee
      '......kddvvwkkwwvddk............',
      '......kddvvkkkkvvddk............', // Tall clergy boots
      '.......kddkk..kkvddk............',
      '.......kddkk..kkvddk............',
      '.......kddkk..kkvddk............',
      '.......kddgk..kgvddk............', // Gold boot buckle
      '.......kddgk..kgvddk............',
      '........kkkk..kkkk..............',
    ],
    attack: [
      '............kgggkk..............',
      '...........kgwwwgkk.............',
      '..........kwwlwdwwk.............',
      '.........kwwlwddwwk.............',
      '........kwwllddldwwk............',
      '.......kwwlldfflldwwk...........',
      '.......kwwlffeffldwwk...........',
      '.......kwwffffhfldwwk...........',
      '........kwwfffhldwwk............',
      '.........kwwfffldwk.............',
      '.........kggkfkggk..............',
      '........kgvvkvkvvgk.............',
      '.......kgvvffffvvgk...s.........',
      '.......kvvffffvfvgk..scs........', // Projecting radiant starlight crystal!
      '.......kvvwwffwwvgk.scccs.......',
      '.......kddwwgwwddk.scccccgssssss', // Holy arcane beam blast!
      '........kddwgwddk.scccccvvvwwwww',
      '.......kddwwgwwddk.scccs........',
      '......kddvvvggvvvddk.scs........',
      '.....kddvvvvvvvvvddk..s.........',
      '....kddvvvwwwwvvvddk............',
      '...kddvvvwwwwwwvvvddk...........',
      '...kddvvvwwwwwwvvvddk...........',
      '...kddvvvwwffwwwvvddk...........',
      '....kddvvwwffffwvvddk...........',
      '....kddvvwwffffwvvddk...........',
      '.....kddvvwwffwwvddk............',
      '.....kddvvwwggwwvddk............',
      '......kddvvwkkwwvddk............',
      '......kddvvkkkkvvddk............',
      '.......kddkk..kkvddk............',
      '.......kddkk..kkvddk............',
      '.......kddkk..kkvddk............',
      '.......kddgk..kgvddk............',
      '.......kddgk..kgvddk............',
      '........kkkk..kkkk..............',
    ],
    skill: [
      '....s.......kgggkk.......s......', // Sacred arcane sigils erupting
      '..scccs....kgwwwgkk....scccs....',
      '.scccccs..kwwlwdwwk..scccccs....',
      '..scccs..kwwlwddwwk...scccs.....',
      '....s...kwwllddldwwk....s.......',
      '.......kwwlldfflldwwk...........',
      '.......kwwlffeffldwwk...........',
      '.......kwwffffhfldwwk...........',
      '........kwwfffhldwwk............',
      '.........kwwfffldwk.............',
      '..g......kggkfkggk......g.......', // Raised hands channeling starlight
      '.gvg....kgvvkvkvvgk....gvg......',
      '.gvg...kgvvffffvvgk...gvg.......',
      '..g....kvvffffvfvgk....g........',
      '.......kvvwwffwwvgk.............',
      '.......kddwwgwwddk..............',
      '........kddwgwddk...............',
      '.......kddwwgwwddk..............',
      '......kddvvvggvvvddk............',
      '.....kddvvvvvvvvvddk............',
      '....kddvvvwwwwvvvddk............',
      '...kddvvvwwwwwwvvvddk...........',
      '...kddvvvwwwwwwvvvddk...........',
      '...kddvvvwwffwwwvvddk...........',
      '....kddvvwwffffwvvddk...........',
      '....kddvvwwffffwvvddk...........',
      '.....kddvvwwffwwvddk............',
      '.....kddvvwwggwwvddk............',
      '......kddvvwkkwwvddk............',
      '......kddvvkkkkvvddk............',
      '.......kddkk..kkvddk............',
      '.......kddkk..kkvddk............',
      '.......kddkk..kkvddk............',
      '.......kddgk..kgvddk............',
      '.......kddgk..kgvddk............',
      '........kkkk..kkkk..............',
    ],
    victory: [
      '............kgggkk..............',
      '...........kgwwwgkk.............',
      '..........kwwlwdwwk.....s.......', // Levitating prayer crystal & gentle smile
      '.........kwwlwddwwk....scs......',
      '........kwwllddldwwk....s.......',
      '.......kwwlldfflldwwk...........',
      '.......kwwlffeffldwwk...........',
      '.......kwwffffhfldwwk...........',
      '........kwwfffhldwwk............',
      '.........kwwfffldwk.............',
      '.........kggkfkggk..............',
      '........kgvvkvkvvgk.............',
      '.......kgvvffffvvgk.............',
      '.......kvvffffvfvgk.............',
      '.......kvvwwffwwvgk.............',
      '.......kddwwgwwddk..............',
      '........kddwgwddk...............',
      '.......kddwwgwwddk..............',
      '......kddvvvggvvvddk............',
      '.....kddvvvvvvvvvddk............',
      '....kddvvvwwwwvvvddk............',
      '...kddvvvwwwwwwvvvddk...........',
      '...kddvvvwwwwwwvvvddk...........',
      '...kddvvvwwffwwwvvddk...........',
      '....kddvvwwffffwvvddk...........',
      '....kddvvwwffffwvvddk...........',
      '.....kddvvwwffwwvddk............',
      '.....kddvvwwggwwvddk............',
      '......kddvvwkkwwvddk............',
      '......kddvvkkkkvvddk............',
      '.......kddkk..kkvddk............',
      '.......kddkk..kkvddk............',
      '.......kddkk..kkvddk............',
      '.......kddgk..kgvddk............',
      '.......kddgk..kgvddk............',
      '........kkkk..kkkk..............',
    ]
  },

  // 3. RAVENNA — Shadow Assassin
  {
    id: 'hero_ravenna_assassin',
    name: 'Ravenna',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [10, 8, 18, 255],      // Jet outline
      'd': [24, 20, 38, 255],     // High ponytail indigo-dark
      'm': [46, 38, 70, 255],     // Ponytail midtone
      'l': [84, 73, 120, 255],    // Ponytail highlight
      'q': [31, 27, 46, 255],     // Form-fitting leather suit
      'f': [250, 232, 224, 255],  // Fair skin
      'h': [223, 190, 175, 255],  // Soft shadow
      'e': [16, 185, 129, 255],   // Glowing emerald assassin eyes
      's': [203, 213, 225, 255],  // Silver buckles & dagger blades
      't': [129, 140, 248, 255],  // Shadow steel shadow
      'p': [217, 70, 239, 255],   // Amethyst poison glow
      'r': [168, 85, 247, 255],   // Violet dagger hilt
    },
    base: [
      '...........kddmllk..............', // High ponytail swept to side
      '..........kddmmmllk.............',
      '.........kddddmmllk.............',
      '........kddffkddllk.............',
      '.......kddffffkddk..............',
      '.......kddffeefkdk..............', // Sharp emerald eyes
      '.......kddffffhfk...............', // High cheekbones
      '........kddffffk................',
      '.........kdffffk................', // Slender neck
      '........ksskfksk................', // Choker & silver buckle
      '.......kqqskfqsk................', // Cutout bodysuit showing cleavage
      '......kqqqqffffqk...............', // Curvy bust & leather bodice
      '......kqqqffffqqk...............',
      '......kqqqffffqqk....s..........', // Dagger 1 hilt
      '.......kqqsqqsqk....st..........',
      '........kqqqqqk.....sts.........', // Tightly cinched narrow waist
      '.......kqqsqsqqk...kpk..........', // Amethyst poison vial at belt
      '......kqqqqqqqqqk...s...........', // Curvy hips
      '.....kqqfffffffqqk..st..........', // Bodysuit sheer hip straps
      '....kqqffffffffqqk.sts..........',
      '...kqqfffffffffqqk..k...........', // Muscular feminine thighs
      '...kqqffffffffffqk..............',
      '...kqqffffffffffqk...s..........', // Dagger 2
      '....kqqffffffffqk...st..........',
      '....kqqffffffffqk..sts..........',
      '.....kqqffffffqk....k...........', // Knee line
      '.....kqqqqqqqqqk................', // Thigh-high leather assassin boots
      '.....kqqqskksqqk................', // Silver buckle strap
      '......kqqq..kqqk................',
      '......kqqq..kqqk................',
      '......kqqq..kqqk................',
      '......kqqs..kqqs................', // Ankle strap
      '......kqqs..kqqs................',
      '......kqqk..kqqk................', // High heeled combat soles
      '......kkkk..kkkk................',
      '................................',
    ],
    attack: [
      '...........kddmllk..............',
      '..........kddmmmllk.............',
      '.........kddddmmllk.............',
      '........kddffkddllk.............',
      '.......kddffffkddk..............',
      '.......kddffeefkdk..............',
      '.......kddffffhfk...............',
      '........kddffffk................',
      '.........kdffffk................',
      '........ksskfksk................',
      '.......kqqskfqsk................',
      '......kqqqqffffqk...............',
      '......kqqqffffqqk...s...........',
      '......kqqqffffqqk..sts..........',
      '.......kqqsqqsqk..kpsp..........',
      '........kqqqqqk...kpspksssssssss', // Lunging dual shadow daggers thrust!
      '.......kqqsqsqqk...sts.ppppppppp', // Violet poison slash arc!
      '......kqqqqqqqqqk...s..ppppppppp',
      '.....kqqfffffffqqk.....kssssssss',
      '....kqqffffffffqqk..............',
      '...kqqfffffffffqqk..............',
      '...kqqffffffffffqk..............',
      '...kqqffffffffffqk..............',
      '....kqqffffffffqk...............',
      '....kqqffffffffqk...............',
      '.....kqqffffffqk................',
      '.....kqqqqqqqqqk................',
      '.....kqqqskksqqk................',
      '......kqqq..kqqk................',
      '......kqqq..kqqk................',
      '......kqqq..kqqk................',
      '......kqqs..kqqs................',
      '......kqqs..kqqs................',
      '......kqqk..kqqk................',
      '......kkkk..kkkk................',
      '................................',
    ],
    skill: [
      '..p........kddmllk........p.....', // Smoke & poison clone step
      '.ptp......kddmmmllk......ptp....',
      '.pstp....kddddmmllk.....pstp....',
      '..s.....kddffkddllk......s......',
      '.......kddffffkddk..............',
      '.......kddffeefkdk..............',
      '.......kddffffhfk...............',
      '........kddffffk................',
      '.........kdffffk................',
      '..s.....ksskfksk......s.........', // Dual daggers crossed high
      '.sts...kqqskfqsk.....sts........',
      'kpspk.kqqqqffffqk...kpspk.......',
      '.sts..kqqqffffqqk....sts........',
      '..s...kqqqffffqqk.....s.........',
      '.......kqqsqqsqk................',
      '........kqqqqqk.................',
      '.......kqqsqsqqk................',
      '......kqqqqqqqqqk...............',
      '.....kqqfffffffqqk..............',
      '....kqqffffffffqqk..............',
      '...kqqfffffffffqqk..............',
      '...kqqffffffffffqk..............',
      '...kqqffffffffffqk..............',
      '....kqqffffffffqk...............',
      '....kqqffffffffqk...............',
      '.....kqqffffffqk................',
      '.....kqqqqqqqqqk................',
      '.....kqqqskksqqk................',
      '......kqqq..kqqk................',
      '......kqqq..kqqk................',
      '......kqqq..kqqk................',
      '......kqqs..kqqs................',
      '......kqqs..kqqs................',
      '......kqqk..kqqk................',
      '......kkkk..kkkk................',
      '................................',
    ],
    victory: [
      '...........kddmllk..............',
      '..........kddmmmllk.............',
      '.........kddddmmllk.............',
      '........kddffkddllk.............',
      '.......kddffffkddk..............',
      '.......kddffeefkdk..............',
      '.......kddffffhfk...............',
      '........kddffffk................',
      '.........kdffffk................',
      '........ksskfksk................',
      '.......kqqskfqsk................',
      '......kqqqqffffqk...............',
      '......kqqqffffqqk...............',
      '......kqqqffffqqk...............',
      '.......kqqsqqsqk................',
      '........kqqqqqk.................',
      '.......kqqsqsqqk................',
      '......kqqqqqqqqqk...............',
      '.....kqqfffffffqqk..............',
      '....kqqffffffffqqk..s...........', // Spinning dagger gracefully on finger
      '...kqqfffffffffqqk.sts..........',
      '...kqqffffffffffqk.kpk..........',
      '...kqqffffffffffqk..s...........',
      '....kqqffffffffqk...............',
      '....kqqffffffffqk...............',
      '.....kqqffffffqk................',
      '.....kqqqqqqqqqk................',
      '.....kqqqskksqqk................',
      '......kqqq..kqqk................',
      '......kqqq..kqqk................',
      '......kqqq..kqqk................',
      '......kqqs..kqqs................',
      '......kqqs..kqqs................',
      '......kqqk..kqqk................',
      '......kkkk..kkkk................',
      '................................',
    ]
  },

  // 4. MORGANA — Crimson Witch
  {
    id: 'hero_morgana_witch',
    name: 'Morgana',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [15, 8, 20, 255],      // Deep black outline
      'q': [42, 14, 28, 255],     // Witch hat dark velvet
      'r': [220, 38, 38, 255],    // Wavy scarlet hair
      'x': [153, 27, 27, 255],    // Hair shadow / corset velvet
      'p': [248, 113, 113, 255],  // Hair highlight
      'g': [245, 158, 11, 255],   // Gold hat buckle & glowing orb
      'f': [255, 241, 242, 255],  // Porcelain skin
      'h': [254, 205, 211, 255],  // Blush shadow
      'e': [245, 158, 11, 255],   // Glowing amber witch eyes
      'w': [255, 255, 255, 255],  // Star sparkle
      'b': [88, 28, 135, 255],    // Deep purple witch gown underlay
    },
    base: [
      '...............kqk..............', // Tip of crooked pointed witch hat
      '..............kqqqk.............',
      '.............kqqqgqk............',
      '............kqqqgggqk...........',
      '...........kqqqqqqqqqk..........',
      '..........kqqqqqqqqqqqk.........', // Flared wide hat brim
      '.........krrrrkqqqkrrrrk........', // Voluminous wavy scarlet hair billowing
      '........krrrfffffffkrrrk........',
      '.......krrrfffeeefhfrrrk........', // Amber glowing eyes
      '.......krrrffffhffhfrrrk........', // Red lips & chin
      '........krrffffhfffrrrk.........',
      '.........krkffhkffkrrk..........',
      '........kqxkfkfxxqkk............', // Low-cut corset collar
      '.......kqxxkfffxxqqk............',
      '......kqxxffffffxxqqk...........', // Curvy bosom & hourglass bodice
      '......kqxxfhfffhxqqk...g........', // Floating glowing brimstone orb
      '......kqxxfrffrfxqqk..gpg.......',
      '.......kqxxrffrxqqk....g........',
      '........kxxrrrrxxk..............', // Narrow cinched velvet corset waist
      '.......kxxxxgxxxxk..............', // Gold spider buckle
      '......kqxxxxxxxxxqqk............', // Flared gothic witch skirt
      '.....kqxxxxxxxxxxxqqk...........',
      '....kqxxxxxxxxxxxxxqqk..........',
      '...kqxxxxxffffffxxxxqqk.........', // High slit revealing garter & leg
      '...kqxxxxffffffhxxxxqqk.........',
      '...kqxxxxffffffhxxxxqqk.........',
      '....kqxxxffffffhxxxqqk..........',
      '....kqxxxfffkkfhxxxqqk..........', // Fishnet lace garter top
      '.....kqxkffkkffkxxqqk...........',
      '.....kqxkffkkffkxxqqk...........',
      '......kqkkkkkkkkkqqk............', // High pointed witch boots
      '......kqkkkkkkkkkqqk............',
      '......kqkgkk.kgkkqqk............', // Gold buckles on boots
      '......kqkkkk.kkkkqqk............',
      '.......kkkk...kkkk..............',
      '................................',
    ],
    attack: [
      '...............kqk..............',
      '..............kqqqk.............',
      '.............kqqqgqk............',
      '............kqqqgggqk...........',
      '...........kqqqqqqqqqk..........',
      '..........kqqqqqqqqqqqk.........',
      '.........krrrrkqqqkrrrrk........',
      '........krrrfffffffkrrrk........',
      '.......krrrfffeeefhfrrrk........',
      '.......krrrffffhffhfrrrk........',
      '........krrffffhfffrrrk.........',
      '.........krkffhkffkrrk..........',
      '........kqxkfkfxxqkk............',
      '.......kqxxkfffxxqqk...g........',
      '......kqxxffffffxxqqk.grg.......',
      '......kqxxfhfffhxqqk.grprg......',
      '......kqxxfrffrfxqqk.rppprgggggg', // Flings giant fiery brimstone spell!
      '.......kqxxrffrxqqk.grprg.rrrrrr',
      '........kxxrrrrxxk...grg..pppppp',
      '.......kxxxxgxxxxk....g.........',
      '......kqxxxxxxxxxqqk............',
      '.....kqxxxxxxxxxxxqqk...........',
      '....kqxxxxxxxxxxxxxqqk..........',
      '...kqxxxxxffffffxxxxqqk.........',
      '...kqxxxxffffffhxxxxqqk.........',
      '...kqxxxxffffffhxxxxqqk.........',
      '....kqxxxffffffhxxxqqk..........',
      '....kqxxxfffkkfhxxxqqk..........',
      '.....kqxkffkkffkxxqqk...........',
      '.....kqxkffkkffkxxqqk...........',
      '......kqkkkkkkkkkqqk............',
      '......kqkkkkkkkkkqqk............',
      '......kqkgkk.kgkkqqk............',
      '......kqkkkk.kkkkqqk............',
      '.......kkkk...kkkk..............',
      '................................',
    ],
    skill: [
      '.....g.........kqk.........g....', // Witch levitating with hellfire sigils
      '....grg.......kqqqk.......grg...',
      '...grprg.....kqqqgqk.....grprg..',
      '....grg.....kqqqgggqk.....grg...',
      '.....g.....kqqqqqqqqqk.....g....',
      '..........kqqqqqqqqqqqk.........',
      '.........krrrrkqqqkrrrrk........',
      '........krrrfffffffkrrrk........',
      '.......krrrfffeeefhfrrrk........',
      '.......krrrffffhffhfrrrk........',
      '........krrffffhfffrrrk.........',
      '..g......krkffhkffkrrk.....g....',
      '.gpg....kqxkfkfxxqkk......gpg...',
      '..g....kqxxkfffxxqqk.......g....',
      '......kqxxffffffxxqqk...........',
      '......kqxxfhfffhxqqk............',
      '......kqxxfrffrfxqqk............',
      '.......kqxxrffrxqqk.............',
      '........kxxrrrrxxk..............',
      '.......kxxxxgxxxxk..............',
      '......kqxxxxxxxxxqqk............',
      '.....kqxxxxxxxxxxxqqk...........',
      '....kqxxxxxxxxxxxxxqqk..........',
      '...kqxxxxxffffffxxxxqqk.........',
      '...kqxxxxffffffhxxxxqqk.........',
      '...kqxxxxffffffhxxxxqqk.........',
      '....kqxxxffffffhxxxqqk..........',
      '....kqxxxfffkkfhxxxqqk..........',
      '.....kqxkffkkffkxxqqk...........',
      '.....kqxkffkkffkxxqqk...........',
      '......kqkkkkkkkkkqqk............',
      '......kqkkkkkkkkkqqk............',
      '......kqkgkk.kgkkqqk............',
      '......kqkkkk.kkkkqqk............',
      '.......kkkk...kkkk..............',
      '................................',
    ],
    victory: [
      '...............kqk..............',
      '..............kqqqk.............',
      '.............kqqqgqk............',
      '............kqqqgggqk...........',
      '...........kqqqqqqqqqk...w......', // Wink & sparkling star
      '..........kqqqqqqqqqqqk.www.....',
      '.........krrrrkqqqkrrrrk.w......',
      '........krrrfffffffkrrrk........',
      '.......krrrfffeeefhfrrrk........',
      '.......krrrffffhffhfrrrk........',
      '........krrffffhfffrrrk.........',
      '.........krkffhkffkrrk..........',
      '........kqxkfkfxxqkk............',
      '.......kqxxkfffxxqqk............',
      '......kqxxffffffxxqqk...........',
      '......kqxxfhfffhxqqk....g.......', // Orb hovering cutely by hip
      '......kqxxfrffrfxqqk...gpg......',
      '.......kqxxrffrxqqk.....g.......',
      '........kxxrrrrxxk..............',
      '.......kxxxxgxxxxk..............',
      '......kqxxxxxxxxxqqk............',
      '.....kqxxxxxxxxxxxqqk...........',
      '....kqxxxxxxxxxxxxxqqk..........',
      '...kqxxxxxffffffxxxxqqk.........',
      '...kqxxxxffffffhxxxxqqk.........',
      '...kqxxxxffffffhxxxxqqk.........',
      '....kqxxxffffffhxxxqqk..........',
      '....kqxxxfffkkfhxxxqqk..........',
      '.....kqxkffkkffkxxqqk...........',
      '.....kqxkffkkffkxxqqk...........',
      '......kqkkkkkkkkkqqk............',
      '......kqkkkkkkkkkqqk............',
      '......kqkgkk.kgkkqqk............',
      '......kqkkkk.kkkkqqk............',
      '.......kkkk...kkkk..............',
      '................................',
    ]
  },

  // 5. VALERIA — Obsidian Knight
  {
    id: 'hero_valeria_knight',
    name: 'Valeria',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [12, 16, 24, 255],      // Armor outline
      'd': [30, 41, 59, 255],     // Obsidian plate
      'm': [51, 65, 85, 255],     // Armor midtone
      'l': [148, 163, 184, 255],  // Ash-blonde braid & silver plate highlight
      'w': [226, 232, 240, 255],  // Braid highlight
      'f': [253, 242, 233, 255],  // Fair skin
      'h': [245, 203, 167, 255],  // Skin shade
      'e': [37, 99, 235, 255],    // Sapphire blue eyes
      'b': [30, 58, 138, 255],    // Royal blue cape shadow
      'c': [56, 189, 248, 255],   // Astral cyan blade rune
      's': [203, 213, 225, 255],  // Steel edge
    },
    base: [
      '...........kllllk...............', // Long ash-blonde braided hair
      '..........kwwllllk..............',
      '.........kwwllllldk.............',
      '........kwwffkllldk.............',
      '.......kwwfffffkldk.............',
      '.......kwfffeefkldk.............', // Sapphire blue eyes
      '.......kwffffffhfdk.............', // Strong feminine jaw
      '........kwffffhfdk..............',
      '.........kwffffdk...............',
      '.........kdkkdkk................', // Armored gorget collar
      '........kddkdlddk...............', // Obsidian contoured breastplate
      '.......kddfffffddk..............', // Armored cleavage contour
      '......kddfffffffddk..s..........', // Heavy obsidian greatsword
      '......kddddfffddddk..ss.........',
      '.......kddmlllmddk..sccss.......', // Cinched armored waist & cyan rune
      '........kddmlmddk...sccss.......', // Feminine narrow waist
      '.......kddmmmmmddk..sccss.......',
      '......kddmbbbbbmddk.sccss.......', // Royal blue armored faulds/skirt
      '.....kddmbbbbbbbmddksccss.......',
      '....kddmbbbbbbbbbmddksks........', // Hilt & crossguard
      '...kddmbbfffffffbmddkkdk........', // Armored thighs with inner plates
      '...kddmbbffffffhbmddk...........',
      '...kddmbbffffffhbmddk...........',
      '....kddbbffffffhbmddk...........',
      '....kddbbffffffhbmddk...........',
      '.....kddbbkkkkbbmddk............', // Articulated knee cops
      '.....kddbbllllbbmddk............',
      '......kddlllllddddk.............', // Form-fitted steel greaves
      '......kddlllllddddk.............',
      '......kddlllllddddk.............',
      '......kddlllllddddk.............',
      '......kddmsssmmdddk.............', // Silver boot trim
      '......kddmsssmmdddk.............',
      '......kddmsssmmdddk.............',
      '.......kkk.....kkk..............',
      '................................',
    ],
    attack: [
      '...........kllllk...............',
      '..........kwwllllk..............',
      '.........kwwllllldk.............',
      '........kwwffkllldk.............',
      '.......kwwfffffkldk.............',
      '.......kwfffeefkldk.............',
      '.......kwffffffhfdk.............',
      '........kwffffhfdk..............',
      '.........kwffffdk...............',
      '.........kdkkdkk................',
      '........kddkdlddk...............',
      '.......kddfffffddk..............',
      '......kddfffffffddk.............',
      '......kddddfffddddk.s...........',
      '.......kddmlllmddk.ss...........',
      '........kddmlmddk.sccsssssssssss', // Heavy two-handed greatsword swing!
      '.......kddmmmmmddksccsssssssssss', // Brilliant cyan slash wave!
      '......kddmbbbbbmddkskscccccccccc',
      '.....kddmbbbbbbbmddk..ssssssssss',
      '....kddmbbbbbbbbbmddk...........',
      '...kddmbbfffffffbmddk...........',
      '...kddmbbffffffhbmddk...........',
      '...kddmbbffffffhbmddk...........',
      '....kddbbffffffhbmddk...........',
      '....kddbbffffffhbmddk...........',
      '.....kddbbkkkkbbmddk............',
      '.....kddbbllllbbmddk............',
      '......kddlllllddddk.............',
      '......kddlllllddddk.............',
      '......kddlllllddddk.............',
      '......kddlllllddddk.............',
      '......kddmsssmmdddk.............',
      '......kddmsssmmdddk.............',
      '......kddmsssmmdddk.............',
      '.......kkk.....kkk..............',
      '................................',
    ],
    skill: [
      '...........kllllk...............',
      '..........kwwllllk..............',
      '.........kwwllllldk.............',
      '........kwwffkllldk.............',
      '.......kwwfffffkldk.............',
      '.......kwfffeefkldk.............',
      '.......kwffffffhfdk.............',
      '........kwffffhfdk..............',
      '.........kwffffdk...............',
      '.........kdkkdkk................',
      '........kddkdlddk...............',
      '.......kddfffffddk...s..........',
      '......kddfffffffddk.ss..........',
      '......kddddfffddddksccss........',
      '.......kddmlllmddk.sccss........',
      '........kddmlmddk..sccss........',
      '.......kddmmmmmddk.sccss........',
      '......kddmbbbbbmddksccss........',
      '.....kddmbbbbbbbmddksks.........',
      '....kddmbbbbbbbbbmddkdk.........',
      '...kddmbbfffffffbmddk...........',
      '...kddmbbffffffhbmddk.c.........', // Planting sword into earth,
      '...kddmbbffffffhbmddk.ccc.......', // Astral crystalline barrier shields!
      '....kddbbffffffhbmddk.cccccc....',
      '....kddbbffffffhbmddk.cccccccccc',
      '.....kddbbkkkkbbmddk..cccccccccc',
      '.....kddbbllllbbmddk...ccccccccc',
      '......kddlllllddddk......ccccccc',
      '......kddlllllddddk........ccccc',
      '......kddlllllddddk..........ccc',
      '......kddlllllddddk............c',
      '......kddmsssmmdddk.............',
      '......kddmsssmmdddk.............',
      '......kddmsssmmdddk.............',
      '.......kkk.....kkk..............',
      '................................',
    ],
    victory: [
      '...........kllllk...............',
      '..........kwwllllk..............',
      '.........kwwllllldk.............',
      '........kwwffkllldk.............',
      '.......kwwfffffkldk.............',
      '.......kwfffeefkldk.............',
      '.......kwffffffhfdk.............',
      '........kwffffhfdk..............',
      '.........kwffffdk...............',
      '.........kdkkdkk................',
      '........kddkdlddk...............',
      '.......kddfffffddk..............',
      '......kddfffffffddk.............',
      '......kddddfffddddk.............',
      '.......kddmlllmddk..............',
      '........kddmlmddk...............',
      '.......kddmmmmmddk..s...........',
      '......kddmbbbbbmddk.ss..........',
      '.....kddmbbbbbbbmddks...........',
      '....kddmbbbbbbbbbmddks..........',
      '...kddmbbfffffffbmddkss.........',
      '...kddmbbffffffhbmddksccss......', // Sword resting pointed downward in ground
      '...kddmbbffffffhbmddksccss......',
      '....kddbbffffffhbmddksccss......',
      '....kddbbffffffhbmddksccss......',
      '.....kddbbkkkkbbmddksccss.......',
      '.....kddbbllllbbmddk.ss.........',
      '......kddlllllddddk...s.........',
      '......kddlllllddddk.............',
      '......kddlllllddddk.............',
      '......kddlllllddddk.............',
      '......kddmsssmmdddk.............',
      '......kddmsssmmdddk.............',
      '......kddmsssmmdddk.............',
      '.......kkk.....kkk..............',
      '................................',
    ]
  },

  // 6. NYX — Abyss Succubus
  {
    id: 'hero_nyx_succubus',
    name: 'Nyx',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [15, 8, 22, 255],      // Midnight outline
      'd': [30, 16, 53, 255],     // Dark purple hair & horn base
      'm': [59, 27, 96, 255],     // Hair midtone
      'l': [124, 58, 237, 255],   // Violet curls
      'u': [109, 40, 217, 255],   // Wing purple
      'p': [192, 38, 211, 255],   // Magenta corset & glow
      'x': [74, 4, 78, 255],      // Deep plum corset shadow
      'f': [250, 245, 255, 255],  // Alabaster pale skin
      'h': [243, 232, 255, 255],  // Soft lavender skin shade
      'e': [244, 63, 94, 255],    // Radiant pink-magenta eyes
      'g': [251, 113, 133, 255],  // Heart highlight
    },
    base: [
      '..kdk.................kdk.......', // Curved demon horns
      '..kmdk...............kmdk.......',
      '...kmdk...kddlldk...kmdk........', // Midnight violet cascading curls
      '....kddk.kddlllldk.kddk.........',
      '......kkkddffflldkkk............',
      '.......kddfffeeflddk............', // Seductive magenta eyes
      '.......kddffffhffldk............', // Pointed chin & smile
      '........kddffhhfldk.............',
      '.........kdffffldk..............',
      '.........kkkfkkk................', // Spiked choker
      '........kpxkfkxpk...............',
      '.......kpxffffffxpk.............', // Backless corset & hourglass cleavage
      '..u...kpxffffffffxpk...u........', // Demon bat wings
      '.umuk.kpxxffhhffxxpk.kumuk......',
      '.ulmuk.kpxxfrrfxxpk.kumlu.......',
      '..ulumk.kpxxppxxpk.kmluu........', // Heart-shaped corset waist
      '...ulumk.kxxxxxxk.kmluu.........', // Narrow cinched waist
      '....kkk..kxxxxxxk..kkk..........',
      '........kpxxffffxpk.............', // Curvy hips & sheer garter strap
      '.......kpxxffffhhxpk............',
      '.......kpxxffffhhxpk...p........', // Spade tail waving
      '.......kxxxffffhhxxk..pyp.......',
      '.......kxxxffffhhxxk...p........',
      '........kffffffffffk............', // Bare thighs
      '........kffffffffffk............',
      '........kffffhfffffk............',
      '........kpxkffffkpxk............', // Lace thigh-high tops
      '........kxxkffffkxxk............',
      '........kxxkffffkxxk............',
      '.........kkkffffkkk.............',
      '.........kpxk..kpxk.............', // High-heeled boots
      '.........kpxk..kpxk.............',
      '.........kpxk..kpxk.............',
      '.........kxxk..kxxk.............',
      '..........kk....kk..............',
      '................................',
    ],
    attack: [
      '..kdk.................kdk.......',
      '..kmdk...............kmdk.......',
      '...kmdk...kddlldk...kmdk........',
      '....kddk.kddlllldk.kddk.........',
      '......kkkddffflldkkk............',
      '.......kddfffeeflddk............',
      '.......kddffffhffldk............',
      '........kddffhhfldk.............',
      '.........kdffffldk..............',
      '.........kkkfkkk................',
      '........kpxkfkxpk...............',
      '.......kpxffffffxpk...p.........',
      '..u...kpxffffffffxpk.pgp........', // Blows a void heart projectile forward!
      '.umuk.kpxxffhhffxxpk.pgp........',
      '.ulmuk.kpxxfrrfxxpk..pgp.ppppppp', // Violet void love beam!
      '..ulumk.kpxxppxxpk....p.gggggggg',
      '...ulumk.kxxxxxxk.......pppppppp',
      '....kkk..kxxxxxxk...............',
      '........kpxxffffxpk.............',
      '.......kpxxffffhhxpk............',
      '.......kpxxffffhhxpk............',
      '.......kxxxffffhhxxk............',
      '.......kxxxffffhhxxk............',
      '........kffffffffffk............',
      '........kffffffffffk............',
      '........kffffhfffffk............',
      '........kpxkffffkpxk............',
      '........kxxkffffkxxk............',
      '........kxxkffffkxxk............',
      '.........kkkffffkkk.............',
      '.........kpxk..kpxk.............',
      '.........kpxk..kpxk.............',
      '.........kpxk..kpxk.............',
      '.........kxxk..kxxk.............',
      '..........kk....kk..............',
      '................................',
    ],
    skill: [
      '.u........kdk.....kdk........u..', // Spreads giant wings & ascends
      'umu......kmdk.....kmdk......umu.',
      'ulmu....kddlldk.kddlldk....ulmu.',
      'ulumk..kddlllldkddlllldk..kmluu.',
      '.ulumkkddffflldddffflldkkkmluu..',
      '..kkkkddfffeefddfffeefddkkkkk...',
      '.....kddffffhffdffffhffldk......',
      '......kddffhhffdffhhfldk........',
      '.......kdfffflddffffldk.........',
      '.......kkkfkkkkkkfkkk...........',
      '......kpxkfkxpkpxkfkxpk.........',
      '.....kpxffffffxpxffffffxpk......',
      '....kpxffffffffxpxffffffffxpk...',
      '...kpxxffhhffxxpxxffhhffxxpk....',
      '...kpxxfrrfxxpkpxxfrrfxxpk......',
      '....kpxxppxxpkkpxxppxxpk........',
      '.....kxxxxxxk...kxxxxxxk........',
      '.....kxxxxxxk...kxxxxxxk........',
      '....kpxxffffxpk.kpxxffffxpk.....',
      '...kpxxffffhhxpkpxxffffhhxpk....',
      '...kxxxffffhhxxpxxxxffffhhxxk...',
      '....kffffffffffk.kffffffffffk...',
      '....kffffffffffk.kffffffffffk...',
      '....kffffhfffffk.kffffhfffffk...',
      '....kpxkffffkpxk.kpxkffffkpxk...',
      '....kxxkffffkxxk.kxxkffffkxxk...',
      '.....kkkffffkkk...kkkffffkkk....',
      '.....kpxk..kpxk...kpxk..kpxk....',
      '.....kpxk..kpxk...kpxk..kpxk....',
      '.....kxxk..kxxk...kxxk..kxxk....',
      '......kk....kk.....kk....kk.....',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
    ],
    victory: [
      '..kdk.................kdk.......',
      '..kmdk...............kmdk.......',
      '...kmdk...kddlldk...kmdk........',
      '....kddk.kddlllldk.kddk.........',
      '......kkkddffflldkkk.....p......', // Floating wink & heart
      '.......kddfffeeflddk....pgp.....',
      '.......kddffffhffldk.....p......',
      '........kddffhhfldk.............',
      '.........kdffffldk..............',
      '.........kkkfkkk................',
      '........kpxkfkxpk...............',
      '.......kpxffffffxpk.............',
      '..u...kpxffffffffxpk...u........',
      '.umuk.kpxxffhhffxxpk.kumuk......',
      '.ulmuk.kpxxfrrfxxpk.kumlu.......',
      '..ulumk.kpxxppxxpk.kmluu........',
      '...ulumk.kxxxxxxk.kmluu.........',
      '....kkk..kxxxxxxk..kkk..........',
      '........kpxxffffxpk.............',
      '.......kpxxffffhhxpk............',
      '.......kpxxffffhhxpk...p........',
      '.......kxxxffffhhxxk..pyp.......', // Spade tail forming a heart
      '.......kxxxffffhhxxk.p...p......',
      '........kffffffffffk..p.p.......',
      '........kffffffffffk...p........',
      '........kffffhfffffk............',
      '........kpxkffffkpxk............',
      '........kxxkffffkxxk............',
      '........kxxkffffkxxk............',
      '.........kkkffffkkk.............',
      '.........kpxk..kpxk.............',
      '.........kpxk..kpxk.............',
      '.........kpxk..kpxk.............',
      '.........kxxk..kxxk.............',
      '..........kk....kk..............',
      '................................',
    ]
  },

  // 7. EVELYN — Moon Huntress
  {
    id: 'hero_evelyn_huntress',
    name: 'Evelyn',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [10, 16, 14, 255],      // Forest outline
      'g': [6, 95, 70, 255],       // Emerald forest green
      'l': [16, 185, 129, 255],    // Bright green braid
      'w': [167, 243, 208, 255],   // Mint highlight & feathers
      'n': [28, 25, 23, 255],      // Archer leather
      'f': [254, 243, 199, 255],   // Golden-fair skin
      'h': [253, 230, 138, 255],   // Skin shadow
      'e': [234, 179, 8, 255],     // Golden huntress eyes
      's': [226, 232, 240, 255],   // Silver crescent brooch & arrow
      'c': [103, 232, 249, 255],   // Moon starlight bow string
    },
    base: [
      '...........kllgwk...............', // Emerald braided hair with silver feathers
      '..........klllgwwk..............',
      '.........klllggwwk..............',
      '........klllgfllgk..............',
      '.......klllgffffgk..............',
      '.......kllgfeefhfk..............', // Golden sharp huntress eyes
      '.......kllgffffhfk..............',
      '........kllffffhfk..............',
      '.........klffffhfk..............',
      '.........kssfskfk...............', // Silver crescent brooch
      '........knnfknfnk...............', // Leather archer bustier
      '.......knnnffffnk...............', // Slender athletic curves
      '.......knnnffffnk....c..........', // Arched moonlight recurve bow
      '.......knnnnffnnk...sc..........',
      '........knnllnnk....sc..........', // Narrow cinched waist with green sash
      '.......knnlgllnnk...sc..........',
      '......knnnggggnnk...sc..........', // Belt & quiver strap
      '.....knngggggggnnk..sc..........', // Forest green hooded mantle draping
      '....knngggggggggnnk.sc..........',
      '...knngggggggggggnnkss..........', // Bow grip
      '...knngggfffffffggnks...........', // Muscular thighs in leather shorts
      '...knngggfffffffggnk.s..........',
      '...knngggfffffffggnk..s.........',
      '....kngggfffffffggnk...s........',
      '....kngggfffffffggnk...c........',
      '.....knggfffffffggnk...c........',
      '.....knggkkkkkkkggnk...c........', // Soft leather knee boots
      '.....knggknnnnkkggnk............',
      '......kngknnnnk.kgnk............',
      '......kngknnnnk.kgnk............',
      '......kngknnnnk.kgnk............',
      '......kngkssssk.kgnk............', // Silver boot spurs
      '......kngkssssk.kgnk............',
      '......kkkknnnkk.kkkk............',
      '.........kkkk...................',
      '................................',
    ],
    attack: [
      '...........kllgwk...............',
      '..........klllgwwk..............',
      '.........klllggwwk..............',
      '........klllgfllgk..............',
      '.......klllgffffgk..............',
      '.......kllgfeefhfk..............',
      '.......kllgffffhfk..............',
      '........kllffffhfk..............',
      '.........klffffhfk..............',
      '.........kssfskfk...............',
      '........knnfknfnk...............',
      '.......knnnffffnk...c...........',
      '.......knnnffffnk..scc..........', // Drawing glowing moonlight arrow!
      '.......knnnnffnnk.scccssssssssss', // Loosing piercing starlight shot!
      '........knnllnnk..scccssssssssss',
      '.......knnlgllnnk..scc..........',
      '......knnnggggnnk...c...........',
      '.....knngggggggnnk..............',
      '....knngggggggggnnk.............',
      '...knngggggggggggnnk............',
      '...knngggfffffffggnk............',
      '...knngggfffffffggnk............',
      '...knngggfffffffggnk............',
      '....kngggfffffffggnk............',
      '....kngggfffffffggnk............',
      '.....knggfffffffggnk............',
      '.....knggkkkkkkkggnk............',
      '.....knggknnnnkkggnk............',
      '......kngknnnnk.kgnk............',
      '......kngknnnnk.kgnk............',
      '......kngknnnnk.kgnk............',
      '......kngkssssk.kgnk............',
      '......kngkssssk.kgnk............',
      '......kkkknnnkk.kkkk............',
      '.........kkkk...................',
      '................................',
    ],
    skill: [
      '....c......kllgwk......c........', // Barrage of three moonlight arrows
      '...sc.....klllgwwk.....sc.......',
      '..scc....klllggwwk....scc.......',
      '..scc...klllgfllgk....scc.......',
      '...c...klllgffffgk.....c........',
      '.......kllgfeefhfk..............',
      '.......kllgffffhfk..............',
      '........kllffffhfk..............',
      '.........klffffhfk..............',
      '..s......kssfskfk......s........',
      '.sc.....knnfknfnk.....sc........',
      'scc....knnnffffnk....scc........',
      '.sc....knnnffffnk....sc.........',
      '..c....knnnnffnnk.....c.........',
      '........knnllnnk................',
      '.......knnlgllnnk...............',
      '......knnnggggnnk...............',
      '.....knngggggggnnk..............',
      '....knngggggggggnnk.............',
      '...knngggggggggggnnk............',
      '...knngggfffffffggnk............',
      '...knngggfffffffggnk............',
      '...knngggfffffffggnk............',
      '....kngggfffffffggnk............',
      '....kngggfffffffggnk............',
      '.....knggfffffffggnk............',
      '.....knggkkkkkkkggnk............',
      '.....knggknnnnkkggnk............',
      '......kngknnnnk.kgnk............',
      '......kngknnnnk.kgnk............',
      '......kngknnnnk.kgnk............',
      '......kngkssssk.kgnk............',
      '......kngkssssk.kgnk............',
      '......kkkknnnkk.kkkk............',
      '.........kkkk...................',
      '................................',
    ],
    victory: [
      '...........kllgwk...............',
      '..........klllgwwk..............',
      '.........klllggwwk..............',
      '........klllgfllgk..............',
      '.......klllgffffgk..............',
      '.......kllgfeefhfk..............',
      '.......kllgffffhfk..............',
      '........kllffffhfk..............',
      '.........klffffhfk..............',
      '.........kssfskfk...............',
      '........knnfknfnk...............',
      '.......knnnffffnk...............',
      '.......knnnffffnk...............',
      '.......knnnnffnnk...............',
      '........knnllnnk....c...........', // Bow held vertically at rest
      '.......knnlgllnnk..sc...........',
      '......knnnggggnnk..sc...........',
      '.....knngggggggnnk.sc...........',
      '....knngggggggggnnksc...........',
      '...knngggggggggggnnks...........',
      '...knngggfffffffggnk............',
      '...knngggfffffffggnk............',
      '...knngggfffffffggnk............',
      '....kngggfffffffggnk............',
      '....kngggfffffffggnk............',
      '.....knggfffffffggnk............',
      '.....knggkkkkkkkggnk............',
      '.....knggknnnnkkggnk............',
      '......kngknnnnk.kgnk............',
      '......kngknnnnk.kgnk............',
      '......kngknnnnk.kgnk............',
      '......kngkssssk.kgnk............',
      '......kngkssssk.kgnk............',
      '......kkkknnnkk.kkkk............',
      '.........kkkk...................',
      '................................',
    ]
  },

  // 8. CELESTIA — Frost Empress
  {
    id: 'hero_celestia_empress',
    name: 'Celestia',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [10, 18, 28, 255],      // Ice outline
      'w': [240, 253, 250, 255],  // Floor-length icy-cyan white hair
      'c': [186, 230, 253, 255],  // Cyan midtone & frost gown
      'l': [56, 189, 248, 255],   // Crystal sapphire blue
      'd': [2, 132, 199, 255],    // Deep frost shadow
      'f': [248, 250, 252, 255],  // Snow-white pale skin
      'h': [226, 232, 240, 255],  // Skin shade
      'e': [14, 165, 233, 255],   // Glowing glacial eyes
      'g': [255, 255, 255, 255],  // Glacial diamond sparkles
    },
    base: [
      '............kgggkk..............', // Shimmering diamond tiara
      '...........kglclgkk.............',
      '..........kwwcwdwwk...g.........', // Long flowing icy hair & frost diamond
      '.........kwwcwddwwk..glg........',
      '........kwwccddcdwwk..g.........',
      '.......kwwccffffcdwwk...........',
      '.......kwwcffeefcdwwk...........', // Ice-blue glowing eyes
      '.......kwwffffhfcdwwk...........', // Regal imperial visage
      '........kwwfffhcdwwk............',
      '.........kwwfffcdwk.............',
      '.........kllkfklkk..............', // Crystalline off-the-shoulder collar
      '........kllcffffllk.............', // Bustline & hourglass corsetry
      '.......kllccffffllck............',
      '.......klcccfhffccck....l.......', // Floating Glacial Scepter
      '.......kdcclfflccddk...lcl......',
      '........kdclfflcddk...lccl......', // Slender waist
      '.......kdcccllccddk....s........',
      '......kdcccllllccddk...s........', // Ice crystal hip brocade
      '.....kdccccllllcccddk..s........',
      '....kdcccccllllccccddk..........', // Flowing sheer frosted gown
      '...kdcccccffffffccccddk.........', // High slit revealing porcelain leg
      '...kdcccccffffffccccddk.........',
      '...kdcccccffffffccccddk.........',
      '....kdccccffffhhcccddk..........',
      '....kdccccffffhhcccddk..........',
      '.....kdcccffffhhccddk...........',
      '.....kdcccllllccddk.............', // Crystal garter
      '......kdclkkkklcddk.............', // Frost-heeled glass slippers
      '......kdclkkkklcddk.............',
      '.......kddkk..kkddk.............',
      '.......kddkk..kkddk.............',
      '.......kddlk..klddk.............',
      '.......kddlk..klddk.............',
      '........kkkk..kkkk..............',
      '................................',
      '................................',
    ],
    attack: [
      '............kgggkk..............',
      '...........kglclgkk.............',
      '..........kwwcwdwwk.............',
      '.........kwwcwddwwk.............',
      '........kwwccddcdwwk............',
      '.......kwwccffffcdwwk...........',
      '.......kwwcffeefcdwwk...........',
      '.......kwwffffhfcdwwk...........',
      '........kwwfffhcdwwk............',
      '.........kwwfffcdwk.............',
      '.........kllkfklkk..............',
      '........kllcffffllk...l.........',
      '.......kllccffffllck.lcl........',
      '.......klcccfhffccckglclg.......',
      '.......kdcclfflccddkglclglllllll', // Wave scepter, firing glacial icicles!
      '........kdclfflcddk..lcl.ccccccc', // Freezing wave beam!
      '.......kdcccllccddk...l..ggggggg',
      '......kdcccllllccddk............',
      '.....kdccccllllcccddk...........',
      '....kdcccccllllccccddk..........',
      '...kdcccccffffffccccddk.........',
      '...kdcccccffffffccccddk.........',
      '...kdcccccffffffccccddk.........',
      '....kdccccffffhhcccddk..........',
      '....kdccccffffhhcccddk..........',
      '.....kdcccffffhhccddk...........',
      '.....kdcccllllccddk.............',
      '......kdclkkkklcddk.............',
      '......kdclkkkklcddk.............',
      '.......kddkk..kkddk.............',
      '.......kddkk..kkddk.............',
      '.......kddlk..klddk.............',
      '.......kddlk..klddk.............',
      '........kkkk..kkkk..............',
      '................................',
      '................................',
    ],
    skill: [
      '....g.......kgggkk.......g......', // Summoning colossal blizzard storm
      '..glclg....kglclgkk....glclg....',
      '.glclclg..kwwcwdwwk..glclclg....',
      '..glclg..kwwcwddwwk...glclg.....',
      '....g...kwwccddcdwwk....g.......',
      '.......kwwccffffcdwwk...........',
      '.......kwwcffeefcdwwk...........',
      '.......kwwffffhfcdwwk...........',
      '........kwwfffhcdwwk............',
      '.........kwwfffcdwk.............',
      '..l......kllkfklkk......l.......', // Scepter raised with both hands
      '.lcl....kllcffffllk....lcl......',
      '.lccl..kllccffffllck..lccl......',
      '..s....klcccfhffccck...s........',
      '.......kdcclfflccddk............',
      '........kdclfflcddk.............',
      '.......kdcccllccddk.............',
      '......kdcccllllccddk............',
      '.....kdccccllllcccddk...........',
      '....kdcccccllllccccddk..........',
      '...kdcccccffffffccccddk.........',
      '...kdcccccffffffccccddk.........',
      '...kdcccccffffffccccddk.........',
      '....kdccccffffhhcccddk..........',
      '....kdccccffffhhcccddk..........',
      '.....kdcccffffhhccddk...........',
      '.....kdcccllllccddk.............',
      '......kdclkkkklcddk.............',
      '......kdclkkkklcddk.............',
      '.......kddkk..kkddk.............',
      '.......kddkk..kkddk.............',
      '.......kddlk..klddk.............',
      '.......kddlk..klddk.............',
      '........kkkk..kkkk..............',
      '................................',
      '................................',
    ],
    victory: [
      '............kgggkk..............',
      '...........kglclgkk.............',
      '..........kwwcwdwwk.....g.......', // Floating snowflakes & imperial grace
      '.........kwwcwddwwk....glg......',
      '........kwwccddcdwwk....g.......',
      '.......kwwccffffcdwwk...........',
      '.......kwwcffeefcdwwk...........',
      '.......kwwffffhfcdwwk...........',
      '........kwwfffhcdwwk............',
      '.........kwwfffcdwk.............',
      '.........kllkfklkk..............',
      '........kllcffffllk.............',
      '.......kllccffffllck............',
      '.......klcccfhffccck............',
      '.......kdcclfflccddk............',
      '........kdclfflcddk.............',
      '.......kdcccllccddk....l........', // Scepter held at rest
      '......kdcccllllccddk..lcl.......',
      '.....kdccccllllcccddk.lccl......',
      '....kdcccccllllccccddks.........',
      '...kdcccccffffffccccddks........',
      '...kdcccccffffffccccddks........',
      '...kdcccccffffffccccddk.........',
      '....kdccccffffhhcccddk..........',
      '....kdccccffffhhcccddk..........',
      '.....kdcccffffhhccddk...........',
      '.....kdcccllllccddk.............',
      '......kdclkkkklcddk.............',
      '......kdclkkkklcddk.............',
      '.......kddkk..kkddk.............',
      '.......kddkk..kkddk.............',
      '.......kddlk..klddk.............',
      '.......kddlk..klddk.............',
      '........kkkk..kkkk..............',
      '................................',
      '................................',
    ]
  },

  // 9. AKASHA — Demon Berserker
  {
    id: 'hero_akasha_berserker',
    name: 'Akasha',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [20, 8, 8, 255],       // Fiery dark outline
      'x': [127, 29, 29, 255],    // Demon horn dark crimson
      'r': [239, 68, 68, 255],    // Wild fiery crimson mane
      'p': [248, 113, 113, 255],  // Hair highlight
      'f': [254, 240, 138, 255],  // Combat-toned sun-kissed skin
      'h': [245, 158, 11, 255],   // Muscular shadow
      'e': [251, 191, 36, 255],   // Fierce golden demon eyes
      'n': [51, 65, 85, 255],     // Spiked iron barbarian armor
      's': [148, 163, 184, 255],  // Jagged cleaver blade
      'g': [234, 88, 12, 255],    // Hellfire flames
    },
    base: [
      '..kxk.................kxk.......', // Crimson horns curling backward
      '..kxxk...............kxxk.......',
      '..krxxk...krrrrk....krxxk.......', // Wild spiked fiery crimson hair
      '..krrrkk.krrrpprk..kkrrrk.......',
      '..krrrrkkrffffpprkkrrrrrk.......',
      '...krrrkkrffeefprkkrrrrk........', // Golden demon eyes & fierce smirk
      '...krrrrkffffhffffkrrrrk........',
      '....krrrkffhhhhfffkrrrk.........',
      '.....krrffffhhhhffkrrk..........',
      '.....krrffffhhhhffkrrk..........',
      '......knnkfkkfkkfnk.............', // Spiked iron choker & pauldrons
      '.....knnnkffffffknnnk...........', // Muscular athletic halter bra
      '....knnnkffffffffknnnk..s.......', // Massive jagged cleaver greatsword
      '....knk.kffffffffk.knk.ss.......',
      '........kffhhhhffk.....ss.......', // Sculpted midriff & athletic abs
      '........kffhhhhffk....ssg.......', // Hellfire smoke rising from blade
      '........kffhhhhffk....ssg.......',
      '.......knnnggggnnnk...sss.......', // Spiked skull belt & chainmail
      '......knnnnggggnnnnk..sss.......',
      '.....knnnffffffffnnnk.sss.......', // Toned muscular thighs
      '.....knnnffffffffnnnk.sss.......',
      '.....knnnffffffffnnnk.ksk.......', // Heavy crossguard
      '......knnffffffffnnk..knk.......', // Cleaver handle
      '......knnffffffffnnk............',
      '......knnffffffffnnk............',
      '......knnkkkkkkkknnk............', // Spiked knee armor
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............', // Fur-lined heavy iron boots
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......kkkk....kkkk..............',
      '................................',
      '................................',
    ],
    attack: [
      '..kxk.................kxk.......',
      '..kxxk...............kxxk.......',
      '..krxxk...krrrrk....krxxk.......',
      '..krrrkk.krrrpprk..kkrrrk.......',
      '..krrrrkkrffffpprkkrrrrrk.......',
      '...krrrkkrffeefprkkrrrrk........',
      '...krrrrkffffhffffkrrrrk........',
      '....krrrkffhhhhfffkrrrk.........',
      '.....krrffffhhhhffkrrk..........',
      '.....krrffffhhhhffkrrk..........',
      '......knnkfkkfkkfnk.............',
      '.....knnnkffffffknnnk.s.........',
      '....knnnkffffffffknnnkss........',
      '....knk.kffffffffk.knkss........',
      '........kffhhhhffk...ssgssssssss', // Savage overhead cleave slam!
      '........kffhhhhffk...ssgssssssss', // Hellfire shockwave crater!
      '........kffhhhhffk...sssgggggggg',
      '.......knnnggggnnnk..sssgggggggg',
      '......knnnnggggnnnnk.kskssssssss',
      '.....knnnffffffffnnnknk.........',
      '.....knnnffffffffnnnk...........',
      '.....knnnffffffffnnnk...........',
      '......knnffffffffnnk............',
      '......knnffffffffnnk............',
      '......knnffffffffnnk............',
      '......knnkkkkkkkknnk............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......kkkk....kkkk..............',
      '................................',
      '................................',
    ],
    skill: [
      '..g..kxk.............kxk..g.....', // Berserker fury aura eruption
      '.gxg.kxxk...........kxxk.gxg....',
      'grxxk.krrrrk.krrrrk.krxxkgrxxg..',
      '.grrk.krrrpprkrrpprk.krrk.grg...',
      '..grk.rffffppffffppr.krk..g.....',
      '....k.rffeef..ffeefp.k..........',
      '......ffffhf..ffffhf............',
      '......ffhhhh..ffhhhh............',
      '......ffffhh..ffffhh............',
      '..s...ffffhh..ffffhh...s........', // Twin cleaver roar pose
      '.ss...knnkfkkfkkfnk....ss.......',
      '.ss..knnnkffffffknnnk..ss.......',
      'ssg.knnnkffffffffknnnk.ssg......',
      'ssg.knk.kffffffffk.knk.ssg......',
      '.s......kffhhhhffk......s.......',
      '........kffhhhhffk..............',
      '........kffhhhhffk..............',
      '.......knnnggggnnnk.............',
      '......knnnnggggnnnnk............',
      '.....knnnffffffffnnnk...........',
      '.....knnnffffffffnnnk...........',
      '.....knnnffffffffnnnk...........',
      '......knnffffffffnnk............',
      '......knnffffffffnnk............',
      '......knnffffffffnnk............',
      '......knnkkkkkkkknnk............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......kkkk....kkkk..............',
      '................................',
      '................................',
    ],
    victory: [
      '..kxk.................kxk.......',
      '..kxxk...............kxxk.......',
      '..krxxk...krrrrk....krxxk.......',
      '..krrrkk.krrrpprk..kkrrrk.......',
      '..krrrrkkrffffpprkkrrrrrk.......',
      '...krrrkkrffeefprkkrrrrk........',
      '...krrrrkffffhffffkrrrrk........',
      '....krrrkffhhhhfffkrrrk.........',
      '.....krrffffhhhhffkrrk..........',
      '.....krrffffhhhhffkrrk..........',
      '......knnkfkkfkkfnk.............',
      '.....knnnkffffffknnnk...........',
      '....knnnkffffffffknnnk..........',
      '....knk.kffffffffk.knk..........',
      '........kffhhhhffk...s..........', // Rest cleaver on shoulder triumphantly
      '........kffhhhhffk..ss..........',
      '........kffhhhhffk.sss..........',
      '.......knnnggggnnnksss..........',
      '......knnnnggggnnnksss..........',
      '.....knnnffffffffnksk...........',
      '.....knnnffffffffnnk............',
      '.....knnnffffffffnnk............',
      '......knnffffffffnnk............',
      '......knnffffffffnnk............',
      '......knnffffffffnnk............',
      '......knnkkkkkkkknnk............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......knnnssssnnnk..............',
      '......kkkk....kkkk..............',
      '................................',
      '................................',
    ]
  },

  // 10. ISABELLA — Fallen Nun
  {
    id: 'hero_isabella_nun',
    name: 'Isabella',
    scale: 1.85,
    palette: {
      '.': [0, 0, 0, 0],
      'k': [9, 9, 11, 255],        // Jet black habit outline
      'q': [39, 39, 42, 255],     // Habit dark cloth
      'w': [255, 255, 255, 255],  // Stark white habit veil & collar
      'd': [24, 24, 27, 255],     // Raven hair
      'm': [63, 63, 70, 255],     // Hair highlight
      'f': [250, 250, 249, 255],  // Ethereal pale ivory skin
      'h': [231, 229, 228, 255],  // Skin shade
      'e': [192, 132, 252, 255],  // Sorrowful misty-violet eyes
      's': [209, 213, 219, 255],  // Inverted silver cross & censer chain
      'p': [232, 121, 249, 255],  // Violet holy-demonic incense smoke
      'g': [245, 196, 80, 255],   // Gold habit trim & cross details
    },
    base: [
      '...........kwwwk................', // White nun habit crown
      '..........kwwwwwk...............',
      '.........kwwddwwk...............', // Jet black bangs peeking beneath veil
      '........kwwddddwwk..............',
      '.......kwwkdffdkwwk.............',
      '.......kqqkfeefkqqk.............', // Sorrowful misty-violet eyes
      '.......kqqkffffkqqk.............', // Pure ivory complexion
      '........kqkffffkqk..............',
      '.........kqffffqk...............',
      '........kwwkffkwwk..............', // Stark white priestess collar
      '.......kqqwkffkwqqk.............',
      '......kqqqwffffwqqqk............', // Low neckline with silver inverted cross
      '......kqqqqfsffqqqqk.p..........', // Floating violet demonic incense smoke
      '......kqqqqfsffqqqqk.sp.........',
      '.......kqqqssffqqqqk.sp.........',
      '........kqqsqqsqqk..ksk.........', // Ornate silver censer swinging on chain
      '.......kqqqsqqsqqqk.kpk.........',
      '......kqqqqssssqqqqk.k..........', // Narrow cinched habit waist & silver rosary
      '.....kqqqqqqqqqqqqqqk...........',
      '....kqqqqqqqqqqqqqqqqk..........', // Cascading black habit skirt
      '...kqqqqqqffffffqqqqqqk.........', // Deep side split showing pale gartered leg
      '...kqqqqqqffffffqqqqqqk.........',
      '...kqqqqqqffffffqqqqqqk.........',
      '....kqqqqqffffffqqqqqk..........',
      '....kqqqqqffffhhqqqqqk..........',
      '.....kqqqqffffhhqqqqk...........',
      '.....kqqqqffkkffqqqqk...........', // Black lace garter strap
      '......kqqqffkkffqqqk............',
      '......kqqqkkkkkkqqqk............', // Pointed black leather heeled boots
      '......kqqqkkkkkkqqqk............',
      '.......kqqkk..kkqqk.............',
      '.......kqqkk..kkqqk.............',
      '.......kqqsk..ksqqk.............', // Silver boot buckles
      '.......kqqsk..ksqqk.............',
      '........kkkk..kkkk..............',
      '................................',
    ],
    attack: [
      '...........kwwwk................',
      '..........kwwwwwk...............',
      '.........kwwddwwk...............',
      '........kwwddddwwk..............',
      '.......kwwkdffdkwwk.............',
      '.......kqqkfeefkqqk.............',
      '.......kqqkffffkqqk.............',
      '........kqkffffkqk..............',
      '.........kqffffqk...............',
      '........kwwkffkwwk..............',
      '.......kqqwkffkwqqk.............',
      '......kqqqwffffwqqqk.p..........',
      '......kqqqqfsffqqqqk.sp.........',
      '......kqqqqfsffqqqqk.spp........',
      '.......kqqqssffqqqqk..sp........',
      '........kqqsqqsqqk....ksk.......',
      '.......kqqqsqqsqqqk...kpk.pppppp', // Swings censer forward,
      '......kqqqqssssqqqqk...k.ppppppp', // Spraying searing violet holy incense flame!
      '.....kqqqqqqqqqqqqqqk....ppppppp',
      '....kqqqqqqqqqqqqqqqqk..........',
      '...kqqqqqqffffffqqqqqqk.........',
      '...kqqqqqqffffffqqqqqqk.........',
      '...kqqqqqqffffffqqqqqqk.........',
      '....kqqqqqffffffqqqqqk..........',
      '....kqqqqqffffhhqqqqqk..........',
      '.....kqqqqffffhhqqqqk...........',
      '.....kqqqqffkkffqqqqk...........',
      '......kqqqffkkffqqqk............',
      '......kqqqkkkkkkqqqk............',
      '......kqqqkkkkkkqqqk............',
      '.......kqqkk..kkqqk.............',
      '.......kqqkk..kkqqk.............',
      '.......kqqsk..ksqqk.............',
      '.......kqqsk..ksqqk.............',
      '........kkkk..kkkk..............',
      '................................',
    ],
    skill: [
      '....p......kwwwk......p.........', // Dark halo & violet prayer glyphs
      '...psp....kwwwwwk....psp........',
      '..pspsp..kwwddwwk...pspsp.......',
      '...psp..kwwddddwwk...psp........',
      '....p..kwwkdffdkwwk...p.........',
      '.......kqqkfeefkqqk.............',
      '.......kqqkffffkqqk.............',
      '........kqkffffkqk..............',
      '.........kqffffqk...............',
      '..s.....kwwkffkwwk.....s........', // Clasping hands in demonic prayer
      '.sps...kqqwkffkwqqk...sps.......',
      '..s...kqqqwffffwqqqk...s........',
      '......kqqqqfsffqqqqk............',
      '......kqqqqfsffqqqqk............',
      '.......kqqqssffqqqqk............',
      '........kqqsqqsqqk..............',
      '.......kqqqsqqsqqqk.............',
      '......kqqqqssssqqqqk............',
      '.....kqqqqqqqqqqqqqqk...........',
      '....kqqqqqqqqqqqqqqqqk..........',
      '...kqqqqqqffffffqqqqqqk.........',
      '...kqqqqqqffffffqqqqqqk.........',
      '...kqqqqqqffffffqqqqqqk.........',
      '....kqqqqqffffffqqqqqk..........',
      '....kqqqqqffffhhqqqqqk..........',
      '.....kqqqqffffhhqqqqk...........',
      '.....kqqqqffkkffqqqqk...........',
      '......kqqqffkkffqqqk............',
      '......kqqqkkkkkkqqqk............',
      '......kqqqkkkkkkqqqk............',
      '.......kqqkk..kkqqk.............',
      '.......kqqkk..kkqqk.............',
      '.......kqqsk..ksqqk.............',
      '.......kqqsk..ksqqk.............',
      '........kkkk..kkkk..............',
      '................................',
    ],
    victory: [
      '...........kwwwk................',
      '..........kwwwwwk...............',
      '.........kwwddwwk...............',
      '........kwwddddwwk..............',
      '.......kwwkdffdkwwk.....p.......', // Gentle sorrowful victory smile
      '.......kqqkfeefkqqk....psp......',
      '.......kqqkffffkqqk.....p.......',
      '........kqkffffkqk..............',
      '.........kqffffqk...............',
      '........kwwkffkwwk..............',
      '.......kqqwkffkwqqk.............',
      '......kqqqwffffwqqqk............',
      '......kqqqqfsffqqqqk............',
      '......kqqqqfsffqqqqk............',
      '.......kqqqssffqqqqk............',
      '........kqqsqqsqqk..............',
      '.......kqqqsqqsqqqk..p..........',
      '......kqqqqssssqqqqk.sp.........', // Censer held close in prayer
      '.....kqqqqqqqqqqqqqqkksk........',
      '....kqqqqqqqqqqqqqqqqk..........',
      '...kqqqqqqffffffqqqqqqk.........',
      '...kqqqqqqffffffqqqqqqk.........',
      '...kqqqqqqffffffqqqqqqk.........',
      '....kqqqqqffffffqqqqqk..........',
      '....kqqqqqffffhhqqqqqk..........',
      '.....kqqqqffffhhqqqqk...........',
      '.....kqqqqffkkffqqqqk...........',
      '......kqqqffkkffqqqk............',
      '......kqqqkkkkkkqqqk............',
      '......kqqqkkkkkkqqqk............',
      '.......kqqkk..kkqqk.............',
      '.......kqqkk..kkqqk.............',
      '.......kqqsk..ksqqk.............',
      '.......kqqsk..ksqqk.............',
      '........kkkk..kkkk..............',
      '................................',
    ]
  }
];

// ---------------------------------------------------------------------------
// GENERATION LOOP
// ---------------------------------------------------------------------------

for (const hero of HEROES_DATA) {
  const idle0 = normalize(hero.base, FW, FH);
  const idle1 = shift(idle0, 0, 1, FW, FH);
  const idle2 = shift(idle0, 0, -1, FW, FH);

  const walk0 = shift(idle0, 1, 0, FW, FH);
  const walk1 = shift(idle0, -1, 0, FW, FH);

  const atk0 = normalize(hero.attack, FW, FH);
  const skill0 = normalize(hero.skill, FW, FH);
  const hurt0 = shift(idle0, -2, 0, FW, FH);
  const death0 = shift(idle0, 0, 4, FW, FH);
  const victory0 = normalize(hero.victory, FW, FH);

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
        const [r, g, b, a] = hero.palette[ch] || [0, 0, 0, 0];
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

  // High-detail 64x72 Pixel-Art Character Portrait (2x scaled from idle frame)
  const PORTRAIT_SCALE = 2;
  const PORTRAIT_WIDTH = FW * PORTRAIT_SCALE; // 64
  const PORTRAIT_HEIGHT = FH * PORTRAIT_SCALE; // 72

  const portraitRgba = Buffer.alloc(PORTRAIT_WIDTH * PORTRAIT_HEIGHT * 4);
  for (let y = 0; y < FH; y++) {
    const row = idle0[y];
    for (let x = 0; x < FW; x++) {
      const ch = row[x] || '.';
      const [r, g, b, a] = hero.palette[ch] || [0, 0, 0, 0];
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

  // Write files
  const outDir = path.resolve('public/assets/characters', hero.id);
  fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(path.join(outDir, 'spritesheet.png'), sheetPng);
  fs.writeFileSync(path.join(outDir, 'portrait.png'), portraitPng);

  const manifest = {
    id: hero.id,
    name: hero.name,
    category: 'hero',
    format: 'spritesheet',
    spriteSheet: `/assets/characters/${hero.id}/spritesheet.png`,
    portrait: `/assets/characters/${hero.id}/portrait.png`,
    frameWidth: FW,
    frameHeight: FH,
    margin: 0,
    spacing: 0,
    scale: hero.scale,
    originX: 0.5,
    originY: 1,
    totalFrames: TOTAL_FRAMES,
    sheetWidth: SHEET_WIDTH,
    sheetHeight: SHEET_HEIGHT,
    temporary: false,
    license: `Original IvyAdventure female heroine - ${hero.name}`,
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

  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Generated assets for ${hero.name} (${hero.id})`);
}

console.log('Successfully generated all 10 female hero assets!');

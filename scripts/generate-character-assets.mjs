/**
 * One-shot pure-Node PNG generator (uses only built-in node:fs, node:path, node:zlib).
 * Generates transparent-background pixel-art spritesheet.png, portrait.png, and manifest.json
 * under public/assets/characters/{characterId}/ with intentionally varied dimensions,
 * frame counts, margins, and spacing so Stage 03 can be tested end-to-end.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PALETTE = {
  '.': [0, 0, 0, 0],
  k: [9, 6, 18, 255],
  d: [27, 20, 44, 255],
  m: [47, 34, 80, 255],
  s: [76, 58, 120, 255],
  l: [155, 140, 196, 255],
  w: [245, 239, 250, 255],
  p: [244, 114, 182, 255],
  r: [225, 29, 107, 255],
  x: [136, 19, 55, 255],
  v: [155, 93, 229, 255],
  u: [109, 40, 217, 255],
  c: [56, 189, 248, 255],
  b: [2, 132, 199, 255],
  e: [165, 243, 252, 255],
  f: [248, 228, 220, 255],
  h: [217, 181, 172, 255],
  g: [245, 196, 81, 255],
  t: [192, 132, 252, 255],
  n: [71, 85, 105, 255],
  o: [203, 213, 225, 255],
  q: [30, 27, 46, 255],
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
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function normalize(rows, w, h) {
  const out = [];
  for (let y = 0; y < h; y++) {
    const r = rows[y] ?? '';
    out.push(r.length < w ? r.padEnd(w, '.') : r.slice(0, w));
  }
  return out;
}

function shiftRows(rows, dx, dy, w, h) {
  const empty = '.'.repeat(w);
  const out = [];
  for (let y = 0; y < h; y++) {
    const sy = y - dy;
    if (sy < 0 || sy >= h) { out.push(empty); continue; }
    let row = rows[sy];
    if (dx > 0) row = '.'.repeat(dx) + row.slice(0, w - dx);
    else if (dx < 0) row = row.slice(-dx) + '.'.repeat(-dx);
    out.push(row.slice(0, w).padEnd(w, '.'));
  }
  return out;
}

function tintOverlay(rows, accentChar, w, h) {
  const out = rows.map((r) => r.split(''));
  // Add crisp spark pixels around silhouette for skill / victory frames
  const sparks = [
    [2, 2], [w - 3, 3], [1, Math.floor(h / 2)], [w - 2, Math.floor(h / 2) - 2],
    [Math.floor(w / 2), 1], [Math.floor(w / 2) + 2, 2],
  ];
  for (const [x, y] of sparks) {
    if (y >= 0 && y < h && x >= 0 && x < w && out[y][x] === '.') {
      out[y][x] = accentChar;
    }
  }
  return out.map((r) => r.join(''));
}

function makeWalkFrame(rows, w, h, step) {
  const norm = normalize(rows, w, h);
  return norm.map((row, y) => {
    if (y < h - 6) return row;
    const dx = (y % 2 === 0 ? 1 : -1) * step;
    if (dx > 0) return '.'.repeat(dx) + row.slice(0, w - dx);
    if (dx < 0) return row.slice(-dx) + '.'.repeat(-dx);
    return row;
  });
}

function makeDeathFrame(rows, w, h) {
  const norm = normalize(rows, w, h);
  const kept = [];
  for (let y = 0; y < h; y += 2) {
    kept.push(norm[y].replace(/[fhwepcrt]/g, 'm'));
  }
  const padTop = Math.max(0, h - kept.length);
  return [...Array(padTop).fill('.'.repeat(w)), ...kept].slice(0, h);
}

function drawFramesToPng(frames, fw, fh, margin = 0, spacing = 0) {
  const sheetW = margin * 2 + frames.length * fw + Math.max(0, frames.length - 1) * spacing;
  const sheetH = margin * 2 + fh;
  const buf = Buffer.alloc(sheetW * sheetH * 4);
  frames.forEach((frame, idx) => {
    const ox = margin + idx * (fw + spacing);
    const norm = normalize(frame, fw, fh);
    for (let y = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++) {
        const ch = norm[y][x];
        const col = PALETTE[ch] ?? PALETTE['.'];
        if (col[3] === 0) continue;
        const p = ((margin + y) * sheetW + (ox + x)) * 4;
        buf[p] = col[0];
        buf[p + 1] = col[1];
        buf[p + 2] = col[2];
        buf[p + 3] = col[3];
      }
    }
  });
  return { width: sheetW, height: sheetH, buffer: encodePNG(sheetW, sheetH, buf) };
}

function drawPortraitPng(frame, fw, fh, scale = 3) {
  const pw = fw * scale;
  const ph = fh * scale;
  const buf = Buffer.alloc(pw * ph * 4);
  // Subtle dark gothic gradient backdrop inside portrait
  for (let y = 0; y < ph; y++) {
    const t = y / ph;
    for (let x = 0; x < pw; x++) {
      const p = (y * pw + x) * 4;
      buf[p] = Math.round(14 + t * 24);
      buf[p + 1] = Math.round(9 + t * 10);
      buf[p + 2] = Math.round(30 + t * 32);
      buf[p + 3] = 255;
    }
  }
  const norm = normalize(frame, fw, fh);
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      const col = PALETTE[norm[y][x]] ?? PALETTE['.'];
      if (col[3] === 0) continue;
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const p = ((y * scale + sy) * pw + (x * scale + sx)) * 4;
          buf[p] = col[0];
          buf[p + 1] = col[1];
          buf[p + 2] = col[2];
          buf[p + 3] = col[3];
        }
      }
    }
  }
  return encodePNG(pw, ph, buf);
}

// ---------------------------------------------------------------------------
// Character Pixel Art Templates
// ---------------------------------------------------------------------------
const LYRA_BASE = [
  '...........kkk..........',
  '.........kkpppkk........',
  '........kppprrppk.......',
  '.......kpprrrrrrpk......',
  '......kppkfffkrrpk...k..',
  '......kpkkfwfkkrrk..kpk.',
  '.....kprkfhffhkrrk.kprk.',
  '.....kprkkfffkkrpk.kprk.',
  '......kppkkggkkpk.kprk..',
  '.....kkddmmrrddkk.kprk..',
  '....kddmmrrggrrmkkprk...',
  '...kdmmdmrrpprrmdkprk...',
  '...kdmkdrrrrrrrdmkwk....',
  '...kdk.kddggrddk.kwk....',
  '....k..kmmddmmmk.kgk....',
  '.......krrddddrk..k.....',
  '......krrxdddxrrk.......',
  '......kxrkdmdkrxk.......',
  '.......kk.kdk.kk........',
  '..........kdk...........',
  '.........kdmk...........',
  '.........kddk...........',
  '.........kmmk...........',
  '.........kssk...........',
  '........kddmdk..........',
  '........kk..kk..........',
];

const LYRA_ATK = [
  '...........kkk..........',
  '.........kkpppkk........',
  '........kppprrppk.......',
  '.......kpprrrrrrpk......',
  '......kppkfffkrrpk......',
  '......kpkkfwfkkrrk......',
  '.....kprkfhffhkrrk......',
  '.....kprkkfffkkrpk......',
  '......kppkkggkkpk.......',
  '.....kkddmmrrddkk.......',
  '....kddmmrrggrrmkkkkkkk.',
  '...kdmmdmrrpprrmggwppprk',
  '...kdmkdrrrrrrrdggwppprk',
  '....k..kddggrddkkkkkkkk.',
  '.......kmmddmmmk........',
  '......krrddddrrk........',
  '.....kxrrxddxrrxk.......',
  '......kkk.kdk.kk........',
  '..........kdmk..........',
  '.........kddk...........',
  '.........kddk...........',
  '.........kmmk...........',
  '........kssksk..........',
  '........kddmdk..........',
  '.......kdd..kdk.........',
  '.......kk....kk.........',
];

const KAEL_BASE = [
  '............kkkk............',
  '..........kkssllkk..........',
  '.........kssddddssk....k....',
  '........ksddvvvvddsk..ktk...',
  '........ksdkkwwkkdsk..kvk...',
  '........kddkddddkddk.kvk....',
  '.........kkssmmsskk..klk....',
  '......kkkkdmmssmmddk.klk....',
  '.....kqqqddmmvvmmddsklvk....',
  '....kqqqddmmvvvvmmdsklk.....',
  '....kqqkddmmdssdmmdsklk.....',
  '....kqqk.kmmddddmmk.klk.....',
  '.....kk..kssddmmssk..k......',
  '.........kddvvvdddk.........',
  '........kqqdvvvvdqqk........',
  '........kqqkddddkqqk........',
  '........kqqksmmskqqk........',
  '.........kk.smms.kk.........',
  '............smms............',
  '...........kddkdk...........',
  '...........kmmkmmk..........',
  '...........ksskssk..........',
  '...........kddkddk..........',
  '..........kddk.kddk.........',
  '..........kmmk.kmmk.........',
  '..........kkk...kkk.........',
  '............................',
  '............................',
  '............................',
  '............................',
];

const KAEL_ATK = [
  '............kkkk............',
  '..........kkssllkk..........',
  '.........kssddddssk.........',
  '........ksddvvvvddsk........',
  '........ksdkkwwkkdsk........',
  '........kddkddddkddk........',
  '.........kkssmmsskk.........',
  '......kkkkdmmssmmddk........',
  '.....kqqqddmmvvmmddskkkkkkkk',
  '....kqqqddmmvvvvmmdlltvwwwwk',
  '....kqqkddmmdssdmmdkklvvvvvk',
  '.....kk..kmmddddmmk..kkkkkk.',
  '.........kssddmmssk.........',
  '.........kddvvvdddk.........',
  '........kqqdvvvvdqqk........',
  '........kqqkddddkqqk........',
  '.........kk.smms.kk.........',
  '............smms............',
  '...........kddkdk...........',
  '...........kmmkmmk..........',
  '...........ksskssk..........',
  '...........kddkddk..........',
  '..........kddk.kddk.........',
  '..........kmmk.kmmk.........',
  '..........kkk...kkk.........',
  '............................',
  '............................',
  '............................',
  '............................',
  '............................',
];

const IVY_KNIGHT_BASE = [
  '.............kkkkkk.............',
  '...........kkssssllkk...........',
  '..........kssoowwssllk..........',
  '.........kssvvddvvsslk....kk....',
  '.........kskkeeeeekssk...kwek...',
  '.........kddkdddddkddk..kcewk...',
  '..........kkssggggsskk..kcek....',
  '.......kkkkdmmssggmmddk.kcbk....',
  '......kqqqddmmccvvmmddsklck.....',
  '.....kqqqddmmceeevmmdsklck......',
  '.....kqqkddmmdsssdmmdsklck......',
  '.....kqqk.kmmddgddmmk.kgk.......',
  '......kk..kssddmmssk..kdk.......',
  '..........kddccvvdddk..k........',
  '.........kqqdvvvvdqqk...........',
  '.........kqqkddddkqqk...........',
  '.........kqqksmmskqqk...........',
  '..........kk.smms.kk............',
  '.............smms...............',
  '............kddkdk..............',
  '............kmmkmmk.............',
  '............ksskssk.............',
  '............kddkddk.............',
  '...........kddk.kddk............',
  '...........kmmk.kmmk............',
  '...........kssk.kssk............',
  '...........kddk.kddk............',
  '...........kkk...kkk............',
  '................................',
  '................................',
  '................................',
  '................................',
];

const IVY_KNIGHT_ATK = [
  '.............kkkkkk.............',
  '...........kkssssllkk...........',
  '..........kssoowwssllk..........',
  '.........kssvvddvvsslk..........',
  '.........kskkeeeeekssk..........',
  '.........kddkdddddkddk..........',
  '..........kkssggggsskk..kkkkkkk.',
  '.......kkkkdmmssggmmddkggwceeeek',
  '......kqqqddmmccvvmmddskkwccebbk',
  '.....kqqqddmmceeevmmdskkggggkkk.',
  '.....kqqkddmmdsssdmmdsk.........',
  '......kk..kmmddgddmmk...........',
  '..........kssddmmssk............',
  '..........kddccvvdddk...........',
  '.........kqqdvvvvdqqk...........',
  '.........kqqkddddkqqk...........',
  '..........kk.smms.kk............',
  '.............smms...............',
  '............kddkdk..............',
  '............kmmkmmk.............',
  '............ksskssk.............',
  '............kddkddk.............',
  '...........kddk.kddk............',
  '...........kmmk.kmmk............',
  '...........kssk.kssk............',
  '...........kddk.kddk............',
  '...........kkk...kkk............',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
];

const SOREN_BASE = [
  '.........kkk............',
  '.......kkllokkk.........',
  '......kloowwllok........',
  '.....klokkffkllok.......',
  '.....klokfwfkllok..kk...',
  '......kdkfhffhkdk.kewk..',
  '......kdkkfffkdk..kcek..',
  '.......kkkcckkk..kcek...',
  '.....kkddmbbmddk.kbk....',
  '....kddmmbceemmdkkdk....',
  '...kqqkdmccccmdk.kdk....',
  '...kqqk.kddbbddk..k.....',
  '....kk..kmmddmmk........',
  '...kck..kddccddk........',
  '..keck..kqqddqqk........',
  '..kck...kqkdmdqk........',
  '...k.....kk..kk.........',
  '.........kdkkdk.........',
  '.........kmmkmmk........',
  '.........kddkddk........',
  '.........ksskssk........',
  '........kddk.kddk.......',
  '........kmmk.kmmk.......',
  '........kkk...kkk.......',
  '........................',
  '........................',
];

const MIRA_BASE = [
  '..........kkk...........',
  '........kktttktk........',
  '.......kttpppttk........',
  '......kptkfffkptk...k...',
  '......kptkfwfkptk..kgk..',
  '.....kptkfhffhkptk.kgpk.',
  '.....kpvkkfffkkpvk.kggk.',
  '......kppkkggkkpk...k...',
  '.....kkmmttggttmmk..k...',
  '....kmmvvmmppmmvvmk.k...',
  '...kmvuddmprrmmdvumkk...',
  '...kvuuddmppppmdvuk.k...',
  '...kdk.kddttttddk...k...',
  '....k..kvvmmmmvvk...k...',
  '.......kvvudduvvk...k...',
  '......kvuuddddduvk......',
  '......kvuudppdduvk......',
  '.....kquvudmmduvuqk.....',
  '.....kquvudddduvuqk.....',
  '......kkvvudduvvkk......',
  '.......kmmttttmmk.......',
  '........kddkkddk........',
  '........kmm..mmk........',
  '.......kddk..kddk.......',
  '.......kkk....kkk.......',
  '........................',
];

const VAEL_BASE = [
  '.........kkcckk.........',
  '.......kkcbeecckk.......',
  '......kccewwweecck......',
  '.....kcbkfffkfbbck......',
  '.....kcbkffcfkfbbk..kk..',
  '.....kbbkfhffhkbbk.keek.',
  '......kbkkfffkkbk..kcek.',
  '.......kkkggkkk....kbck.',
  '.....kkvvddggddvvkk.kck.',
  '....kvvuddmccmdduvvk.k..',
  '...kvvuddmceemmdduvvk...',
  '...kvuuddmcccmmddkdkk...',
  '...kvk.kddvvvddk..kdk...',
  '....k..kvvudduvvk.kdk...',
  '.......kvvudduvvk.kdk...',
  '......kvuuddddduvk.k....',
  '......kvuuddddduvk......',
  '......kuvudmmduvuk......',
  '.....kquuudmmduuuqk.....',
  '.....kquuudddduuuqk.....',
  '......kkvvudduvvkk......',
  '........kddkkddk........',
  '........kdd..ddk........',
  '........kmm..mmk........',
  '.......kddk..kddk.......',
  '.......kkk....kkk.......',
];

const WISP_BASE = [
  '..........kk............',
  '........kkbbkk..........',
  '.......kbcccbbk.........',
  '......kbceeeccbk........',
  '.....kbcewweccbbk.......',
  '.....kbccecccebbk.......',
  '....kmbcckcckcbbmk......',
  '....kmbbckkckbbbmk......',
  '....kmmbbbbbbbmmk.......',
  '.....kmmmbbbbmmmk.......',
  '......kmmdddddmk........',
  '.......kddmmmddk........',
  '.......kdkkmmkdk........',
  '........k..kk..k........',
  '...........k............',
];

const HOUND_BASE = [
  '..........................',
  '.................kk..kk...',
  '................kddkkdk...',
  '...............kddmmddk...',
  '..............kddmvvdddk..',
  '.............kddmkrrkdddk.',
  '......kkkkkkkddmmdmmdwwkk.',
  '....kkqqqdddddddddddddkk..',
  '...kqqqddmmvvvvmmmdddk....',
  '..kqqkddmmvvvvmmmmmddk....',
  '..kk..kddmmddddddmmddk....',
  '......kddkddk..kddkddk....',
  '.....kddk..kdd..kdk.kdk...',
  '.....kmmk..kmm..kmm.kmm...',
  '....kddk...kdd..kdd.kdd...',
  '....kkk....kkk..kkk.kkk...',
  '..........................',
  '..........................',
];

const SENTINEL_BASE = [
  '.........kkkkk..........',
  '.......kkooonokk........',
  '......koonooonook.......',
  '......konkrrkknok.......',
  '......koonooonook.......',
  '.......kknnnnnkk........',
  '....kkkddddddddkkk......',
  '..kknnooddmmddoonnkk....',
  '.knoookodmrrdmokoonnk...',
  '.knk..kddmddmddk..knk...',
  '.kk...kddnnnnndk...kk...',
  '......knnnooonnk........',
  '......knknnnknnk........',
  '......k..kddk..k........',
  '.........kddk...........',
  '........kddkdk..........',
  '........kmmkmmk.........',
  '........knoknok.........',
  '.......kddk.kddk........',
  '.......kkk...kkk........',
  '........................',
  '........................',
  '........................',
  '........................',
];

const WARDEN_BASE = [
  '........kk..............kk..........',
  '.......kxxkk..........kkxxk.........',
  '.......kxrxxkk.kkkk.kkxxrxk.........',
  '........kxrxxkddvvddkxxrxk..........',
  '.........kkdddmvvvvmdmddk...........',
  '..........kddmkrrkrrkmddk...........',
  '..........kddmkwwkwwkmddk...........',
  '.........kssddmmmmmmddssk...........',
  '.......kksssddmrrrrrmddssskk........',
  '......kmmssddmmrppprmmdssmmk........',
  '.....kqqmmddmmrrwwrrmmddmmqqk.......',
  '.....kqqkdmddmrrrrrrmddmdkqqk.......',
  '.....kqqkdmmddmmvvmmddmmdkqqk.......',
  '.....kqqk.kdddmvvvvmdmddk.kqqk......',
  '.....kqqk..kddmmvvmmdddk..kqqk......',
  '......kk...kddkddddkdddk...kk.......',
  '...........kxxkmmmmkxxk.............',
  '..........kxxrkmvvmkrxxk............',
  '..........kxrdkddddkdrxk............',
  '..........kddkdmvvmdkddk............',
  '..........kddkddmmddkddk............',
  '.........kddk.kddkdk.kddk...........',
  '.........kmmk.kmmkmmk.kmmk..........',
  '.........kssk.ksskssk.kssk..........',
  '........kddk..kddkddk..kddk.........',
  '........kkk...kkk.kkk...kkk.........',
];

const PET_MOTH_BASE = [
  '................',
  '....kk....kk....',
  '..kkpkk..kkpkk..',
  '.kppwpkkkkpwppk.',
  '.kprwwkcckwwrpk.',
  '.kpprwkeekwrrpk.',
  '..kkpkkcckkpkk..',
  '...kvwkddkwvk...',
  '....kkkddkkk....',
  '.....k.kk.k.....',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const CHARACTERS = [
  {
    id: 'hero_lyra_crimson',
    name: 'Lyra',
    category: 'hero',
    fw: 24,
    fh: 26,
    margin: 0,
    spacing: 0,
    scale: 1.95,
    base: LYRA_BASE,
    atk: LYRA_ATK,
    spark: 'p',
    extraIdle: false,
  },
  {
    id: 'hero_kael_shadow',
    name: 'Kael',
    category: 'hero',
    fw: 28,
    fh: 30,
    margin: 1,
    spacing: 2,
    scale: 1.85,
    base: KAEL_BASE,
    atk: KAEL_ATK,
    spark: 'v',
    extraIdle: true, // Intentionally different frame count (9 frames vs Lyra's 8)!
  },
  {
    id: 'hero_soren_gale',
    name: 'Soren',
    category: 'hero',
    fw: 24,
    fh: 26,
    margin: 0,
    spacing: 0,
    scale: 1.95,
    base: SOREN_BASE,
    atk: tintOverlay(shiftRows(SOREN_BASE, 1, 0, 24, 26), 'c', 24, 26),
    spark: 'c',
    extraIdle: false,
  },
  {
    id: 'hero_mira_thorn',
    name: 'Mira',
    category: 'hero',
    fw: 24,
    fh: 26,
    margin: 0,
    spacing: 0,
    scale: 1.95,
    base: MIRA_BASE,
    atk: tintOverlay(MIRA_BASE, 'p', 24, 26),
    spark: 't',
    extraIdle: false,
  },
  {
    id: 'hero_vael_astral',
    name: 'Vael',
    category: 'hero',
    fw: 24,
    fh: 26,
    margin: 0,
    spacing: 0,
    scale: 1.95,
    base: VAEL_BASE,
    atk: tintOverlay(VAEL_BASE, 'e', 24, 26),
    spark: 'c',
    extraIdle: false,
  },
  {
    id: 'ivy_knight',
    name: 'Ivy Knight',
    category: 'hero',
    fw: 32,
    fh: 32,
    margin: 0,
    spacing: 1,
    scale: 1.8,
    base: IVY_KNIGHT_BASE,
    atk: IVY_KNIGHT_ATK,
    spark: 'e',
    extraIdle: true,
  },
  {
    id: 'mon_wisp_stalker',
    name: 'Wisp Stalker',
    category: 'monster',
    fw: 24,
    fh: 20,
    margin: 0,
    spacing: 0,
    scale: 1.9,
    base: WISP_BASE,
    atk: tintOverlay(WISP_BASE, 'e', 24, 20),
    spark: 'c',
    extraIdle: false,
  },
  {
    id: 'mon_gloom_hound',
    name: 'Gloom Hound',
    category: 'monster',
    fw: 26,
    fh: 18,
    margin: 0,
    spacing: 0,
    scale: 2.0,
    base: HOUND_BASE,
    atk: shiftRows(HOUND_BASE, 1, 0, 26, 18),
    spark: 'v',
    extraIdle: false,
  },
  {
    id: 'mon_bone_sentinel',
    name: 'Bone Sentinel',
    category: 'monster',
    fw: 24,
    fh: 24,
    margin: 0,
    spacing: 0,
    scale: 2.05,
    base: SENTINEL_BASE,
    atk: tintOverlay(SENTINEL_BASE, 'r', 24, 24),
    spark: 'r',
    extraIdle: false,
  },
  {
    id: 'boss_eclipse_warden',
    name: 'Eclipse Warden',
    category: 'boss',
    fw: 36,
    fh: 34,
    margin: 0,
    spacing: 0,
    scale: 2.4,
    base: WARDEN_BASE,
    atk: tintOverlay(WARDEN_BASE, 'p', 36, 34),
    spark: 'r',
    extraIdle: true,
  },
  {
    id: 'pet_ember_moth',
    name: 'Ember Moth',
    category: 'pet',
    fw: 16,
    fh: 16,
    margin: 0,
    spacing: 0,
    scale: 2.0,
    base: PET_MOTH_BASE,
    atk: tintOverlay(PET_MOTH_BASE, 'e', 16, 16),
    spark: 'g',
    extraIdle: false,
  },
];

const OUT_ROOT = path.resolve(process.cwd(), 'public/assets/characters');
fs.mkdirSync(OUT_ROOT, { recursive: true });

for (const ch of CHARACTERS) {
  const dir = path.join(OUT_ROOT, ch.id);
  fs.mkdirSync(dir, { recursive: true });

  const idle0 = normalize(ch.base, ch.fw, ch.fh);
  const idle1 = shiftRows(idle0, 0, 1, ch.fw, ch.fh);
  const idle2 = shiftRows(idle0, 0, -1, ch.fw, ch.fh);
  const walk0 = makeWalkFrame(idle0, ch.fw, ch.fh, 1);
  const walk1 = makeWalkFrame(idle0, ch.fw, ch.fh, -1);
  const atk = normalize(ch.atk, ch.fw, ch.fh);
  const skill = tintOverlay(atk, ch.spark, ch.fw, ch.fh);
  const hurt = shiftRows(idle0, -1, 0, ch.fw, ch.fh);
  const death = makeDeathFrame(idle0, ch.fw, ch.fh);
  const victory = tintOverlay(idle2, 'g', ch.fw, ch.fh);

  const frames = ch.extraIdle
    ? [idle0, idle1, idle2, walk0, walk1, atk, skill, hurt, death, victory]
    : [idle0, idle1, walk0, walk1, atk, skill, hurt, death, victory];

  const idleCount = ch.extraIdle ? 3 : 2;
  const walkStart = idleCount;
  const atkStart = walkStart + 2;
  const skillStart = atkStart + 1;
  const hurtStart = skillStart + 1;
  const deathStart = hurtStart + 1;
  const victoryStart = deathStart + 1;

  const sheet = drawFramesToPng(frames, ch.fw, ch.fh, ch.margin, ch.spacing);
  const portrait = drawPortraitPng(idle0, ch.fw, ch.fh, 3);

  fs.writeFileSync(path.join(dir, 'spritesheet.png'), sheet.buffer);
  fs.writeFileSync(path.join(dir, 'portrait.png'), portrait);

  const manifest = {
    id: ch.id,
    name: ch.name,
    category: ch.category,
    format: 'spritesheet',
    spriteSheet: `/assets/characters/${ch.id}/spritesheet.png`,
    portrait: `/assets/characters/${ch.id}/portrait.png`,
    frameWidth: ch.fw,
    frameHeight: ch.fh,
    margin: ch.margin,
    spacing: ch.spacing,
    scale: ch.scale,
    originX: 0.5,
    originY: 1,
    totalFrames: frames.length,
    sheetWidth: sheet.width,
    sheetHeight: sheet.height,
    temporary: true,
    license: 'Original IvyAdventure temporary pixel-art placeholder',
    animations: {
      idle: { startFrame: 0, frameCount: idleCount, frameRate: 3, repeat: -1, loop: true },
      walk: { startFrame: walkStart, frameCount: 2, frameRate: 6, repeat: -1, loop: true },
      attack: { startFrame: atkStart, frameCount: 1, frameRate: 7, repeat: 0, loop: false },
      skill: { startFrame: skillStart, frameCount: 1, frameRate: 6, repeat: 0, loop: false },
      hurt: { startFrame: hurtStart, frameCount: 1, frameRate: 8, repeat: 0, loop: false },
      death: { startFrame: deathStart, frameCount: 1, frameRate: 5, repeat: 0, loop: false },
      victory: { startFrame: victoryStart, frameCount: 1, frameRate: 4, repeat: -1, loop: true },
    },
  };

  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Generated ${ch.id}: ${sheet.width}x${sheet.height} (${frames.length} frames @ ${ch.fw}x${ch.fh}, m=${ch.margin}, s=${ch.spacing})`);
}

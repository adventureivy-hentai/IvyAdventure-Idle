export interface PixelSpriteDefinition {
  readonly key: string;
  readonly width: number;
  readonly height: number;
  readonly frames: readonly (readonly string[])[];
}

/**
 * Normalize rows to exact width/height so packed spritesheets stay 100% aligned.
 */
function normalizeFrame(rows: readonly string[], w: number, h: number): string[] {
  const out: string[] = [];
  for (let y = 0; y < h; y++) {
    const row = rows[y] ?? '';
    if (row.length === w) out.push(row);
    else if (row.length < w) out.push(row.padEnd(w, '.'));
    else out.push(row.slice(0, w));
  }
  return out;
}

/** Derive a crisp shifted/crouched hit frame from an idle frame. */
function makeHitFrame(base: readonly string[], w: number, h: number): string[] {
  const norm = normalizeFrame(base, w, h);
  return norm.map((row) => `.${row.slice(0, w - 1)}`);
}

/** Derive a subtle death collapse frame (squashed downward toward the ground). */
function makeDeathFrame(base: readonly string[], w: number, h: number): string[] {
  const norm = normalizeFrame(base, w, h);
  const blank = '.'.repeat(w);
  const kept: string[] = [];
  for (let y = 0; y < h; y += 2) {
    kept.push(norm[y].replace(/[fhwepcrt]/g, 'm'));
  }
  const padTop = Math.max(0, h - kept.length);
  return [...Array<string>(padTop).fill(blank), ...kept].slice(0, h);
}

/**
 * Helper to slightly shift the lower legs for crisp walking frame alternation.
 */
function shiftRow(row: string, offset: number, w: number): string {
  if (offset === 0) return row;
  if (offset > 0) return '.'.repeat(offset) + row.slice(0, w - offset);
  const abs = Math.abs(offset);
  return row.slice(abs) + '.'.repeat(abs);
}

// ---------------------------------------------------------------------------
// HERO 1: LYRA (Roseblade Valkyrie — Crimson/Pink greatsword striker)
// ---------------------------------------------------------------------------
const LYRA_0 = [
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

const LYRA_1 = [
  '........................',
  '...........kkk..........',
  '.........kkpppkk........',
  '........kppprrppk.......',
  '.......kpprrrrrrpk......',
  '......kppkfffkrrpk...k..',
  '......kpkkfwfkkrrk..kpk.',
  '.....kprkfhffhkrrk.kprk.',
  '.....kprkkfffkkrpk.kprk.',
  '......kppkkggkkpk.kprk..',
  '....kkddmmrrddkk..kprk..',
  '...kddmmrrggrrmkk.kprk..',
  '...kdmmdmrrpprrmdkprk...',
  '...kdmkdrrrrrrrdmkwk....',
  '....k..kddggrddk.kwk....',
  '.......kmmddmmmk.kgk....',
  '......krrxddddrk..k.....',
  '......kxrxdddxrrk.......',
  '.......kkkdmdkrxk.......',
  '..........kdk.kk........',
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

// ---------------------------------------------------------------------------
// HERO 2: KAEL (Nightward Lancer — Obsidian/Violet vanguard)
// ---------------------------------------------------------------------------
const KAEL_0 = [
  '..........kkkk..........',
  '........kkssllkk........',
  '.......kssddddssk....k..',
  '......ksddvvvvddsk..ktk.',
  '......ksdkkwwkkdsk..kvk.',
  '......kddkddddkddk.kvk..',
  '.......kkssmmsskk..klk..',
  '....kkkkdmmssmmddk.klk..',
  '...kqqqddmmvvmmddsklvk..',
  '..kqqqddmmvvvvmmdsklk...',
  '..kqqkddmmdssdmmdsklk...',
  '..kqqk.kmmddddmmk.klk...',
  '...kk..kssddmmssk..k....',
  '.......kddvvvdddk.......',
  '......kqqdvvvvdqqk......',
  '......kqqkddddkqqk......',
  '......kqqksmmskqqk......',
  '.......kk.smms.kk.......',
  '..........smms..........',
  '.........kddkdk.........',
  '.........kmmkmmk........',
  '.........ksskssk........',
  '.........kddkddk........',
  '........kddk.kddk.......',
  '........kmmk.kmmk.......',
  '........kkk...kkk.......',
];

const KAEL_1 = [
  '........................',
  '..........kkkk..........',
  '........kkssllkk........',
  '.......kssddddssk...k...',
  '......ksddvvvvddsk..ktk.',
  '......ksdkkwwkkdsk..kvk.',
  '......kddkddddkddk.kvk..',
  '.......kkssmmsskk..klk..',
  '....kkkkdmmssmmddk.klk..',
  '...kqqqddmmvvmmddsklvk..',
  '..kqqqddmmvvvvmmdsklk...',
  '..kqqkddmmdssdmmdsklk...',
  '...kk..kmmddddmmk.klk...',
  '.......kssddmmssk..k....',
  '.......kddvvvdddk.......',
  '......kqqdvvvvdqqk......',
  '......kqqkddddkqqk......',
  '......kqqksmmskqqk......',
  '.......kk.smms.kk.......',
  '.........kddkdk.........',
  '.........kmmkmmk........',
  '.........ksskssk........',
  '.........kddkddk........',
  '........kddk.kddk.......',
  '........kmmk.kmmk.......',
  '........kkk...kkk.......',
];

const KAEL_ATK = [
  '..........kkkk..........',
  '........kkssllkk........',
  '.......kssddddssk.......',
  '......ksddvvvvddsk......',
  '......ksdkkwwkkdsk......',
  '......kddkddddkddk......',
  '.......kkssmmsskk.......',
  '....kkkkdmmssmmddk......',
  '...kqqqddmmvvmmddskkkkkk',
  '..kqqqddmmvvvvmmdlltvwwk',
  '..kqqkddmmdssdmmdkklvvvk',
  '...kk..kmmddddmmk..kkkk.',
  '.......kssddmmssk.......',
  '.......kddvvvdddk.......',
  '......kqqdvvvvdqqk......',
  '......kqqkddddkqqk......',
  '.......kk.smms.kk.......',
  '..........smms..........',
  '.........kddkdk.........',
  '.........kmmkmmk........',
  '.........ksskssk........',
  '.........kddkddk........',
  '........kddk.kddk.......',
  '........kmmk.kmmk.......',
  '........kkk...kkk.......',
  '........................',
];

// ---------------------------------------------------------------------------
// HERO 3: SOREN (Dusk Duelist — Silver/Cyan twin-blade striker)
// ---------------------------------------------------------------------------
const SOREN_0 = [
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

const SOREN_1 = [
  '........................',
  '.........kkk............',
  '.......kkllokkk.........',
  '......kloowwllok........',
  '.....klokkffkllok..kk...',
  '.....klokfwfkllok.kewk..',
  '......kdkfhffhkdk.kcek..',
  '......kdkkfffkdk.kcek...',
  '.......kkkcckkk..kbk....',
  '.....kkddmbbmddkkdk.....',
  '....kddmmbceemmdkdk.....',
  '...kqqkdmccccmdk..k.....',
  '...kqqk.kddbbddk........',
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
];

const SOREN_ATK = [
  '.........kkk............',
  '.......kkllokkk.........',
  '......kloowwllok........',
  '.....klokkffkllok.......',
  '.....klokfwfkllok.......',
  '......kdkfhffhkdk.......',
  '......kdkkfffkdk........',
  '.......kkkcckkk.kkkkkkk.',
  '.....kkddmbbmddkgwceeeek',
  '....kddmmbceemmdkwwccbbk',
  '...kqqkdmccccmdk.kkkkkk.',
  '....kk..kddbbddk........',
  '........kmmddmmk........',
  '.......kddccddk.........',
  '.......kqqddqqk.........',
  '.......kqkdmdqk.........',
  '........kk..kk..........',
  '........kdkkdk..........',
  '........kmmkmmk.........',
  '.......kddk.kddk........',
  '.......kssk.kssk........',
  '......kddk...kddk.......',
  '......kmmk...kmmk.......',
  '......kkk.....kkk.......',
  '........................',
  '........................',
];

// ---------------------------------------------------------------------------
// HERO 4: MIRA (Twilight Bell-Weaver — Lavender/Pink support)
// ---------------------------------------------------------------------------
const MIRA_0 = [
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

const MIRA_1 = [
  '........................',
  '..........kkk...........',
  '........kktttktk........',
  '.......kttpppttk....k...',
  '......kptkfffkptk..kgk..',
  '......kptkfwfkptk..kgpk.',
  '.....kptkfhffhkptk.kggk.',
  '.....kpvkkfffkkpvk..k...',
  '......kppkkggkkpk...k...',
  '.....kkmmttggttmmk..k...',
  '....kmmvvmmppmmvvmkk....',
  '...kmvuddmprrmmdvumk....',
  '...kvuuddmppppmdvuk.....',
  '...kdk.kddttttddk.......',
  '....k..kvvmmmmvvk.......',
  '.......kvvudduvvk.......',
  '......kvuuddddduvk......',
  '......kvuudppdduvk......',
  '.....kquvudmmduvuqk.....',
  '......kkvvudduvvkk......',
  '.......kmmttttmmk.......',
  '........kddkkddk........',
  '........kmm..mmk........',
  '.......kddk..kddk.......',
  '.......kkk....kkk.......',
  '........................',
];

const MIRA_ATK = [
  '..........kkk...........',
  '........kktttktk........',
  '.......kttpppttk........',
  '......kptkfffkptk.......',
  '......kptkfwfkptk..kkk..',
  '.....kptkfhffhkptkkgwpk.',
  '.....kpvkkfffkkpvkkwpwk.',
  '......kppkkggkkpk.kggpk.',
  '.....kkmmttggttmmk.kkk..',
  '....kmmvvmmppmmvvmkk....',
  '...kmvuddmprrmmdvumk....',
  '...kvuuddmppppmdvuk.....',
  '....k..kddttttddk.......',
  '.......kvvmmmmvvk.......',
  '.......kvvudduvvk.......',
  '......kvuuddddduvk......',
  '......kvuudppdduvk......',
  '.....kquvudmmduvuqk.....',
  '......kkvvudduvvkk......',
  '.......kmmttttmmk.......',
  '........kddkkddk........',
  '........kmm..mmk........',
  '.......kddk..kddk.......',
  '.......kkk....kkk.......',
  '........................',
  '........................',
];

// ---------------------------------------------------------------------------
// HERO 5: VAEL (Astral Seer — Electric-blue starlight mage)
// ---------------------------------------------------------------------------
const VAEL_0 = [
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

const VAEL_1 = [
  '........................',
  '.........kkcckk.........',
  '.......kkcbeecckk...kk..',
  '......kccewwweecck.kwek.',
  '.....kcbkfffkfbbck.kcek.',
  '.....kcbkffcfkfbbk..kbk.',
  '.....kbbkfhffhkbbk..kck.',
  '......kbkkfffkkbk...kck.',
  '.......kkkggkkk.....kck.',
  '.....kkvvddggddvvkk.k...',
  '....kvvuddmccmdduvvk....',
  '...kvvuddmceemmdduvvk...',
  '...kvuuddmcccmmddkdkk...',
  '...kvk.kddvvvddk..kdk...',
  '....k..kvvudduvvk.kdk...',
  '......kvuuddddduvk.k....',
  '......kvuuddddduvk......',
  '.....kquuudmmduuuqk.....',
  '.....kquuudmmduuuqk.....',
  '......kkuudddduukk......',
  '........kvudduvk........',
  '........kddkkddk........',
  '........kdd..ddk........',
  '........kmm..mmk........',
  '.......kddk..kddk.......',
  '.......kkk....kkk.......',
];

const VAEL_ATK = [
  '.........kkcckk.........',
  '.......kkcbeecckk.......',
  '......kccewwweecck......',
  '.....kcbkfffkfbbck......',
  '.....kcbkffcfkfbbk......',
  '.....kbbkfhffhkbbk..kkk.',
  '......kbkkfffkkbk..kewck',
  '.......kkkggkkk...kewcck',
  '.....kkvvddggddvvkkwcebk',
  '....kvvuddmccmdduvk.kkk.',
  '...kvvuddmceemmdduvk....',
  '...kvuuddmcccmmddkdk....',
  '....k..kddvvvddk..k.....',
  '.......kvvudduvvk.......',
  '......kvuuddddduvk......',
  '......kvuuddddduvk......',
  '.....kquuudmmduuuqk.....',
  '.....kquuudmmduuuqk.....',
  '......kkvvudduvvkk......',
  '........kddkkddk........',
  '........kdd..ddk........',
  '........kmm..mmk........',
  '.......kddk..kddk.......',
  '.......kkk....kkk.......',
  '........................',
  '........................',
];

// ---------------------------------------------------------------------------
// MONSTERS & BOSS
// ---------------------------------------------------------------------------
const WISP_0 = [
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

const WISP_1 = [
  '........................',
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
  '......kdk.kmm.kdk.......',
  '......k...kk...k........',
];

const WISP_ATK = [
  '..........kk............',
  '........kkbbkk..........',
  '.......kbcccbbk..kkk....',
  '......kbceeeccbkkewck...',
  '.....kbcewweccbkewwck...',
  '.....kbccecccebkkcbck...',
  '....kmbcckcckcbbmkkk....',
  '....kmbbckkckbbbmk......',
  '....kmmbbbbbbbmmk.......',
  '.....kmmmbbbbmmmk.......',
  '......kmmdddddmk........',
  '.......kddmmmddk........',
  '........k.kmm.k.........',
  '..........kk............',
];

const HOUND_0 = [
  '........................',
  '................kk..kk..',
  '...............kddkkdk..',
  '..............kddmmddk..',
  '.............kddmvvdddk.',
  '............kddmkrrkdddk',
  '.....kkkkkkkddmmdmmdwwkk',
  '...kkqqqdddddddddddddkk.',
  '..kqqqddmmvvvvmmmdddk...',
  '.kqqkddmmvvvvmmmmmddk...',
  '.kk..kddmmddddddmmddk...',
  '.....kddkddk..kddkddk...',
  '....kddk..kdd..kdk.kdk..',
  '....kmmk..kmm..kmm.kmm..',
  '...kddk...kdd..kdd.kdd..',
  '...kkk....kkk..kkk.kkk..',
];

const HOUND_1 = [
  '........................',
  '................kk..kk..',
  '...............kddkkdk..',
  '..............kddmmddk..',
  '.............kddmvvdddk.',
  '............kddmkrrkdddk',
  '....kkkkkkkkddmmdmmdwwkk',
  '..kkqqqddddddddddddddkk.',
  '.kqqqddmmvvvvmmmdddk....',
  '.kqqkddmmvvvvmmmmmddk...',
  '..kk.kddmmddddddmmddk...',
  '......kddk.kdd.kddk.k...',
  '......kdk..kdk..kdk.kdk.',
  '.....kmmk..kmm..kmm..mmk',
  '.....kddk..kdd..kdd..ddk',
  '.....kkk...kkk..kkk..kkk',
];

const HOUND_ATK = [
  '........................',
  '.................kk..kk.',
  '................kddkkdk.',
  '...............kddmmddk.',
  '..............kddmvvdddk',
  '.............kddmkrrkdwk',
  '......kkkkkkkddmmdmmdork',
  '....kkqqqddddddddddddkk.',
  '...kqqqddmmvvvvmmmdddk..',
  '..kqqkddmmvvvvmmmmmddk..',
  '..kk..kddmmddddddmmddk..',
  '.....kddk.kdd..kddk.kdk.',
  '....kddk..kdd..kdk...kdk',
  '...kmmk...kmm..kmm...mmk',
  '...kkk....kkk..kkk...kkk',
];

const SENTINEL_0 = [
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
];

const SENTINEL_1 = [
  '........................',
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
  '......kddnnnnndk........',
  '......knnnooonnk........',
  '......knknnnknnk........',
  '.........kddk...........',
  '........kddkdk..........',
  '........kmmkmmk.........',
  '.......knok.knok........',
  '.......kddk..kddk.......',
  '.......kkk....kkk.......',
];

const SENTINEL_ATK = [
  '.........kkkkk..........',
  '.......kkooonokk........',
  '......koonooonook.......',
  '......konkrrkknok.......',
  '......koonooonook.......',
  '.......kknnnnnkk........',
  '....kkkddddddddkkk......',
  '..kknnooddmmddoonkkkkkk.',
  '.knoookodmrrdmokonwrrrwk',
  '.knk..kddmddmddk..kkkkk.',
  '......kddnnnnndk........',
  '......knnnooonnk........',
  '......knknnnknnk........',
  '.........kddk...........',
  '........kddkdk..........',
  '........kmmkmmk.........',
  '........knoknok.........',
  '.......kddk.kddk........',
  '.......kkk...kkk........',
];

const WARDEN_0 = [
  '......kk..............kk........',
  '.....kxxkk..........kkxxk.......',
  '.....kxrxxkk.kkkk.kkxxrxk.......',
  '......kxrxxkddvvddkxxrxk........',
  '.......kkdddmvvvvmdmddk.........',
  '........kddmkrrkrrkmddk.........',
  '........kddmkwwkwwkmddk.........',
  '.......kssddmmmmmmddssk.........',
  '.....kksssddmrrrrrmddssskk......',
  '....kmmssddmmrppprmmdssmmk......',
  '...kqqmmddmmrrwwrrmmddmmqqk.....',
  '...kqqkdmddmrrrrrrmddmdkqqk.....',
  '...kqqkdmmddmmvvmmddmmdkqqk.....',
  '...kqqk.kdddmvvvvmdmddk.kqqk....',
  '...kqqk..kddmmvvmmdddk..kqqk....',
  '....kk...kddkddddkdddk...kk.....',
  '.........kxxkmmmmkxxk...........',
  '........kxxrkmvvmkrxxk..........',
  '........kxrdkddddkdrxk..........',
  '........kddkdmvvmdkddk..........',
  '........kddkddmmddkddk..........',
  '.......kddk.kddkdk.kddk.........',
  '.......kmmk.kmmkmmk.kmmk........',
  '.......kssk.ksskssk.kssk........',
  '......kddk..kddkddk..kddk.......',
  '......kkk...kkk.kkk...kkk.......',
];

const WARDEN_1 = [
  '................................',
  '......kk..............kk........',
  '.....kxxkk..........kkxxk.......',
  '.....kxrxxkk.kkkk.kkxxrxk.......',
  '......kxrxxkddvvddkxxrxk........',
  '.......kkdddmvvvvmdmddk.........',
  '........kddmkrrkrrkmddk.........',
  '........kddmkwwkwwkmddk.........',
  '.......kssddmmmmmmddssk.........',
  '.....kksssddmrrrrrmddssskk......',
  '....kmmssddmmrppprmmdssmmk......',
  '...kqqmmddmmrrwwrrmmddmmqqk.....',
  '...kqqkdmddmrrrrrrmddmdkqqk.....',
  '...kqqkdmmddmmvvmmddmmdkqqk.....',
  '...kqqk.kdddmvvvvmdmddk.kqqk....',
  '...kqk...kddmmvvmmdddk...kqk....',
  '....k....kddkddddkdddk....k.....',
  '........kxxrkmvvmkrxxk..........',
  '........kxrdkddddkdrxk..........',
  '........kddkdmvvmdkddk..........',
  '........kddkddmmddkddk..........',
  '.......kddk.kddkdk.kddk.........',
  '.......kmmk.kmmkmmk.kmmk........',
  '.......kssk.ksskssk.kssk........',
  '......kddk..kddkddk..kddk.......',
  '......kkk...kkk.kkk...kkk.......',
];

const WARDEN_ATK = [
  '......kk..............kk........',
  '.....kxxkk..........kkxxk.......',
  '.....kxrxxkk.kkkk.kkxxrxk.......',
  '......kxrxxkddvvddkxxrxk........',
  '.......kkdddmvvvvmdmddk.........',
  '........kddmkwwkwwkmddk.........',
  '........kddmkrrkrrkmddk.........',
  '.......kssddmmmmmmddssk.........',
  '.....kksssddmrrrrrmddssskkkkk...',
  '....kmmssddmmrppprmmdssmkpwwrk..',
  '...kqqmmddmmrrwwrrmmddmmkrpprwk.',
  '...kqqkdmddmrrrrrrmddmdkkxxrrk..',
  '...kqqkdmmddmmvvmmddmmdk.kkkk...',
  '....kk..kdddmvvvvmdmddk.........',
  '.........kddmmvvmmdddk..........',
  '.........kddkddddkdddk..........',
  '.........kxxkmmmmkxxk...........',
  '........kxxrkmvvmkrxxk..........',
  '........kxrdkddddkdrxk..........',
  '........kddkdmvvmdkddk..........',
  '........kddkddmmddkddk..........',
  '.......kddk.kddkdk.kddk.........',
  '.......kmmk.kmmkmmk.kmmk........',
  '......kssk..ksskssk..kssk.......',
  '......kddk..kddkddk..kddk.......',
  '......kkk...kkk.kkk...kkk.......',
];

// ---------------------------------------------------------------------------
// ANIMATED TORCH FLAME PROP (4 frames, 10x18)
// ---------------------------------------------------------------------------
const TORCH_0 = [
  '....p.....',
  '...pgp....',
  '...gwg....',
  '..pgwgp...',
  '..rwwwr...',
  '..rggwr...',
  '...rrr....',
  '..kdddk...',
  '..kmggk...',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '..kmmmk...',
  '..kkkkk...',
];

const TORCH_1 = [
  '.....p....',
  '....rgr...',
  '...pgwp...',
  '...gwwg...',
  '..rwwwr...',
  '..rgwgr...',
  '...rrr....',
  '..kdddk...',
  '..kmggk...',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '..kmmmk...',
  '..kkkkk...',
];

const TORCH_2 = [
  '...p......',
  '...pgp....',
  '..rggwr...',
  '..pwwwp...',
  '..rgwgr...',
  '...rgr....',
  '...rrr....',
  '..kdddk...',
  '..kmggk...',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '..kmmmk...',
  '..kkkkk...',
];

const TORCH_3 = [
  '....g.....',
  '...pwp....',
  '..rgwgr...',
  '..rwwwr...',
  '...gwg....',
  '..prrrp...',
  '...rrr....',
  '..kdddk...',
  '..kmggk...',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '...kdk....',
  '..kmmmk...',
  '..kkkkk...',
];

function buildHeroFrames(idle0: readonly string[], idle1: readonly string[], atk: readonly string[], w: number, h: number): string[][] {
  const f0 = normalizeFrame(idle0, w, h);
  const f1 = normalizeFrame(idle1, w, h);
  const f2 = normalizeFrame(atk, w, h);
  const f3 = makeHitFrame(idle0, w, h);
  const f4 = f0.map((row, idx) => (idx >= h - 6 ? shiftRow(row, idx % 2 === 0 ? 1 : -1, w) : row));
  return [f0, f1, f2, f3, f4];
}

function buildEnemyFrames(w0: readonly string[], w1: readonly string[], atk: readonly string[], w: number, h: number): string[][] {
  const f0 = normalizeFrame(w0, w, h);
  const f1 = normalizeFrame(w1, w, h);
  const f2 = normalizeFrame(atk, w, h);
  const f3 = makeHitFrame(w0, w, h);
  const f4 = makeDeathFrame(w0, w, h);
  return [f0, f1, f2, f3, f4];
}

export const SPRITE_DEFINITIONS: readonly PixelSpriteDefinition[] = [
  { key: 'sheet_hero_lyra', width: 24, height: 26, frames: buildHeroFrames(LYRA_0, LYRA_1, LYRA_ATK, 24, 26) },
  { key: 'sheet_hero_kael', width: 24, height: 26, frames: buildHeroFrames(KAEL_0, KAEL_1, KAEL_ATK, 24, 26) },
  { key: 'sheet_hero_soren', width: 24, height: 26, frames: buildHeroFrames(SOREN_0, SOREN_1, SOREN_ATK, 24, 26) },
  { key: 'sheet_hero_mira', width: 24, height: 26, frames: buildHeroFrames(MIRA_0, MIRA_1, MIRA_ATK, 24, 26) },
  { key: 'sheet_hero_vael', width: 24, height: 26, frames: buildHeroFrames(VAEL_0, VAEL_1, VAEL_ATK, 24, 26) },
  { key: 'sheet_mon_wisp', width: 24, height: 20, frames: buildEnemyFrames(WISP_0, WISP_1, WISP_ATK, 24, 20) },
  { key: 'sheet_mon_hound', width: 26, height: 18, frames: buildEnemyFrames(HOUND_0, HOUND_1, HOUND_ATK, 26, 18) },
  { key: 'sheet_mon_sentinel', width: 24, height: 24, frames: buildEnemyFrames(SENTINEL_0, SENTINEL_1, SENTINEL_ATK, 24, 24) },
  { key: 'sheet_boss_warden', width: 32, height: 30, frames: buildEnemyFrames(WARDEN_0, WARDEN_1, WARDEN_ATK, 32, 30) },
  {
    key: 'sheet_prop_torch',
    width: 10,
    height: 18,
    frames: [
      normalizeFrame(TORCH_0, 10, 18),
      normalizeFrame(TORCH_1, 10, 18),
      normalizeFrame(TORCH_2, 10, 18),
      normalizeFrame(TORCH_3, 10, 18),
    ],
  },
];

export function getSpriteDefinition(key: string): PixelSpriteDefinition | undefined {
  return SPRITE_DEFINITIONS.find((def) => def.key === key);
}

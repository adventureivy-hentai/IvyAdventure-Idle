import { createStableId, type AnimationId } from '../../shared/ids';

export interface AnimationClipSpec {
  readonly id: AnimationId;
  readonly phaserKey: string;
  readonly sheetKey: string;
  readonly frames: readonly number[];
  readonly frameRate: number;
  readonly repeat: number;
}

function heroClips(slug: string, sheetKey: string, idleRate = 3): AnimationClipSpec[] {
  return [
    {
      id: createStableId('anim', `${slug}_idle`),
      phaserKey: `anim_${slug}_idle`,
      sheetKey,
      frames: [0, 1],
      frameRate: idleRate,
      repeat: -1,
    },
    {
      id: createStableId('anim', `${slug}_attack`),
      phaserKey: `anim_${slug}_attack`,
      sheetKey,
      frames: [2, 0],
      frameRate: 7,
      repeat: 0,
    },
    {
      id: createStableId('anim', `${slug}_hit`),
      phaserKey: `anim_${slug}_hit`,
      sheetKey,
      frames: [3, 0],
      frameRate: 8,
      repeat: 0,
    },
    {
      id: createStableId('anim', `${slug}_walk`),
      phaserKey: `anim_${slug}_walk`,
      sheetKey,
      frames: [0, 4, 1, 4],
      frameRate: 6,
      repeat: -1,
    },
  ];
}

function enemyClips(slug: string, sheetKey: string, walkRate = 4.5): AnimationClipSpec[] {
  return [
    {
      id: createStableId('anim', `${slug}_walk`),
      phaserKey: `anim_${slug}_walk`,
      sheetKey,
      frames: [0, 1],
      frameRate: walkRate,
      repeat: -1,
    },
    {
      id: createStableId('anim', `${slug}_attack`),
      phaserKey: `anim_${slug}_attack`,
      sheetKey,
      frames: [2, 0],
      frameRate: 6,
      repeat: 0,
    },
    {
      id: createStableId('anim', `${slug}_hit`),
      phaserKey: `anim_${slug}_hit`,
      sheetKey,
      frames: [3, 0],
      frameRate: 8,
      repeat: 0,
    },
    {
      id: createStableId('anim', `${slug}_death`),
      phaserKey: `anim_${slug}_death`,
      sheetKey,
      frames: [3, 4],
      frameRate: 6,
      repeat: 0,
    },
  ];
}

export const ANIMATION_CLIPS: readonly AnimationClipSpec[] = [
  ...heroClips('lyra', 'sheet_hero_lyra', 3),
  ...heroClips('kael', 'sheet_hero_kael', 2.6),
  ...heroClips('soren', 'sheet_hero_soren', 3.4),
  ...heroClips('mira', 'sheet_hero_mira', 2.8),
  ...heroClips('vael', 'sheet_hero_vael', 3),
  ...enemyClips('wisp', 'sheet_mon_wisp', 4.5),
  ...enemyClips('hound', 'sheet_mon_hound', 6),
  ...enemyClips('sentinel', 'sheet_mon_sentinel', 3),
  ...enemyClips('warden', 'sheet_boss_warden', 2.4),
  {
    id: createStableId('anim', 'torch_burn'),
    phaserKey: 'anim_torch_burn',
    sheetKey: 'sheet_prop_torch',
    frames: [0, 1, 2, 3],
    frameRate: 8,
    repeat: -1,
  },
];

export function registerPhaserAnimations(anims: Phaser.Animations.AnimationManager): void {
  for (const clip of ANIMATION_CLIPS) {
    if (anims.exists(clip.phaserKey)) continue;
    anims.create({
      key: clip.phaserKey,
      frames: anims.generateFrameNumbers(clip.sheetKey, { frames: [...clip.frames] }),
      frameRate: clip.frameRate,
      repeat: clip.repeat,
    });
  }
}

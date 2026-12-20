export interface WaveSpawnEntry {
  readonly kind: 'monster' | 'boss';
  readonly entityId: string;
  readonly isElite?: boolean;
  readonly slotOffsetX: number;
  readonly slotY: number;
  readonly spawnDelayMs: number;
}

export interface WaveDefinition {
  readonly waveNumber: number;
  readonly isBossWave: boolean;
  readonly spawns: readonly WaveSpawnEntry[];
}

export const COMBAT_CONSTANTS = {
  groundLineY: 234,
  heroSlotOffsets: [
    { x: 186, y: 232 }, // Lyra — front striker
    { x: 146, y: 238 }, // Kael — frontline vanguard
    { x: 112, y: 229 }, // Soren — mid striker
    { x: 74, y: 236 },  // Mira — support
    { x: 38, y: 231 },  // Vael — arcanist
  ],
  enemySpawnX: 542,
  hitFlashDurationMs: 100,
  waveAdvanceDelayMs: 1500,
  loopResetDelayMs: 2200,
  maxLogEntries: 70,
} as const;

export const WAVE_DEFINITIONS: readonly WaveDefinition[] = [
  {
    waveNumber: 1,
    isBossWave: false,
    spawns: [
      { kind: 'monster', entityId: 'mon_gloom_hound', slotOffsetX: 294, slotY: 236, spawnDelayMs: 0 },
      { kind: 'monster', entityId: 'mon_wisp_stalker', slotOffsetX: 356, slotY: 224, spawnDelayMs: 320 },
      { kind: 'monster', entityId: 'mon_gloom_hound', slotOffsetX: 410, slotY: 233, spawnDelayMs: 650 },
    ],
  },
  {
    waveNumber: 2,
    isBossWave: false,
    spawns: [
      { kind: 'monster', entityId: 'mon_bone_sentinel', isElite: true, slotOffsetX: 298, slotY: 236, spawnDelayMs: 0 },
      { kind: 'monster', entityId: 'mon_gloom_hound', slotOffsetX: 350, slotY: 231, spawnDelayMs: 320 },
      { kind: 'monster', entityId: 'mon_wisp_stalker', slotOffsetX: 400, slotY: 222, spawnDelayMs: 600 },
      { kind: 'monster', entityId: 'mon_bone_sentinel', slotOffsetX: 448, slotY: 238, spawnDelayMs: 900 },
    ],
  },
  {
    waveNumber: 3,
    isBossWave: true,
    spawns: [
      { kind: 'monster', entityId: 'mon_wisp_stalker', slotOffsetX: 296, slotY: 222, spawnDelayMs: 0 },
      { kind: 'monster', entityId: 'mon_bone_sentinel', isElite: true, slotOffsetX: 338, slotY: 237, spawnDelayMs: 320 },
      { kind: 'boss', entityId: 'boss_eclipse_warden', slotOffsetX: 420, slotY: 236, spawnDelayMs: 700 },
    ],
  },
];

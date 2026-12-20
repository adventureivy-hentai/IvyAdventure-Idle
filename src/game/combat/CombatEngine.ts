import { STARTER_HERO_REGISTRY } from '../../modules/heroes';
import { getMonsterById } from '../monsters';
import { BOSS_REGISTRY, getBossById } from '../bosses';
import type { BattleSpeed } from '../../shared/types';
import { BOSS_SKILLS, BOSS_SKILLS_BY_ID, HERO_PASSIVES, HERO_SKILLS } from './combatAbilities';
import {
  calculateDotDamage,
  calculateFinalDamage,
  calculateHealing,
  calculateShield,
  getEffectiveAttackSpeed,
  type RngFn,
} from './combatCalculator';
import { COMBAT_CONSTANTS, WAVE_DEFINITIONS, type WaveDefinition, type WaveSpawnEntry } from './combatConstants';
import { getElementColorHex } from './elementalMatrix';
import type {
  CombatEvent,
  CombatHudSnapshot,
  CombatLogEntry,
  CombatLogKind,
  CombatState,
  CombatUnit,
  EncounterConfig,
  HeroCombatBonus,
  SkillDefinition,
  StatusEffectSpec,
  UnitDamageStats,
} from './types';

export type CombatEventListener = (event: CombatEvent) => void;

const HERO_DISPLAY_NAMES: Record<string, string> = {
  hero_lilith_vampire: 'Lilith',
  hero_seraphine_priestess: 'Seraphine',
  hero_ravenna_assassin: 'Ravenna',
  hero_morgana_witch: 'Morgana',
  hero_valeria_knight: 'Valeria',
  hero_nyx_succubus: 'Nyx',
  hero_evelyn_huntress: 'Evelyn',
  hero_celestia_empress: 'Celestia',
  hero_akasha_berserker: 'Akasha',
  hero_isabella_nun: 'Isabella',
  hero_lyra_crimson: 'Lyra',
  hero_kael_shadow: 'Kael',
  hero_soren_gale: 'Soren',
  hero_mira_thorn: 'Mira',
  hero_vael_astral: 'Vael',
};

/**
 * Pure, headless automatic idle RPG combat simulation.
 * Strictly separated from Phaser rendering — every displayed damage number,
 * heal, shield, status tick, crit, and animation comes from events emitted here.
 */
export class CombatEngine {
  private readonly rng: RngFn;
  private readonly listeners = new Set<CombatEventListener>();
  private readonly statsMap = new Map<string, UnitDamageStats>();
  private readonly logs: CombatLogEntry[] = [];
  private readonly heroBaseStats = new Map<string, HeroCombatBonus>();
  private activeEquipmentBonuses: Record<string, HeroCombatBonus> = {};

  private heroes: CombatUnit[] = [];
  private enemies: CombatUnit[] = [];
  private pendingSpawns: { entry: WaveSpawnEntry; remainingMs: number }[] = [];

  private activeEncounter: EncounterConfig | null = null;
  private encounterFinished = false;
  private stage = 1;
  private waveIndex = 0;
  private defeatedInWave = 0;
  private totalInWave = 0;
  private waveTransition = false;
  private transitionTimerMs = 0;
  private elapsedCombatSec = 0;
  private totalDamageDealtByAllies = 0;

  private paused = false;
  private speed: BattleSpeed = 1;
  private seq = 1;
  private logSeq = 1;

  constructor(rng: RngFn = Math.random) {
    this.rng = rng;
    this.initHeroes();
    this.startWave(0);
  }

  public onEvent(listener: CombatEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: CombatEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private pushLog(
    kind: CombatLogKind,
    message: string,
    extra?: {
      isCrit?: boolean;
      value?: number;
      templateKey?: CombatLogEntry['templateKey'];
      templateVars?: CombatLogEntry['templateVars'];
    },
  ): void {
    this.logs.unshift({
      id: this.logSeq++,
      timeSec: Math.round(this.elapsedCombatSec * 10) / 10,
      kind,
      message,
      isCrit: extra?.isCrit,
      value: extra?.value,
      templateKey: extra?.templateKey,
      templateVars: extra?.templateVars,
    });
    if (this.logs.length > COMBAT_CONSTANTS.maxLogEntries) {
      this.logs.length = COMBAT_CONSTANTS.maxLogEntries;
    }
  }

  private ensureStats(unit: CombatUnit): UnitDamageStats {
    let record = this.statsMap.get(unit.characterId);
    if (!record) {
      record = {
        unitId: unit.id,
        characterId: unit.characterId,
        name: unit.name,
        team: unit.team,
        damageDealt: 0,
        damageTaken: 0,
        healingDone: 0,
        shieldsGranted: 0,
        critsLanded: 0,
        kills: 0,
      };
      this.statsMap.set(unit.characterId, record);
    }
    return record;
  }

  private setUnitState(unit: CombatUnit, next: CombatState, durationMs = 0): void {
    const prev = unit.state;
    unit.state = next;
    unit.stateTimerMs = durationMs;
    if (prev !== next) {
      this.emit({ type: 'state_changed', unitId: unit.id, prev, next });
    }
  }

  private initHeroes(): void {
    this.heroes = STARTER_HERO_REGISTRY.slice(0, 5).map((heroDef, idx) => {
      const slot = COMBAT_CONSTANTS.heroSlotOffsets[idx];
      const skills = HERO_SKILLS[heroDef.id] ?? [];
      const skillCooldowns: Record<string, number> = {};
      // Slight initial offset so skills stagger dramatically across the squad
      skills.forEach((sk, sIdx) => {
        skillCooldowns[sk.id] = 1600 + idx * 650 + sIdx * 900;
      });

      this.heroBaseStats.set(heroDef.id, {
        hp: heroDef.baseStats.maxHp,
        attack: heroDef.baseStats.attack,
        defense: heroDef.baseStats.defense,
        attackSpeed: heroDef.baseStats.attackSpeed,
        critRate: heroDef.baseStats.critRate,
        critDamage: 1.75,
        resistance: 0.12,
        skillPower: 0,
        accuracy: 0,
        evasion: 0,
        healing: 0,
        elementalDamage: 0,
      });

      const unit: CombatUnit = {
        id: heroDef.id,
        characterId: heroDef.id,
        name: HERO_DISPLAY_NAMES[heroDef.id] ?? heroDef.id,
        team: 'ally',
        element: heroDef.element,
        attackStyle: heroDef.attackStyle,
        isElite: false,
        isBoss: false,
        accentHex: heroDef.accentHex,
        maxHp: heroDef.baseStats.maxHp,
        hp: heroDef.baseStats.maxHp,
        shield: 0,
        attack: heroDef.baseStats.attack,
        defense: heroDef.baseStats.defense,
        attackSpeed: heroDef.baseStats.attackSpeed,
        critRate: heroDef.baseStats.critRate,
        critDamage: 1.75,
        resistance: 0.12,
        skillPower: 0,
        accuracy: 0,
        evasion: 0,
        healingBonus: 0,
        elementalDamageBonus: 0,
        skills,
        passives: HERO_PASSIVES[heroDef.id] ?? [],
        skillCooldowns,
        statuses: [],
        state: 'Idle',
        stateTimerMs: 0,
        attackTimerMs: 500 + idx * 240,
        positionX: slot.x,
        positionY: slot.y,
        homeX: slot.x,
        homeY: slot.y,
        targetX: slot.x,
        moveSpeed: 0,
        hoverAmplitude: 0,
      };
      this.ensureStats(unit);
      return unit;
    });
    if (Object.keys(this.activeEquipmentBonuses).length > 0) {
      this.applyHeroEquipmentBonuses(this.activeEquipmentBonuses);
    }
  }

  /**
   * Recalculates all live hero attributes from immutable base stats + equipment & set bonuses.
   */
  public applyHeroEquipmentBonuses(bonuses: Record<string, HeroCombatBonus>): void {
    this.activeEquipmentBonuses = { ...bonuses };
    for (const hero of this.heroes) {
      const base = this.heroBaseStats.get(hero.characterId);
      if (!base) continue;
      const b = bonuses[hero.characterId];
      const prevMax = Math.max(1, hero.maxHp);
      const hpRatio = hero.state === 'Dead' ? 0 : Math.min(1, hero.hp / prevMax);

      hero.maxHp = Math.max(1, Math.round(base.hp + (b?.hp ?? 0)));
      if (hero.state !== 'Dead') {
        hero.hp = Math.max(1, Math.min(hero.maxHp, Math.round(hero.maxHp * hpRatio)));
      }
      hero.attack = Math.max(1, Math.round(base.attack + (b?.attack ?? 0)));
      hero.defense = Math.max(0, Math.round(base.defense + (b?.defense ?? 0)));
      hero.attackSpeed = Math.max(0.35, Math.round((base.attackSpeed + (b?.attackSpeed ?? 0)) * 100) / 100);
      hero.critRate = Math.max(0, Math.min(0.95, base.critRate + (b?.critRate ?? 0)));
      hero.critDamage = Math.max(1.2, base.critDamage + (b?.critDamage ?? 0));
      hero.resistance = Math.max(0, Math.min(0.75, base.resistance + (b?.resistance ?? 0)));
      hero.skillPower = Math.max(0, base.skillPower + (b?.skillPower ?? 0));
      hero.accuracy = Math.max(0, base.accuracy + (b?.accuracy ?? 0));
      hero.evasion = Math.max(0, Math.min(0.5, base.evasion + (b?.evasion ?? 0)));
      hero.healingBonus = Math.max(0, base.healing + (b?.healing ?? 0));
      hero.elementalDamageBonus = Math.max(0, base.elementalDamage + (b?.elementalDamage ?? 0));
    }
  }

  public getHeroes(): readonly CombatUnit[] {
    return this.heroes;
  }

  public getEnemies(): readonly CombatUnit[] {
    return this.enemies;
  }

  public getAllUnits(): readonly CombatUnit[] {
    return [...this.heroes, ...this.enemies];
  }

  public getUnitById(id: string): CombatUnit | undefined {
    return this.heroes.find((u) => u.id === id) ?? this.enemies.find((u) => u.id === id);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public setSpeed(speed: BattleSpeed): void {
    this.speed = speed;
  }

  public getSpeed(): BattleSpeed {
    return this.speed;
  }

  public getActiveEncounter(): EncounterConfig | null {
    return this.activeEncounter;
  }

  public configureEncounter(config: EncounterConfig | null): void {
    this.activeEncounter = config;
    this.encounterFinished = false;
    this.stage = config ? Math.max(1, config.stageNumber) : 1;
    this.totalDamageDealtByAllies = 0;
    this.elapsedCombatSec = 0;
    this.statsMap.clear();
    this.logs.length = 0;
    this.initHeroes();
    this.heroes.forEach((h) => this.emit({ type: 'unit_spawned', unit: h }));
    this.startWave(0);
  }

  public restartStage(): void {
    this.encounterFinished = false;
    this.stage = this.activeEncounter ? Math.max(1, this.activeEncounter.stageNumber) : 1;
    this.totalDamageDealtByAllies = 0;
    this.elapsedCombatSec = 0;
    this.statsMap.clear();
    this.logs.length = 0;
    this.initHeroes();
    this.heroes.forEach((h) => this.emit({ type: 'unit_spawned', unit: h }));
    this.startWave(0);
  }

  public advanceWave(): void {
    if (this.encounterFinished) return;
    const waves = this.getActiveWaveDefinitions();
    const nextIdx = this.waveIndex + 1;
    if (nextIdx >= waves.length) {
      if (this.activeEncounter && this.activeEncounter.loopOnVictory === false) {
        this.encounterFinished = true;
        return;
      }
      this.stage += 1;
      this.healHeroesBetweenStages();
      this.startWave(0);
    } else {
      this.startWave(nextIdx);
    }
  }

  private getActiveWaveDefinitions(): readonly WaveDefinition[] {
    const enc = this.activeEncounter;
    if (!enc) return WAVE_DEFINITIONS;

    const pool = enc.monsterPool.length > 0 ? enc.monsterPool : ['mon_gloom_hound', 'mon_wisp_stalker', 'mon_bone_sentinel'];
    const pick = (i: number) => pool[i % pool.length];
    const eliteId = enc.eliteMonsterId ?? pick(pool.length - 1);

    if (enc.mode === 'dungeon') {
      return [
        {
          waveNumber: 1,
          isBossWave: false,
          spawns: [
            { kind: 'monster', entityId: pick(0), slotOffsetX: 294, slotY: 236, spawnDelayMs: 0 },
            { kind: 'monster', entityId: pick(1), slotOffsetX: 354, slotY: 224, spawnDelayMs: 280 },
            { kind: 'monster', entityId: pick(2), slotOffsetX: 408, slotY: 234, spawnDelayMs: 560 },
          ],
        },
        {
          waveNumber: 2,
          isBossWave: true,
          spawns: [
            { kind: 'monster', entityId: pick(0), slotOffsetX: 294, slotY: 224, spawnDelayMs: 0 },
            { kind: 'monster', entityId: eliteId, isElite: true, slotOffsetX: 342, slotY: 237, spawnDelayMs: 260 },
            { kind: 'boss', entityId: enc.bossId, slotOffsetX: 422, slotY: 236, spawnDelayMs: 620 },
          ],
        },
      ];
    }

    if (enc.mode === 'tower') {
      const floor = enc.towerFloor ?? enc.stageNumber;
      const isBossFloor = floor % 5 === 0 || (enc.wavesCount ?? 1) >= 2;
      if (isBossFloor) {
        return [
          {
            waveNumber: 1,
            isBossWave: false,
            spawns: [
              { kind: 'monster', entityId: pick(0), slotOffsetX: 296, slotY: 236, spawnDelayMs: 0 },
              { kind: 'monster', entityId: eliteId, isElite: true, slotOffsetX: 358, slotY: 228, spawnDelayMs: 280 },
            ],
          },
          {
            waveNumber: 2,
            isBossWave: true,
            spawns: [
              { kind: 'monster', entityId: eliteId, isElite: true, slotOffsetX: 320, slotY: 236, spawnDelayMs: 0 },
              { kind: 'boss', entityId: enc.bossId, slotOffsetX: 416, slotY: 236, spawnDelayMs: 540 },
            ],
          },
        ];
      }
      return [
        {
          waveNumber: 1,
          isBossWave: false,
          spawns: [
            { kind: 'monster', entityId: pick(0), slotOffsetX: 294, slotY: 236, spawnDelayMs: 0 },
            { kind: 'monster', entityId: pick(1), slotOffsetX: 352, slotY: 224, spawnDelayMs: 260 },
            { kind: 'monster', entityId: eliteId, isElite: true, slotOffsetX: 412, slotY: 236, spawnDelayMs: 520 },
          ],
        },
      ];
    }

    // region_stage: 3 full waves populated from regional enemy pool & regional boss
    return [
      {
        waveNumber: 1,
        isBossWave: false,
        spawns: [
          { kind: 'monster', entityId: pick(0), slotOffsetX: 294, slotY: 236, spawnDelayMs: 0 },
          { kind: 'monster', entityId: pick(1), slotOffsetX: 356, slotY: 224, spawnDelayMs: 320 },
          { kind: 'monster', entityId: pick(0), slotOffsetX: 410, slotY: 233, spawnDelayMs: 650 },
        ],
      },
      {
        waveNumber: 2,
        isBossWave: false,
        spawns: [
          { kind: 'monster', entityId: eliteId, isElite: true, slotOffsetX: 298, slotY: 236, spawnDelayMs: 0 },
          { kind: 'monster', entityId: pick(1), slotOffsetX: 350, slotY: 231, spawnDelayMs: 320 },
          { kind: 'monster', entityId: pick(2), slotOffsetX: 400, slotY: 222, spawnDelayMs: 600 },
          { kind: 'monster', entityId: eliteId, slotOffsetX: 448, slotY: 238, spawnDelayMs: 900 },
        ],
      },
      {
        waveNumber: 3,
        isBossWave: true,
        spawns: [
          { kind: 'monster', entityId: pick(1), slotOffsetX: 296, slotY: 222, spawnDelayMs: 0 },
          { kind: 'monster', entityId: eliteId, isElite: true, slotOffsetX: 338, slotY: 237, spawnDelayMs: 320 },
          { kind: 'boss', entityId: enc.bossId, slotOffsetX: 420, slotY: 236, spawnDelayMs: 700 },
        ],
      },
    ];
  }

  private healHeroesBetweenStages(): void {
    for (const hero of this.heroes) {
      if (hero.state === 'Dead') {
        hero.hp = Math.round(hero.maxHp * 0.65);
        this.setUnitState(hero, 'Idle');
      } else {
        hero.hp = hero.maxHp;
      }
      hero.shield = 0;
      hero.statuses.length = 0;
    }
  }

  public startWave(index: number): void {
    const waves = this.getActiveWaveDefinitions();
    this.waveIndex = index % waves.length;
    const wave = waves[this.waveIndex];
    this.enemies = [];
    this.defeatedInWave = 0;
    this.totalInWave = wave.spawns.length;
    this.waveTransition = false;
    this.transitionTimerMs = 0;

    // Reset living heroes out of Victory into Idle and fire on_battle_start passives
    for (const hero of this.heroes) {
      if (hero.hp <= 0) {
        hero.hp = Math.round(hero.maxHp * 0.5);
      }
      if (hero.state !== 'Dead') {
        this.setUnitState(hero, 'Idle');
      }
      for (const passive of hero.passives) {
        if (passive.trigger === 'on_battle_start' && passive.partyShieldRatio) {
          const shieldAmount = calculateShield(hero, passive.partyShieldRatio);
          this.emit({ type: 'passive_triggered', unitId: hero.id, passiveName: passive.name });
          this.pushLog('passive', `${hero.name} triggered ${passive.name} (+${shieldAmount} shield)`, {
            value: shieldAmount,
            templateKey: 'passive_shield',
            templateVars: {
              unitId: hero.characterId,
              unit: hero.name,
              passiveId: passive.id,
              passive: passive.name,
              amount: shieldAmount,
            },
          });
          for (const ally of this.heroes) {
            if (ally.hp > 0) {
              this.applyShield(hero, ally, shieldAmount);
            }
          }
        }
      }
    }

    const hasElite = wave.spawns.some((s) => s.isElite);
    const hasBoss = wave.spawns.some((s) => s.kind === 'boss');

    this.pushLog(
      'wave',
      `Stage ${this.stage} · Wave ${this.waveIndex + 1}${hasBoss ? ' (BOSS)' : hasElite ? ' (Elite)' : ''}`,
      {
        templateKey: hasBoss ? 'wave_start_boss' : hasElite ? 'wave_start_elite' : 'wave_start',
        templateVars: { stage: this.stage, wave: this.waveIndex + 1 },
      },
    );

    this.emit({
      type: 'wave_started',
      stage: this.stage,
      wave: this.waveIndex + 1,
      totalWaves: waves.length,
      hasElite,
      hasBoss,
    });

    this.pendingSpawns = wave.spawns.map((entry) => ({
      entry,
      remainingMs: entry.spawnDelayMs,
    }));
    this.processPendingSpawns(0);
  }

  private stageScaleFactor(): number {
    const base = 1 + (this.stage - 1) * 0.28;
    return base * (this.activeEncounter?.difficultyScale ?? 1);
  }

  private spawnWaveEntry(entry: WaveSpawnEntry): void {
    const scale = this.stageScaleFactor();

    if (entry.kind === 'boss') {
      const boss = getBossById(entry.entityId) ?? BOSS_REGISTRY[0];
      const bossSkills = BOSS_SKILLS_BY_ID[boss.id] ?? BOSS_SKILLS;
      const maxHp = Math.round(boss.maxHp * scale);
      const unit: CombatUnit = {
        id: `${boss.id}_${this.seq++}`,
        characterId: boss.id,
        name: boss.name,
        team: 'enemy',
        element: boss.element,
        attackStyle: 'melee',
        isElite: false,
        isBoss: true,
        accentHex: boss.auraHex,
        maxHp,
        hp: maxHp,
        shield: Math.round(maxHp * 0.1),
        attack: Math.round(boss.attack * scale),
        defense: Math.round(30 * scale),
        attackSpeed: 0.72,
        critRate: 0.18,
        critDamage: 1.75,
        resistance: 0.18,
        skillPower: 0,
        accuracy: 0.05,
        evasion: 0.04,
        healingBonus: 0,
        elementalDamageBonus: 0,
        skills: bossSkills,
        passives: [],
        skillCooldowns: { [bossSkills[0].id]: 4200 },
        statuses: [],
        state: 'Idle',
        stateTimerMs: 0,
        attackTimerMs: 1400,
        positionX: COMBAT_CONSTANTS.enemySpawnX,
        positionY: entry.slotY,
        homeX: entry.slotOffsetX,
        homeY: entry.slotY,
        targetX: entry.slotOffsetX,
        moveSpeed: boss.walkSpeed,
        hoverAmplitude: 1,
      };
      this.enemies.push(unit);
      this.ensureStats(unit);
      this.emit({ type: 'unit_spawned', unit });
      this.setUnitState(unit, 'Moving');
      return;
    }

    const mon = getMonsterById(entry.entityId);
    if (!mon) return;
    const isElite = Boolean(entry.isElite);
    const eliteMult = isElite ? 1.55 : 1.0;
    const maxHp = Math.round(mon.maxHp * scale * eliteMult);

    const unit: CombatUnit = {
      id: `${mon.id}_${this.seq++}`,
      characterId: mon.id,
      name: isElite ? `Elite ${mon.name}` : mon.name,
      team: 'enemy',
      element: mon.element,
      attackStyle: mon.isRanged ? 'ranged' : 'melee',
      isElite,
      isBoss: false,
      accentHex: isElite ? '#f5c451' : getElementColorHex(mon.element),
      maxHp,
      hp: maxHp,
      shield: isElite ? Math.round(maxHp * 0.12) : 0,
      attack: Math.round(mon.attack * scale * (isElite ? 1.25 : 1)),
      defense: Math.round((isElite ? 22 : 10) * scale),
      attackSpeed: isElite ? 0.9 : 0.78,
      critRate: isElite ? 0.15 : 0.08,
      critDamage: 1.5,
      resistance: isElite ? 0.15 : 0.05,
      skillPower: 0,
      accuracy: isElite ? 0.03 : 0,
      evasion: isElite ? 0.04 : 0.01,
      healingBonus: 0,
      elementalDamageBonus: 0,
      skills: [],
      passives: [],
      skillCooldowns: {},
      statuses: [],
      state: 'Idle',
      stateTimerMs: 0,
      attackTimerMs: 1200 + Math.round(this.rng() * 700),
      positionX: COMBAT_CONSTANTS.enemySpawnX,
      positionY: entry.slotY,
      homeX: entry.slotOffsetX,
      homeY: entry.slotY,
      targetX: entry.slotOffsetX,
      moveSpeed: mon.walkSpeed,
      hoverAmplitude: mon.hoverAmplitude,
    };
    this.enemies.push(unit);
    this.ensureStats(unit);
    this.emit({ type: 'unit_spawned', unit });
    this.setUnitState(unit, 'Moving');
  }

  private processPendingSpawns(scaledMs: number): void {
    const remaining: typeof this.pendingSpawns = [];
    for (const item of this.pendingSpawns) {
      item.remainingMs -= scaledMs;
      if (item.remainingMs <= 0) {
        this.spawnWaveEntry(item.entry);
      } else {
        remaining.push(item);
      }
    }
    this.pendingSpawns = remaining;
  }

  /**
   * Advances simulation by deltaMs (automatically scaled by speed unless paused).
   */
  public tick(deltaMs: number): void {
    if (this.paused || this.encounterFinished) return;
    const scaledMs = deltaMs * this.speed;
    const dtSec = scaledMs / 1000;
    this.elapsedCombatSec += dtSec;

    this.processPendingSpawns(scaledMs);

    // Handle wave transition pause before advancing
    if (this.waveTransition) {
      this.transitionTimerMs -= scaledMs;
      if (this.transitionTimerMs <= 0) {
        this.advanceWave();
      }
      return;
    }

    // Update both teams
    for (const unit of this.getAllUnits()) {
      if (unit.state === 'Dead') continue;
      if (this.tickStatuses(unit, scaledMs)) continue;
      this.tickCooldownsAndStates(unit, scaledMs, dtSec);
    }

    // Check defeat fallback (auto-revive for looping modes; emit encounter_completed defeat for single-challenge runs)
    const livingAllies = this.heroes.filter((h) => h.state !== 'Dead');
    if (livingAllies.length === 0) {
      this.pushLog('wave', 'Vanguard fallen — regrouping at start of wave', {
        templateKey: 'defeat_reset',
      });
      this.emit({ type: 'defeat_reset', stage: this.stage });
      if (this.activeEncounter && this.activeEncounter.loopOnVictory === false) {
        this.encounterFinished = true;
        this.emit({
          type: 'encounter_completed',
          victory: false,
          mode: this.activeEncounter.mode,
          regionId: this.activeEncounter.regionId,
          dungeonId: this.activeEncounter.dungeonId,
          difficulty: this.activeEncounter.difficulty,
          towerFloor: this.activeEncounter.towerFloor,
          stage: this.stage,
          elapsedSec: Math.round(this.elapsedCombatSec * 10) / 10,
          bossId: this.activeEncounter.bossId,
          bossDefeated: false,
          stats: Array.from(this.statsMap.values()).filter((s) => s.team === 'ally'),
        });
        return;
      }
      this.healHeroesBetweenStages();
      this.startWave(this.waveIndex);
    }
  }

  private tickStatuses(unit: CombatUnit, scaledMs: number): boolean {
    for (let i = unit.statuses.length - 1; i >= 0; i--) {
      const st = unit.statuses[i];
      st.remainingMs -= scaledMs;

      if ((st.type === 'burn' || st.type === 'bleed') && st.tickIntervalMs > 0) {
        st.tickTimerMs -= scaledMs;
        if (st.tickTimerMs <= 0) {
          st.tickTimerMs += st.tickIntervalMs;
          const result = calculateDotDamage(st.potency, unit);
          this.applyDamageResult(
            this.getUnitById(st.sourceId),
            unit,
            result,
            st.type === 'burn' ? 'astral' : 'crimson',
            true,
          );
          if (unit.hp <= 0) return true;
        }
      }

      if (st.remainingMs <= 0) {
        unit.statuses.splice(i, 1);
        this.emit({ type: 'status_expired', targetId: unit.id, status: st.type });
      }
    }
    return false;
  }

  private tickCooldownsAndStates(unit: CombatUnit, scaledMs: number, dtSec: number): void {
    // Decrement skill cooldowns
    for (const sk of unit.skills) {
      if (unit.skillCooldowns[sk.id] > 0) {
        unit.skillCooldowns[sk.id] = Math.max(0, unit.skillCooldowns[sk.id] - scaledMs);
      }
    }

    // Timed animation state recovery (Attacking / Casting / TakingDamage)
    if (unit.stateTimerMs > 0) {
      unit.stateTimerMs -= scaledMs;
      if (unit.stateTimerMs <= 0 && unit.state !== 'Dead' && unit.state !== 'Victory') {
        const shouldMove = unit.team === 'enemy' && unit.positionX > unit.targetX;
        this.setUnitState(unit, shouldMove ? 'Moving' : 'Idle');
      }
    }

    // Enemies march from the right until reaching target formation X
    if (unit.team === 'enemy' && unit.positionX > unit.targetX && unit.state !== 'TakingDamage') {
      unit.positionX = Math.max(unit.targetX, unit.positionX - unit.moveSpeed * dtSec);
      if (unit.positionX <= unit.targetX) {
        this.setUnitState(unit, 'Idle');
      } else if (unit.state !== 'Moving') {
        this.setUnitState(unit, 'Moving');
      }
      return;
    }

    // Action cooldown tick
    const effSpeed = getEffectiveAttackSpeed(unit);
    unit.attackTimerMs -= scaledMs * effSpeed;
    if (unit.attackTimerMs > 0) return;

    // Ready to act: prefer an off-cooldown skill first
    const readySkill = unit.skills.find((sk) => (unit.skillCooldowns[sk.id] ?? 0) <= 0);
    if (readySkill && this.tryCastSkill(unit, readySkill)) {
      unit.skillCooldowns[readySkill.id] = readySkill.cooldownMs;
      unit.attackTimerMs = 1150;
      return;
    }

    // Otherwise perform a basic attack against a valid target
    const target = this.pickPrimaryTarget(unit);
    if (!target) {
      unit.attackTimerMs = 250;
      return;
    }

    this.performBasicAttack(unit, target);
    unit.attackTimerMs = 1350;
  }

  private pickPrimaryTarget(attacker: CombatUnit): CombatUnit | undefined {
    const pool =
      attacker.team === 'ally'
        ? this.enemies.filter((e) => e.state !== 'Dead' && e.positionX <= 496)
        : this.heroes.filter((h) => h.state !== 'Dead');
    if (pool.length === 0) return undefined;

    // Prefer closest target in front line
    return pool.reduce((best, curr) => {
      if (attacker.team === 'ally') {
        return curr.positionX < best.positionX ? curr : best;
      }
      return curr.positionX > best.positionX ? curr : best;
    });
  }

  private performBasicAttack(attacker: CombatUnit, target: CombatUnit): void {
    this.setUnitState(attacker, 'Attacking', 420);
    this.emit({
      type: 'attack',
      attackerId: attacker.id,
      targetId: target.id,
      style: attacker.attackStyle,
      element: attacker.element,
      accentHex: attacker.accentHex,
    });

    const result = calculateFinalDamage(attacker, target, 1.0, attacker.element, this.rng);
    this.applyDamageResult(attacker, target, result, attacker.element, false);

    // Passive on_crit trigger (e.g., Soren's Bleed)
    if (result.isCrit && target.state !== 'Dead') {
      for (const passive of attacker.passives) {
        if (passive.trigger === 'on_crit' && passive.applyStatus) {
          this.applyStatus(attacker, target, passive.applyStatus);
          this.emit({ type: 'passive_triggered', unitId: attacker.id, passiveName: passive.name });
        }
      }
    }
  }

  private tryCastSkill(caster: CombatUnit, skill: SkillDefinition): boolean {
    const opponents = (caster.team === 'ally' ? this.enemies : this.heroes).filter(
      (u) => u.state !== 'Dead' && (caster.team === 'enemy' || u.positionX <= 496),
    );
    const allies = (caster.team === 'ally' ? this.heroes : this.enemies).filter(
      (u) => u.state !== 'Dead',
    );

    let targets: CombatUnit[] = [];
    if (skill.target === 'single_enemy') {
      const t = opponents[0];
      if (!t) return false;
      targets = [t];
    } else if (skill.target === 'all_enemies') {
      if (opponents.length === 0) return false;
      targets = opponents;
    } else if (skill.target === 'lowest_ally') {
      if (allies.length === 0) return false;
      const lowest = allies.reduce((a, b) => (a.hp / a.maxHp < b.hp / b.maxHp ? a : b));
      if (skill.healRatio && lowest.hp >= lowest.maxHp * 0.96) return false;
      targets = [lowest];
    } else if (skill.target === 'all_allies') {
      if (allies.length === 0) return false;
      targets = allies;
    }

    this.setUnitState(caster, 'Casting', 540);
    this.emit({
      type: 'skill_cast',
      casterId: caster.id,
      skill,
      targetIds: targets.map((t) => t.id),
      accentHex: getElementColorHex(skill.element),
    });
    this.pushLog('skill', `${caster.name} cast ${skill.name}`);

    for (const target of targets) {
      if (skill.powerMultiplier > 0) {
        const result = calculateFinalDamage(
          caster,
          target,
          skill.powerMultiplier,
          skill.element,
          this.rng,
          true,
        );
        this.applyDamageResult(caster, target, result, skill.element, false);
      }
      if (skill.healRatio && target.state !== 'Dead') {
        const heal = calculateHealing(caster, skill.healRatio, this.rng);
        this.applyHeal(caster, target, heal.amount, heal.isCrit);
      }
      if (skill.shieldRatio && target.state !== 'Dead') {
        const amount = calculateShield(caster, skill.shieldRatio);
        this.applyShield(caster, target, amount);
      }
      if (skill.statusEffect && target.state !== 'Dead') {
        this.applyStatus(caster, target, skill.statusEffect);
      }
    }
    return true;
  }

  private applyHeal(source: CombatUnit, target: CombatUnit, amount: number, isCrit: boolean): void {
    const actual = Math.min(amount, target.maxHp - target.hp);
    target.hp = Math.min(target.maxHp, target.hp + amount);
    const stats = this.ensureStats(source);
    stats.healingDone += Math.max(0, actual);
    this.emit({ type: 'heal', sourceId: source.id, targetId: target.id, amount, isCrit });
    this.pushLog('heal', `${source.name} healed ${target.name} for +${amount}`, {
      isCrit,
      value: amount,
    });
  }

  private applyShield(source: CombatUnit, target: CombatUnit, amount: number): void {
    target.shield += amount;
    const stats = this.ensureStats(source);
    stats.shieldsGranted += amount;
    this.emit({
      type: 'shield_applied',
      sourceId: source.id,
      targetId: target.id,
      amount,
      totalShield: target.shield,
    });
    this.pushLog('shield', `${source.name} shielded ${target.name} (+${amount})`, {
      value: amount,
    });
  }

  private applyStatus(source: CombatUnit, target: CombatUnit, spec: StatusEffectSpec): void {
    const existing = target.statuses.find((s) => s.type === spec.type);
    if (existing) {
      existing.remainingMs = spec.durationMs;
      return;
    }
    target.statuses.push({
      id: `st_${this.seq++}`,
      type: spec.type,
      sourceId: source.id,
      remainingMs: spec.durationMs,
      tickIntervalMs: spec.tickIntervalMs ?? 0,
      tickTimerMs: spec.tickIntervalMs ?? 0,
      potency: spec.potency,
    });
    this.emit({ type: 'status_applied', sourceId: source.id, targetId: target.id, status: spec.type });
    this.pushLog('status', `${target.name} afflicted with ${spec.type.replace('_', ' ')}`);
  }

  private applyDamageResult(
    source: CombatUnit | undefined,
    target: CombatUnit,
    result: ReturnType<typeof calculateFinalDamage>,
    element: CombatUnit['element'],
    isDoT: boolean,
  ): void {
    if (target.state === 'Dead') return;

    if (result.evaded) {
      this.emit({
        type: 'damage',
        sourceId: source?.id ?? 'env',
        targetId: target.id,
        element,
        result,
        isDoT,
      });
      return;
    }

    target.shield = Math.max(0, target.shield - result.shieldAbsorbed);
    target.hp = Math.max(0, target.hp - result.hpLost);

    if (source) {
      const sStats = this.ensureStats(source);
      sStats.damageDealt += result.finalDamage;
      if (result.isCrit) sStats.critsLanded += 1;
      if (source.team === 'ally') {
        this.totalDamageDealtByAllies += result.finalDamage;
      }
    }
    const tStats = this.ensureStats(target);
    tStats.damageTaken += result.finalDamage;

    this.emit({
      type: 'damage',
      sourceId: source?.id ?? 'env',
      targetId: target.id,
      element,
      result,
      isDoT,
    });

    if (isDoT) {
      this.pushLog('status', `${target.name} took ${result.finalDamage} DoT damage`, {
        value: result.finalDamage,
        templateKey: 'hit',
        templateVars: {
          source: 'DoT',
          targetId: target.characterId,
          targetElite: target.isElite ? 1 : 0,
          target: target.name,
          damage: result.finalDamage,
        },
      });
    } else if (result.isCrit || target.isBoss || target.isElite) {
      const srcName = source?.name ?? 'Effect';
      this.pushLog(
        'attack',
        `${srcName} hit ${target.name} for ${result.finalDamage}${result.isCrit ? ' CRIT' : ''}${
          result.shieldAbsorbed > 0 ? ` (${result.shieldAbsorbed} blocked)` : ''
        }`,
        {
          isCrit: result.isCrit,
          value: result.finalDamage,
          templateKey: result.isCrit ? 'hit_crit' : 'hit',
          templateVars: {
            sourceId: source?.characterId ?? '',
            sourceElite: source?.isElite ? 1 : 0,
            source: srcName,
            targetId: target.characterId,
            targetElite: target.isElite ? 1 : 0,
            target: target.name,
            damage: result.finalDamage,
          },
        },
      );
    }

    if (target.hp <= 0) {
      this.handleDeath(target, source);
    } else if (!isDoT && target.state === 'Idle') {
      this.setUnitState(target, 'TakingDamage', 240);
    }
  }

  private handleDeath(unit: CombatUnit, killer?: CombatUnit): void {
    this.setUnitState(unit, 'Dead');
    this.emit({ type: 'unit_died', unitId: unit.id, killerId: killer?.id });
    this.pushLog('death', `${unit.name} defeated${killer ? ` by ${killer.name}` : ''}`, {
      templateKey: killer ? 'defeated_by' : 'defeated',
      templateVars: {
        targetId: unit.characterId,
        targetElite: unit.isElite ? 1 : 0,
        target: unit.name,
        killerId: killer?.characterId ?? '',
        killerElite: killer?.isElite ? 1 : 0,
        killer: killer?.name ?? '',
      },
    });

    if (killer) {
      this.ensureStats(killer).kills += 1;
      for (const passive of killer.passives) {
        if (passive.trigger === 'on_kill' && passive.selfHealRatio && killer.state !== 'Dead') {
          const healAmt = Math.round(killer.maxHp * passive.selfHealRatio);
          this.applyHeal(killer, killer, healAmt, false);
          this.emit({ type: 'passive_triggered', unitId: killer.id, passiveName: passive.name });
        }
      }
    }

    if (unit.team === 'enemy') {
      this.defeatedInWave += 1;
      if (this.defeatedInWave >= this.totalInWave) {
        const waves = this.getActiveWaveDefinitions();
        this.waveTransition = true;
        const isFinalWave = this.waveIndex === waves.length - 1;
        this.transitionTimerMs = isFinalWave
          ? COMBAT_CONSTANTS.loopResetDelayMs
          : COMBAT_CONSTANTS.waveAdvanceDelayMs;

        for (const hero of this.heroes) {
          if (hero.state !== 'Dead') {
            this.setUnitState(hero, 'Victory');
          }
        }

        if (isFinalWave) {
          this.emit({ type: 'stage_cleared', stage: this.stage });
          this.pushLog('wave', `Stage ${this.stage} cleared!`, {
            templateKey: 'stage_cleared',
            templateVars: { stage: this.stage },
          });
          if (this.activeEncounter) {
            if (this.activeEncounter.loopOnVictory === false) {
              this.encounterFinished = true;
            }
            this.emit({
              type: 'encounter_completed',
              victory: true,
              mode: this.activeEncounter.mode,
              regionId: this.activeEncounter.regionId,
              dungeonId: this.activeEncounter.dungeonId,
              difficulty: this.activeEncounter.difficulty,
              towerFloor: this.activeEncounter.towerFloor,
              stage: this.stage,
              elapsedSec: Math.round(this.elapsedCombatSec * 10) / 10,
              bossId: this.activeEncounter.bossId,
              bossDefeated: this.enemies.some((e) => e.isBoss && e.state === 'Dead'),
              stats: Array.from(this.statsMap.values()).filter((s) => s.team === 'ally'),
            });
          }
        } else {
          this.emit({ type: 'wave_cleared', stage: this.stage, wave: this.waveIndex + 1 });
          this.pushLog('wave', `Wave ${this.waveIndex + 1} cleared!`, {
            templateKey: 'wave_cleared',
            templateVars: { wave: this.waveIndex + 1 },
          });
        }
      }
    }
  }

  public getHudSnapshot(): CombatHudSnapshot {
    const activeBoss = this.enemies.find((e) => e.isBoss && e.state !== 'Dead');
    const alliesAlive = this.heroes.filter((h) => h.state !== 'Dead').length;
    const dps = this.elapsedCombatSec > 0.5 ? Math.round(this.totalDamageDealtByAllies / this.elapsedCombatSec) : 0;
    const waves = this.getActiveWaveDefinitions();

    return {
      stage: this.stage,
      wave: this.waveIndex + 1,
      totalWaves: waves.length,
      defeatedInWave: this.defeatedInWave,
      totalInWave: this.totalInWave,
      waveTransition: this.waveTransition,
      encounterMode: this.activeEncounter?.mode ?? 'campaign',
      regionId: this.activeEncounter?.regionId,
      dungeonId: this.activeEncounter?.dungeonId,
      dungeonDifficulty: this.activeEncounter?.difficulty,
      towerFloor: this.activeEncounter?.towerFloor,
      boss: activeBoss
        ? {
            characterId: activeBoss.characterId,
            name: activeBoss.name,
            hp: Math.max(0, Math.round(activeBoss.hp)),
            maxHp: activeBoss.maxHp,
            shield: Math.round(activeBoss.shield),
          }
        : null,
      alliesAlive,
      alliesTotal: this.heroes.length,
      dpsEstimate: dps,
      heroes: this.heroes.map((h) => ({
        id: h.id,
        characterId: h.characterId,
        name: h.name,
        hp: Math.max(0, Math.round(h.hp)),
        maxHp: h.maxHp,
        shield: Math.round(h.shield),
        attack: h.attack,
        defense: h.defense,
        attackSpeed: h.attackSpeed,
        critRate: h.critRate,
        critDamage: h.critDamage,
        skillPower: h.skillPower,
        accuracy: h.accuracy,
        evasion: h.evasion,
        healingBonus: h.healingBonus,
        elementalDamageBonus: h.elementalDamageBonus,
        resistance: h.resistance,
        combatPower: Math.round(
          h.maxHp * 0.45 +
            h.attack * 6.5 +
            h.defense * 4.2 +
            h.attackSpeed * 85 +
            h.critRate * 420 +
            (h.critDamage - 1.75) * 180 +
            h.skillPower * 260 +
            h.accuracy * 190 +
            h.evasion * 190 +
            h.healingBonus * 210 +
            h.elementalDamageBonus * 240 +
            (h.resistance - 0.12) * 250,
        ),
        state: h.state,
        level: 1,
      })),
      stats: Array.from(this.statsMap.values())
        .filter((s) => s.team === 'ally')
        .sort((a, b) => b.damageDealt - a.damageDealt),
      recentLogs: this.logs.slice(0, 24),
    };
  }
}

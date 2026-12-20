import { createStableId } from '../../shared/ids';
import { CURRENT_SCHEMA_VERSION } from './schemaVersion';
import type { DatabaseEnvelope, MigrationReport, SchemaMigration } from './types';

/**
 * Ordered, deterministic migration registry.
 * Future stages append new migrations without mutating existing entries.
 */
export const SCHEMA_MIGRATIONS: readonly SchemaMigration[] = [
  {
    id: createStableId('mig', '0001_initial_stage_01_foundation'),
    fromVersion: 0,
    toVersion: 1,
    description: 'Initialize player envelope, settings defaults, and stable collection keys.',
    migrate(snapshot) {
      return {
        ...snapshot,
        settings: snapshot.settings ?? {},
        heroes: snapshot.heroes ?? [],
        inventory: snapshot.inventory ?? [],
      };
    },
  },
  {
    id: createStableId('mig', '0002_stage_08_cloud_save_envelope'),
    fromVersion: 1,
    toVersion: 2,
    description: 'Upgrade save envelope to v2 with revision tracking, formation, region progress, and vault placeholders.',
    migrate(snapshot) {
      const existingFormation = Array.isArray(snapshot.formation) ? snapshot.formation : [
        'hero_lyra_crimson',
        'hero_kael_shadow',
        'hero_soren_gale',
        'hero_mira_thorn',
        'hero_vael_astral',
      ];
      return {
        ...snapshot,
        revision: typeof snapshot.revision === 'number' && snapshot.revision >= 0 ? snapshot.revision : 0,
        activeBiome: typeof snapshot.activeBiome === 'string' ? snapshot.activeBiome : 'ruined_village',
        formation: existingFormation,
        regionProgress:
          snapshot.regionProgress && typeof snapshot.regionProgress === 'object'
            ? snapshot.regionProgress
            : {
                ruined_village: { unlocked: true, highestStage: 1, highestWave: 1 },
              },
        currencies:
          snapshot.currencies && typeof snapshot.currencies === 'object'
            ? snapshot.currencies
            : { gold: 0, gems: 0, obsidianShards: 0, roseEssence: 0, voidDust: 0 },
        heroCollection: Array.isArray(snapshot.heroCollection) ? snapshot.heroCollection : existingFormation,
        heroLevels:
          snapshot.heroLevels && typeof snapshot.heroLevels === 'object' ? snapshot.heroLevels : {},
        equipment:
          snapshot.equipment && typeof snapshot.equipment === 'object' ? snapshot.equipment : {},
        forge:
          snapshot.forge && typeof snapshot.forge === 'object'
            ? snapshot.forge
            : { level: 1, totalCrafts: 0, unlockedRecipes: [] },
        quests:
          snapshot.quests && typeof snapshot.quests === 'object' ? snapshot.quests : {},
        achievements: Array.isArray(snapshot.achievements) ? snapshot.achievements : [],
        dungeons:
          snapshot.dungeons && typeof snapshot.dungeons === 'object'
            ? snapshot.dungeons
            : { highestFloor: 0, clearedIds: [] },
        pets:
          snapshot.pets && typeof snapshot.pets === 'object'
            ? snapshot.pets
            : { ownedIds: [], activePetId: null },
        events:
          snapshot.events && typeof snapshot.events === 'object'
            ? snapshot.events
            : { participatedIds: [], claimedMilestoneIds: [] },
        guild:
          snapshot.guild && typeof snapshot.guild === 'object' ? snapshot.guild : null,
        claimedRewardIds: Array.isArray(snapshot.claimedRewardIds) ? snapshot.claimedRewardIds : [],
      };
    },
  },
];

export function runPendingMigrations(
  envelope: DatabaseEnvelope,
  targetVersion: number = CURRENT_SCHEMA_VERSION,
): { envelope: DatabaseEnvelope; report: MigrationReport } {
  let version = envelope.schemaVersion;
  let payload = { ...envelope.payload };
  const appliedIds: SchemaMigration['id'][] = [];

  const applicable = SCHEMA_MIGRATIONS.filter(
    (m) => m.fromVersion >= version && m.toVersion <= targetVersion,
  ).sort((a, b) => a.fromVersion - b.fromVersion);

  for (const migration of applicable) {
    if (migration.fromVersion === version) {
      payload = migration.migrate(payload);
      version = migration.toVersion;
      appliedIds.push(migration.id);
    }
  }

  return {
    envelope: {
      ...envelope,
      schemaVersion: version,
      updatedAt: new Date().toISOString(),
      payload,
    },
    report: {
      fromVersion: envelope.schemaVersion,
      toVersion: version,
      appliedIds,
    },
  };
}

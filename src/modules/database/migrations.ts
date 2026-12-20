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

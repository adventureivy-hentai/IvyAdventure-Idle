import type { MigrationId } from '../../shared/ids';

export interface SchemaMigration {
  readonly id: MigrationId;
  readonly fromVersion: number;
  readonly toVersion: number;
  readonly description: string;
  readonly appliedAt?: string;
  migrate(snapshot: Record<string, unknown>): Record<string, unknown>;
}

export interface DatabaseEnvelope<TPayload = Record<string, unknown>> {
  schemaVersion: number;
  engine: 'local' | 'firestore' | 'sql';
  updatedAt: string;
  payload: TPayload;
}

export interface MigrationReport {
  fromVersion: number;
  toVersion: number;
  appliedIds: readonly MigrationId[];
}

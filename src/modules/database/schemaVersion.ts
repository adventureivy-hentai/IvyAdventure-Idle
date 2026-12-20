export const CURRENT_SCHEMA_VERSION = 1;

export const SCHEMA_COLLECTIONS = [
  'players',
  'player_heroes',
  'inventory_items',
  'equipped_gear',
  'forge_logs',
  'progression_state',
  'quest_progress',
  'dungeon_runs',
  'pets',
  'guilds',
  'event_states',
  'economy_ledger',
  'audit_admin',
] as const;

export type SchemaCollectionName = (typeof SCHEMA_COLLECTIONS)[number];

export const CURRENT_SCHEMA_VERSION = 2;

export const SCHEMA_COLLECTIONS = [
  'users',
  'usernames',
  'admins',
  'players/saves/core',
  'players/vault/state',
  'players/reward_claims',
  'game_definitions',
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

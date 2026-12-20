/**
 * Stable branded identifier helpers for IvyAdventure: Dark Idle Legends.
 * Every game entity uses a deterministic, human-readable namespaced ID
 * so future database migrations and cross-system references never drift.
 */

export type EntityPrefix =
  | 'hero'
  | 'mon'
  | 'boss'
  | 'biome'
  | 'item'
  | 'eqp'
  | 'forge'
  | 'quest'
  | 'dng'
  | 'pet'
  | 'guild'
  | 'evt'
  | 'cur'
  | 'anim'
  | 'vfx'
  | 'usr'
  | 'mig';

export type StableId<P extends EntityPrefix = EntityPrefix> = `${P}_${string}`;

export function createStableId<P extends EntityPrefix>(prefix: P, slug: string): StableId<P> {
  const normalized = slug.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_');
  return `${prefix}_${normalized}`;
}

export type HeroId = StableId<'hero'>;
export type MonsterId = StableId<'mon'>;
export type BossId = StableId<'boss'>;
export type BiomeId = StableId<'biome'>;
export type ItemId = StableId<'item'>;
export type EquipmentId = StableId<'eqp'>;
export type RecipeId = StableId<'forge'>;
export type QuestId = StableId<'quest'>;
export type DungeonId = StableId<'dng'>;
export type PetId = StableId<'pet'>;
export type GuildId = StableId<'guild'>;
export type EventId = StableId<'evt'>;
export type CurrencyId = StableId<'cur'>;
export type AnimationId = StableId<'anim'>;
export type VfxId = StableId<'vfx'>;
export type UserId = StableId<'usr'>;
export type MigrationId = StableId<'mig'>;

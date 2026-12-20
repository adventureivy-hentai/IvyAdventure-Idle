export type AppScreen = 'loading' | 'menu' | 'app';

export type NavSection =
  | 'battlefield'
  | 'dungeons'
  | 'tower'
  | 'boss'
  | 'exploration'
  | 'quests'
  | 'heroes'
  | 'collection'
  | 'inventory'
  | 'forge'
  | 'pets'
  | 'events'
  | 'shop'
  | 'abyss'
  | 'friends'
  | 'guilds'
  | 'chat'
  | 'marketplace'
  | 'ranking'
  | 'account'
  | 'sprite_lab'
  | 'settings'
  | 'admin';

export type SupportedLocale = 'en' | 'pt-BR' | 'es';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type ElementType = 'shadow' | 'crimson' | 'astral' | 'arcane' | 'void';

export type FxIntensity = 'low' | 'normal' | 'high';

export type BattleSpeed = 1 | 2 | 3;

export interface GameSettings {
  locale: SupportedLocale;
  audioEnabled: boolean;
  scanlinesEnabled: boolean;
  reducedMotion: boolean;
  fxIntensity: FxIntensity;
  battleSpeed: BattleSpeed;
}

export interface ModuleBlueprint {
  readonly id: string;
  readonly navKey: NavSection;
  readonly stageLabel: string;
  readonly status: 'active' | 'foundation';
  readonly schemaCollection: string;
  readonly entities: readonly string[];
}

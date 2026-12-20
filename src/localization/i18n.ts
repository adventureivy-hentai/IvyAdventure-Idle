import type { SupportedLocale } from '../shared/types';
import {
  interpolateTemplate,
  lookupPathWithFallback,
  resolveWithEnglishFallback,
} from './fallback';
import { en } from './en';
import { ptBR } from './pt-BR';
import { es } from './es';
import type { TranslationDictionary } from './types';

export const DEFAULT_LOCALE: SupportedLocale = 'en';

export const LOCALE_DICTIONARIES: Record<SupportedLocale, TranslationDictionary> = {
  en,
  'pt-BR': resolveWithEnglishFallback(en as unknown as Record<string, unknown>, ptBR as unknown as Record<string, unknown>) as unknown as TranslationDictionary,
  es: resolveWithEnglishFallback(en as unknown as Record<string, unknown>, es as unknown as Record<string, unknown>) as unknown as TranslationDictionary,
};

export const AVAILABLE_LOCALES: readonly { code: SupportedLocale; label: string; short: string }[] = [
  { code: 'en', label: en.meta.localeName, short: en.meta.shortCode },
  { code: 'pt-BR', label: ptBR.meta.localeName, short: ptBR.meta.shortCode },
  { code: 'es', label: es.meta.localeName, short: es.meta.shortCode },
];

let activeLocale: SupportedLocale = DEFAULT_LOCALE;

export function getActiveLocale(): SupportedLocale {
  return activeLocale;
}

export function setActiveLocale(locale: SupportedLocale): void {
  activeLocale = locale in LOCALE_DICTIONARIES ? locale : DEFAULT_LOCALE;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = activeLocale;
  }
}

export function getDictionary(locale: SupportedLocale = activeLocale): TranslationDictionary {
  return LOCALE_DICTIONARIES[locale] ?? en;
}

export function translate(
  path: string,
  vars?: Record<string, string | number>,
  locale: SupportedLocale = activeLocale,
): string {
  const target = getDictionary(locale) as unknown as Record<string, unknown>;
  const fallback = en as unknown as Record<string, unknown>;
  const template = lookupPathWithFallback(target, fallback, path);
  return interpolateTemplate(template, vars);
}

/** Resolves a display name for a hero, monster, or boss using its permanent ID. */
export function translateEntityName(
  characterId: string,
  fallbackName: string,
  locale: SupportedLocale = activeLocale,
  isElite = false,
): string {
  const dict = getDictionary(locale);
  const heroEntry = (dict.heroes.roster as Record<string, { name: string } | undefined>)[characterId];
  if (heroEntry) return heroEntry.name;

  const bossName = dict.bosses.names[characterId];
  if (bossName) return bossName;

  const monName = dict.monsters.names[characterId];
  if (monName) return isElite ? `${dict.monsters.elitePrefix} ${monName}` : monName;

  return isElite ? `${dict.monsters.elitePrefix} ${fallbackName}` : fallbackName;
}

/** Resolves a display name for an item definition using its permanent localeKey. */
export function translateItemName(
  itemId: string,
  localeKey: string,
  locale: SupportedLocale = activeLocale,
): string {
  const dict = getDictionary(locale);
  const localized = (dict.inventoryUi.itemNames as Record<string, string | undefined>)[localeKey];
  if (localized) return localized;
  const fallback = (en.inventoryUi.itemNames as Record<string, string | undefined>)[localeKey];
  return fallback ?? itemId;
}

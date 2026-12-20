import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { SupportedLocale } from '../../shared/types';
import { en } from './locales/en';
import { ptBR } from './locales/pt-BR';
import { es } from './locales/es';
import type { I18nContextValue, TranslationDictionary } from './types';

export const LOCALE_DICTIONARIES: Record<SupportedLocale, TranslationDictionary> = {
  en,
  'pt-BR': ptBR,
  es,
};

export const AVAILABLE_LOCALES: readonly { code: SupportedLocale; label: string; short: string }[] = [
  { code: 'en', label: en.meta.localeName, short: en.meta.shortCode },
  { code: 'pt-BR', label: ptBR.meta.localeName, short: ptBR.meta.shortCode },
  { code: 'es', label: es.meta.localeName, short: es.meta.shortCode },
];

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  locale: SupportedLocale;
  onChangeLocale: (locale: SupportedLocale) => void;
  children: ReactNode;
}

export function I18nProvider({ locale, onChangeLocale, children }: I18nProviderProps) {
  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      dict: LOCALE_DICTIONARIES[locale] ?? en,
      setLocale: onChangeLocale,
      locales: AVAILABLE_LOCALES,
    }),
    [locale, onChangeLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}

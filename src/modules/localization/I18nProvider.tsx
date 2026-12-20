import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import type { SupportedLocale } from '../../shared/types';
import {
  AVAILABLE_LOCALES,
  DEFAULT_LOCALE,
  LOCALE_DICTIONARIES,
  formatLocaleCurrency,
  formatLocaleDate,
  formatLocaleDecimal,
  formatLocaleDurationSec,
  formatLocaleNumber,
  formatLocalePercent,
  getDictionary,
  setActiveLocale,
  translate,
  type I18nContextValue,
} from '../../localization';

export { AVAILABLE_LOCALES, DEFAULT_LOCALE, LOCALE_DICTIONARIES };

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  locale: SupportedLocale;
  onChangeLocale: (locale: SupportedLocale) => void;
  children: ReactNode;
}

export function I18nProvider({ locale, onChangeLocale, children }: I18nProviderProps) {
  useEffect(() => {
    setActiveLocale(locale);
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const safeLocale: SupportedLocale = locale in LOCALE_DICTIONARIES ? locale : DEFAULT_LOCALE;
    return {
      locale: safeLocale,
      dict: getDictionary(safeLocale),
      setLocale: onChangeLocale,
      locales: AVAILABLE_LOCALES,
      t: (path, vars) => translate(path, vars, safeLocale),
      formatNumber: (v, opts) => formatLocaleNumber(v, safeLocale, opts),
      formatDecimal: (v, digits) => formatLocaleDecimal(v, safeLocale, digits),
      formatPercent: (ratio, digits) => formatLocalePercent(ratio, safeLocale, digits),
      formatCurrency: (amount, label) => formatLocaleCurrency(amount, label, safeLocale),
      formatDurationSec: (sec, digits) => formatLocaleDurationSec(sec, safeLocale, digits),
      formatDate: (v, opts) => formatLocaleDate(v, safeLocale, opts),
    };
  }, [locale, onChangeLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}

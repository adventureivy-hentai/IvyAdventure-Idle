import type { SupportedLocale } from '../shared/types';

function toIntlLocale(locale: SupportedLocale): string {
  switch (locale) {
    case 'pt-BR':
      return 'pt-BR';
    case 'es':
      return 'es-ES';
    default:
      return 'en-US';
  }
}

export function formatLocaleNumber(
  value: number,
  locale: SupportedLocale,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(toIntlLocale(locale), options).format(value);
}

export function formatLocaleDecimal(
  value: number,
  locale: SupportedLocale,
  digits = 2,
): string {
  return new Intl.NumberFormat(toIntlLocale(locale), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatLocalePercent(
  ratio: number,
  locale: SupportedLocale,
  digits = 0,
): string {
  return new Intl.NumberFormat(toIntlLocale(locale), {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(ratio);
}

export function formatLocaleCurrency(
  amount: number,
  currencyLabel: string,
  locale: SupportedLocale,
): string {
  return `${formatLocaleNumber(amount, locale)} ${currencyLabel}`;
}

export function formatLocaleDurationSec(
  seconds: number,
  locale: SupportedLocale,
  digits = 1,
): string {
  return `${formatLocaleDecimal(seconds, locale, digits)}s`;
}

export function formatLocaleDate(
  value: Date | string | number,
  locale: SupportedLocale,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: 'medium',
    timeStyle: 'short',
  },
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(toIntlLocale(locale), options).format(date);
}

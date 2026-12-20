import type { DeepPartial } from './types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Recursively merges a partial locale override on top of the English base dictionary,
 * guaranteeing that any missing key cleanly falls back to English.
 */
export function resolveWithEnglishFallback<T extends Record<string, unknown>>(
  base: T,
  override?: DeepPartial<T>,
): T {
  if (!override) return base;
  const result: Record<string, unknown> = { ...base };
  for (const key of Object.keys(override)) {
    const baseVal = base[key];
    const overrideVal = (override as Record<string, unknown>)[key];
    if (overrideVal === undefined || overrideVal === null || overrideVal === '') {
      continue;
    }
    if (isPlainObject(baseVal) && isPlainObject(overrideVal)) {
      result[key] = resolveWithEnglishFallback(baseVal, overrideVal as DeepPartial<typeof baseVal>);
    } else {
      result[key] = overrideVal;
    }
  }
  return result as T;
}

export function interpolateTemplate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    const val = vars[key];
    return val !== undefined ? String(val) : `{${key}}`;
  });
}

export function lookupPathWithFallback(
  target: Record<string, unknown>,
  fallback: Record<string, unknown>,
  path: string,
): string {
  const parts = path.split('.');
  let curTarget: unknown = target;
  let curFallback: unknown = fallback;

  for (const part of parts) {
    curTarget = isPlainObject(curTarget) ? curTarget[part] : undefined;
    curFallback = isPlainObject(curFallback) ? curFallback[part] : undefined;
  }

  if (typeof curTarget === 'string' && curTarget.length > 0) return curTarget;
  if (typeof curFallback === 'string') return curFallback;
  return path;
}

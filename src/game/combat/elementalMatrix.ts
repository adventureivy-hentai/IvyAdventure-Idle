import type { ElementType } from '../../shared/types';

/**
 * Rock-paper-scissors elemental affinity table for gothic dark fantasy elements.
 * - crimson beats shadow
 * - shadow beats astral
 * - astral beats crimson
 * - arcane and void trade mutual bonus pressure against each other
 */
const ADVANTAGE_MAP: Record<ElementType, ElementType> = {
  crimson: 'shadow',
  shadow: 'astral',
  astral: 'crimson',
  arcane: 'void',
  void: 'arcane',
};

export function getElementalMultiplier(attacker: ElementType, defender: ElementType): number {
  if (ADVANTAGE_MAP[attacker] === defender) return 1.25;
  if (ADVANTAGE_MAP[defender] === attacker) return 0.85;
  return 1.0;
}

export function getElementColorHex(element: ElementType): string {
  switch (element) {
    case 'crimson':
      return '#f472b6';
    case 'astral':
      return '#38bdf8';
    case 'shadow':
      return '#c084fc';
    case 'arcane':
      return '#a78bfa';
    case 'void':
      return '#fb7185';
  }
}

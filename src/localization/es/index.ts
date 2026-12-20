import type { TranslationDictionary } from '../types';
import { esUi } from './ui';
import { esCatalog } from './catalog';
import { esSystems } from './systems';
import { esProgression } from './progression';

export const es: TranslationDictionary = {
  ...esUi,
  ...esCatalog,
  ...esSystems,
  ...esProgression,
};

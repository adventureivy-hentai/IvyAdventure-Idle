import type { TranslationDictionary } from '../types';
import { enUi } from './ui';
import { enCatalog } from './catalog';
import { enSystems } from './systems';
import { enProgression } from './progression';

export const en: TranslationDictionary = {
  ...enUi,
  ...enCatalog,
  ...enSystems,
  ...enProgression,
};

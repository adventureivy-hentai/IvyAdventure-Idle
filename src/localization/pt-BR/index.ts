import type { TranslationDictionary } from '../types';
import { ptBRUi } from './ui';
import { ptBRCatalog } from './catalog';
import { ptBRSystems } from './systems';
import { ptBRProgression } from './progression';

export const ptBR: TranslationDictionary = {
  ...ptBRUi,
  ...ptBRCatalog,
  ...ptBRSystems,
  ...ptBRProgression,
};

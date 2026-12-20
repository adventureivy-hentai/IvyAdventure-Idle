import type { BiomeId } from '../../shared/ids';

export type BiomeKey =
  | 'ruined_village'
  | 'dark_castle'
  | 'cursed_forest'
  | 'ancient_ruins'
  | 'magical_dungeon';

export interface BiomeDefinition {
  readonly id: BiomeId;
  readonly key: BiomeKey;
  readonly skyTop: string;
  readonly skyMid: string;
  readonly skyHorizon: string;
  readonly cloudColor: string;
  readonly cloudHighlight: string;
  readonly moonCore: string;
  readonly moonHalo: string;
  readonly farSilhouette: string;
  readonly midSilhouette: string;
  readonly buildingColor: string;
  readonly roofColor: string;
  readonly windowGlow: string;
  readonly windowAltGlow: string;
  readonly floraColor: string;
  readonly floraGlow: string;
  readonly bridgeTop: string;
  readonly bridgeEdge: string;
  readonly bridgeBrick: string;
  readonly fogColor: string;
  readonly lanternGlow: string;
  readonly particleColors: readonly string[];
  readonly accentRune: string;
}

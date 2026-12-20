import type { BiomeId } from '../../shared/ids';

export interface ProgressionState {
  readonly chapter: number;
  readonly stage: number;
  readonly wave: number;
  readonly activeBiomeId: BiomeId;
  readonly highestClearedStage: number;
  readonly lastOfflineClaimAt?: string;
}

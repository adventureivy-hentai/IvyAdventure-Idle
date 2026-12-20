import type { CurrencyId } from '../../shared/ids';

export interface CurrencyDefinition {
  readonly id: CurrencyId;
  readonly isPremium: boolean;
  readonly maxBalance: number;
}

export interface LedgerEntry {
  readonly entryId: string;
  readonly currencyId: CurrencyId;
  readonly delta: number;
  readonly reason: string;
  readonly createdAt: string;
}

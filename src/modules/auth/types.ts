import type { UserId } from '../../shared/ids';

export type AccountRole = 'player' | 'moderator' | 'admin';

export interface PlayerSession {
  readonly userId: UserId;
  readonly displayName: string;
  readonly role: AccountRole;
  readonly isGuest: boolean;
}

import type { GuildId, UserId } from '../../shared/ids';

export type GuildRole = 'leader' | 'officer' | 'member';

export interface GuildMemberRecord {
  readonly userId: UserId;
  readonly role: GuildRole;
  readonly joinedAt: string;
  readonly weeklyContribution: number;
}

export interface GuildSummary {
  readonly id: GuildId;
  readonly name: string;
  readonly level: number;
  readonly membersCount: number;
  readonly maxMembers: number;
}

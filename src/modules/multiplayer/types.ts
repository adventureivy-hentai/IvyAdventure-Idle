import type { UserId } from '../../shared/ids';

export type MultiplayerMode = 'co_op_raid' | 'arena_async' | 'world_boss';

export interface MultiplayerRoomSnapshot {
  readonly roomId: string;
  readonly mode: MultiplayerMode;
  readonly hostUserId: UserId;
  readonly participantIds: readonly UserId[];
  readonly maxParticipants: number;
}

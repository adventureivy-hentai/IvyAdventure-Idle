export type AdminPermission =
  | 'content.read'
  | 'content.write'
  | 'economy.audit'
  | 'players.moderate'
  | 'events.schedule';

export interface AdminAuditEntry {
  readonly id: string;
  readonly actorId: string;
  readonly permission: AdminPermission;
  readonly summary: string;
  readonly createdAt: string;
}

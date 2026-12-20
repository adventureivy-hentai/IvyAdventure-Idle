import type { EventId } from '../../shared/ids';

export interface LiveEventSchedule {
  readonly id: EventId;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly themeKey: string;
}

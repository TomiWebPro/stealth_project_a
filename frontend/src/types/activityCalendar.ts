/**
 * Authoritative activity calendar contracts.
 * Mirrors backend/app/schemas/activity_calendar.py — do not change one side without the other.
 */

import type { ActivityKindCount } from "./activityStats";
import type { Timestamp } from "./common";

/** Activity recorded on one UTC calendar day (YYYY-MM-DD). */
export interface ActivityCalendarDay {
  date: string;
  count: number;
  by_kind?: ActivityKindCount[];
}

/** Newest-first page of active days plus whole-scope activity totals. */
export interface ActivityCalendar {
  days?: ActivityCalendarDay[];
  total: number;
  total_events: number;
  by_kind?: ActivityKindCount[];
  newest_event_at?: Timestamp | null;
  generated_at: Timestamp;
}

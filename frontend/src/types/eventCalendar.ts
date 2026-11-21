/**
 * Authoritative job event calendar contracts.
 * Mirrors backend/app/schemas/event_calendar.py — do not change one side without the other.
 */

import type { EventTypeCount } from "./eventStats";
import type { Timestamp } from "./common";

/** Job events emitted on one UTC calendar day (YYYY-MM-DD). */
export interface EventCalendarDay {
  date: string;
  count: number;
  by_type?: EventTypeCount[];
}

/** Newest-first page of active days plus whole-scope event totals. */
export interface EventCalendar {
  days?: EventCalendarDay[];
  total: number;
  total_events: number;
  by_type?: EventTypeCount[];
  newest_event_at?: Timestamp | null;
  generated_at: Timestamp;
}

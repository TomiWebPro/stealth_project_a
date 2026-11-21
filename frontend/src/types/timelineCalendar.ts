/**
 * Authoritative timeline activity calendar contracts.
 * Mirrors backend/app/schemas/timeline_calendar.py — do not change one side without the other.
 */

import type { TimelineKindCount } from "./timeline";
import type { Timestamp } from "./common";

/** Activity recorded on one UTC calendar day (YYYY-MM-DD). */
export interface TimelineCalendarDay {
  date: string;
  count: number;
  by_kind?: TimelineKindCount[];
}

/** Newest-first page of active days plus whole-scope activity totals. */
export interface TimelineCalendar {
  days?: TimelineCalendarDay[];
  total: number;
  total_entries: number;
  by_kind?: TimelineKindCount[];
  newest_entry_at?: Timestamp | null;
  generated_at: Timestamp;
}

/**
 * Authoritative tag calendar contracts.
 * Mirrors backend/app/schemas/tag_calendar.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";

/** Tags last applied on a day, attributed to one project. */
export interface TagCalendarProjectCount {
  project_id: Uuid;
  tags: number;
}

/** Tags last applied on one UTC calendar day (YYYY-MM-DD). */
export interface TagCalendarDay {
  date: string;
  count: number;
  by_project?: TagCalendarProjectCount[];
}

/** Newest-first page of active days plus whole-scope tag totals. */
export interface TagCalendar {
  days?: TagCalendarDay[];
  total: number;
  total_tags: number;
  by_project?: TagCalendarProjectCount[];
  newest_tag_at?: Timestamp | null;
  generated_at: Timestamp;
}

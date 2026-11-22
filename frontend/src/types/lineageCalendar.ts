/**
 * Authoritative asset lineage calendar contracts.
 * Mirrors backend/app/schemas/lineage_calendar.py — do not change one side without the other.
 */

import type { LineageTypeCount } from "./lineageStats";
import type { Timestamp } from "./common";

/** Typed relationships recorded on one UTC calendar day (YYYY-MM-DD). */
export interface LineageCalendarDay {
  date: string;
  count: number;
  by_type?: LineageTypeCount[];
}

/** Newest-first page of active days plus whole-scope lineage totals. */
export interface LineageCalendar {
  days?: LineageCalendarDay[];
  total: number;
  total_relationships: number;
  by_type?: LineageTypeCount[];
  newest_relationship_at?: Timestamp | null;
  generated_at: Timestamp;
}

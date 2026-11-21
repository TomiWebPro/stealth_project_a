/**
 * Authoritative asset version calendar contracts.
 * Mirrors backend/app/schemas/version_calendar.py — do not change one side without the other.
 */

import type { VersionNumberCount } from "./versionStats";
import type { Timestamp } from "./common";

/** Version records created on one UTC calendar day (YYYY-MM-DD). */
export interface VersionCalendarDay {
  date: string;
  count: number;
  by_version?: VersionNumberCount[];
}

/** Newest-first page of active days plus whole-scope version totals. */
export interface VersionCalendar {
  days?: VersionCalendarDay[];
  total: number;
  total_versions: number;
  by_version?: VersionNumberCount[];
  newest_version_at?: Timestamp | null;
  generated_at: Timestamp;
}

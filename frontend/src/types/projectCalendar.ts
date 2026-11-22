/**
 * Authoritative project calendar contracts.
 * Mirrors backend/app/schemas/project_calendar.py — do not change one side without the other.
 */

import type { ProjectLifecycleCount } from "./projectStats";
import type { Timestamp } from "./common";

/** Projects recorded on one UTC calendar day (YYYY-MM-DD). */
export interface ProjectCalendarDay {
  date: string;
  count: number;
  by_lifecycle?: ProjectLifecycleCount[];
}

/** Newest-first page of active days plus whole-scope project totals. */
export interface ProjectCalendar {
  days?: ProjectCalendarDay[];
  total: number;
  total_projects: number;
  by_lifecycle?: ProjectLifecycleCount[];
  newest_project_at?: Timestamp | null;
  generated_at: Timestamp;
}

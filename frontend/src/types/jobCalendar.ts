/**
 * Authoritative job calendar contracts.
 * Mirrors backend/app/schemas/job_calendar.py — do not change one side without the other.
 */

import type { JobStatusCount } from "./jobStats";
import type { Timestamp } from "./common";

/** Jobs recorded on one UTC calendar day (YYYY-MM-DD). */
export interface JobCalendarDay {
  date: string;
  count: number;
  by_status?: JobStatusCount[];
}

/** Newest-first page of active days plus whole-scope job totals. */
export interface JobCalendar {
  days?: JobCalendarDay[];
  total: number;
  total_jobs: number;
  by_status?: JobStatusCount[];
  newest_job_at?: Timestamp | null;
  generated_at: Timestamp;
}

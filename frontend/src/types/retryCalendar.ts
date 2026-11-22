/**
 * Authoritative job retry calendar contracts.
 * Mirrors backend/app/schemas/retry_calendar.py — do not change one side without the other.
 */

import type { RetryStatusCount } from "./retryStats";
import type { Timestamp } from "./common";

/** Retried jobs recorded on one UTC calendar day (YYYY-MM-DD). */
export interface RetryCalendarDay {
  date: string;
  count: number;
  by_status?: RetryStatusCount[];
}

/** Newest-first page of active days plus whole-scope retry totals. */
export interface RetryCalendar {
  days?: RetryCalendarDay[];
  total: number;
  total_jobs: number;
  total_retries: number;
  by_status?: RetryStatusCount[];
  newest_retry_at?: Timestamp | null;
  generated_at: Timestamp;
}

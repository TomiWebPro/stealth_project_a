/**
 * Authoritative upload-ticket calendar contracts.
 * Mirrors backend/app/schemas/upload_calendar.py — do not change one side without the other.
 */

import type { UploadStatusCount } from "./uploadStats";
import type { Timestamp } from "./common";

/** Upload tickets recorded on one UTC calendar day (YYYY-MM-DD). */
export interface UploadCalendarDay {
  date: string;
  count: number;
  by_status?: UploadStatusCount[];
}

/** Newest-first page of active days plus whole-scope ticket totals. */
export interface UploadCalendar {
  days?: UploadCalendarDay[];
  total: number;
  total_uploads: number;
  by_status?: UploadStatusCount[];
  newest_upload_at?: Timestamp | null;
  generated_at: Timestamp;
}

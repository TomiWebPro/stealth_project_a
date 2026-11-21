/**
 * Authoritative comment calendar contracts.
 * Mirrors backend/app/schemas/comment_calendar.py — do not change one side without the other.
 */

import type { CommentReferenceCount } from "./commentStats";
import type { Timestamp } from "./common";

/** Comments recorded on one UTC calendar day (YYYY-MM-DD). */
export interface CommentCalendarDay {
  date: string;
  count: number;
  by_reference?: CommentReferenceCount[];
}

/** Newest-first page of active days plus whole-scope comment totals. */
export interface CommentCalendar {
  days?: CommentCalendarDay[];
  total: number;
  total_comments: number;
  by_reference?: CommentReferenceCount[];
  newest_comment_at?: Timestamp | null;
  generated_at: Timestamp;
}

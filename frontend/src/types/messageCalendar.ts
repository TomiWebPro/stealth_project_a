/**
 * Authoritative message calendar contracts.
 * Mirrors backend/app/schemas/message_calendar.py — do not change one side without the other.
 */

import type { RoleMessageCount } from "./conversationStats";
import type { Timestamp } from "./common";

/** Messages created on one UTC calendar day (YYYY-MM-DD). */
export interface MessageCalendarDay {
  date: string;
  count: number;
  by_role?: RoleMessageCount[];
}

/** Newest-first page of active days plus whole-scope message totals. */
export interface MessageCalendar {
  days?: MessageCalendarDay[];
  total: number;
  total_messages: number;
  by_role?: RoleMessageCount[];
  newest_message_at?: Timestamp | null;
  generated_at: Timestamp;
}

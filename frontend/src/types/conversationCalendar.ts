/**
 * Authoritative conversation calendar contracts.
 * Mirrors backend/app/schemas/conversation_calendar.py — do not change one side without the other.
 */

import type { RoleMessageCount } from "./conversationStats";
import type { Timestamp } from "./common";

/** Conversations created on one UTC calendar day (YYYY-MM-DD). */
export interface ConversationCalendarDay {
  date: string;
  count: number;
  by_role?: RoleMessageCount[];
}

/** Newest-first page of active days plus whole-scope conversation totals. */
export interface ConversationCalendar {
  days?: ConversationCalendarDay[];
  total: number;
  total_conversations: number;
  by_role?: RoleMessageCount[];
  newest_conversation_at?: Timestamp | null;
  generated_at: Timestamp;
}

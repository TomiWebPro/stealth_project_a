/**
 * Authoritative collaboration-calendar contracts.
 * Mirrors backend/app/schemas/collaboration_calendar.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { CollaborationSignal } from "./collaborationFeed";

/** Number of collaboration signals of one canonical kind (presence/comment). */
export interface CollaborationCalendarKindCount {
  kind: CollaborationSignal;
  count: number;
}

/** Collaboration signals recorded on one UTC calendar day (YYYY-MM-DD). */
export interface CollaborationCalendarDay {
  date: string;
  count: number;
  by_kind?: CollaborationCalendarKindCount[];
}

/** Newest-first page of active days plus whole-scope signal totals. */
export interface CollaborationCalendar {
  days?: CollaborationCalendarDay[];
  total: number;
  total_signals: number;
  by_kind?: CollaborationCalendarKindCount[];
  newest_signal_at?: Timestamp | null;
  generated_at: Timestamp;
}

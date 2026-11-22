/**
 * Authoritative orchestration calendar contracts.
 * Mirrors backend/app/schemas/orchestration_calendar.py — do not change one side without the other.
 */

import type { OrchestrationFeedKind } from "./orchestrationFeed";
import type { Timestamp } from "./common";

/** Number of orchestration items (plans or runs) of one canonical kind. */
export interface OrchestrationCalendarKindCount {
  kind: OrchestrationFeedKind;
  count: number;
}

/** Plans/runs recorded on one UTC calendar day (YYYY-MM-DD). */
export interface OrchestrationCalendarDay {
  date: string;
  count: number;
  by_kind?: OrchestrationCalendarKindCount[];
}

/** Newest-first page of active days plus whole-scope orchestration totals. */
export interface OrchestrationCalendar {
  days?: OrchestrationCalendarDay[];
  total: number;
  total_items: number;
  by_kind?: OrchestrationCalendarKindCount[];
  newest_item_at?: Timestamp | null;
  generated_at: Timestamp;
}

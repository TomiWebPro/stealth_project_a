/**
 * Authoritative publish calendar contracts.
 * Mirrors backend/app/schemas/publish_calendar.py — do not change one side without the other.
 */

import type { AssetTypeCount } from "./assetStats";
import type { Timestamp } from "./common";

/** Published assets recorded on one UTC calendar day (YYYY-MM-DD). */
export interface PublishCalendarDay {
  date: string;
  count: number;
  by_type?: AssetTypeCount[];
}

/** Newest-first page of active days plus whole-scope publish totals. */
export interface PublishCalendar {
  days?: PublishCalendarDay[];
  total: number;
  total_published: number;
  by_type?: AssetTypeCount[];
  newest_published_at?: Timestamp | null;
  generated_at: Timestamp;
}

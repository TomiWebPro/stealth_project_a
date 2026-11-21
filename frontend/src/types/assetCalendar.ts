/**
 * Authoritative asset calendar contracts.
 * Mirrors backend/app/schemas/asset_calendar.py — do not change one side without the other.
 */

import type { AssetTypeCount } from "./assetStats";
import type { Timestamp } from "./common";

/** Assets recorded on one UTC calendar day (YYYY-MM-DD). */
export interface AssetCalendarDay {
  date: string;
  count: number;
  by_type?: AssetTypeCount[];
}

/** Newest-first page of active days plus whole-scope asset totals. */
export interface AssetCalendar {
  days?: AssetCalendarDay[];
  total: number;
  total_assets: number;
  by_type?: AssetTypeCount[];
  newest_asset_at?: Timestamp | null;
  generated_at: Timestamp;
}

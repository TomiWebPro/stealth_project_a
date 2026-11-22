/**
 * Authoritative extension-installation calendar contracts.
 * Mirrors backend/app/schemas/extension_calendar.py — do not change one side without the other.
 */

import type { ExtensionTypeCount } from "./extensionStats";
import type { Timestamp } from "./common";

/** Extensions installed on one UTC calendar day (YYYY-MM-DD). */
export interface ExtensionCalendarDay {
  date: string;
  count: number;
  by_type?: ExtensionTypeCount[];
}

/** Newest-first page of active days plus whole-scope installation totals. */
export interface ExtensionCalendar {
  days?: ExtensionCalendarDay[];
  total: number;
  total_extensions: number;
  by_type?: ExtensionTypeCount[];
  newest_extension_at?: Timestamp | null;
  generated_at: Timestamp;
}

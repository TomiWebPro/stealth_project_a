/**
 * Authoritative workspace activity week-of-month profile directory contracts.
 * Mirrors backend/app/schemas/workspace_month_weeks.py — do not change one side without the other.
 * One request for a zero-filled per-domain week-of-month record-count distribution.
 * `wk1`..`wk5` are the stable string keys for days 1-7, 8-14, 15-21, 22-28 and 29-31.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Stable 1..5 week-of-month (wk1..wk5) vocabulary shared by every profile bucket. */
export type WorkspaceMonthWeek = "wk1" | "wk2" | "wk3" | "wk4" | "wk5";

/** Record count for one week-of-month within a domain's history window. */
export interface WorkspaceMonthWeekCount {
  week: WorkspaceMonthWeek;
  count: number;
}

/** Week-of-month profile of one domain, from its own calendar derivation. */
export interface WorkspaceMonthWeekEntry {
  domain: WorkspaceDomain;
  by_week?: WorkspaceMonthWeekCount[];
  peak_week?: WorkspaceMonthWeek | null;
  active_weeks: number;
}

/** Zero-filled per-domain week-of-month directory with whole-scope values. */
export interface WorkspaceMonthWeeks {
  weeks?: WorkspaceMonthWeekEntry[];
  total_records: number;
  busiest_week?: WorkspaceMonthWeek | null;
  generated_at: Timestamp;
}

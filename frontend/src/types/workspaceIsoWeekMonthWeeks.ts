/**
 * Authoritative workspace activity ISO-week/week-of-month directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_month_weeks.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×5 (ISO week-of-year ×
 * week-of-month) directory.
 * Cells are emitted ISO-week-first (w01 before w53), then wk1 before wk5, with a
 * lowest-cell-first tie-break, sharing the ISO-week and week-of-month
 * vocabularies with their profile directories.
 */

import type { WorkspaceWeek } from "./workspaceWeeks";
import type { WorkspaceMonthWeek } from "./workspaceMonthWeeks";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/week-of-month cell in the window. */
export interface WorkspaceIsoWeekMonthWeekCount {
  iso_week: WorkspaceWeek;
  month_week: WorkspaceMonthWeek;
  count: number;
}

/** ISO-week/week-of-month directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekMonthWeekEntry {
  domain: WorkspaceDomain;
  by_iso_week_month_week?: WorkspaceIsoWeekMonthWeekCount[];
  peak_iso_week_month_week?: WorkspaceIsoWeekMonthWeekCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/week-of-month directory with whole-scope values. */
export interface WorkspaceIsoWeekMonthWeeks {
  iso_week_month_weeks?: WorkspaceIsoWeekMonthWeekEntry[];
  total_records: number;
  busiest_iso_week_month_week?: WorkspaceIsoWeekMonthWeekCount | null;
  generated_at: Timestamp;
}

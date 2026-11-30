/**
 * Authoritative workspace activity ISO-week/month directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_months.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×12 (ISO week-of-year ×
 * calendar month) directory.
 * Cells are emitted ISO-week-first (w01 before w53), then January-first (jan
 * before dec), with a lowest-cell-first tie-break, sharing the ISO-week and
 * month vocabularies with their profile directories.
 */

import type { WorkspaceWeek } from "./workspaceWeeks";
import type { WorkspaceMonth } from "./workspaceMonths";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/month cell in the window. */
export interface WorkspaceIsoWeekMonthCount {
  iso_week: WorkspaceWeek;
  month: WorkspaceMonth;
  count: number;
}

/** ISO-week/month directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekMonthEntry {
  domain: WorkspaceDomain;
  by_iso_week_month?: WorkspaceIsoWeekMonthCount[];
  peak_iso_week_month?: WorkspaceIsoWeekMonthCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/month directory with whole-scope values. */
export interface WorkspaceIsoWeekMonths {
  iso_week_months?: WorkspaceIsoWeekMonthEntry[];
  total_records: number;
  busiest_iso_week_month?: WorkspaceIsoWeekMonthCount | null;
  generated_at: Timestamp;
}

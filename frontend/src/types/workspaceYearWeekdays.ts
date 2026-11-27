/**
 * Authoritative workspace activity year/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_year_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×7 (relative-year × weekday) directory.
 * Cells are emitted y0-first, Monday-first with a lowest-cell-first tie-break,
 * sharing the relative-year and weekday vocabularies with their profile directories.
 * Years: y0 (anchor year), y1 (year before), y2, y3.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { WorkspaceYear } from "./workspaceYears";
import type { Timestamp } from "./common";

/** Record count for one relative-year/weekday cell in the window. */
export interface WorkspaceYearWeekdayCount {
  year: WorkspaceYear;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Year/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearWeekdayEntry {
  domain: WorkspaceDomain;
  by_year_weekday?: WorkspaceYearWeekdayCount[];
  peak_year_weekday?: WorkspaceYearWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain year/weekday directory with whole-scope values. */
export interface WorkspaceYearWeekdays {
  year_weekdays?: WorkspaceYearWeekdayEntry[];
  total_records: number;
  busiest_year_weekday?: WorkspaceYearWeekdayCount | null;
  generated_at: Timestamp;
}

/**
 * Authoritative workspace activity half-year/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_half_year_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 2×7 (half-year × weekday) directory.
 * Cells are emitted h1-first, Monday-first with a lowest-cell-first tie-break,
 * sharing the half-year and weekday vocabularies with their profile directories.
 * Halves: h1 (Jan-Jun), h2 (Jul-Dec).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceHalfYear } from "./workspaceHalfYears";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one half-year/weekday cell in the window. */
export interface WorkspaceHalfYearWeekdayCount {
  half: WorkspaceHalfYear;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Half-year/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceHalfYearWeekdayEntry {
  domain: WorkspaceDomain;
  by_half_weekday?: WorkspaceHalfYearWeekdayCount[];
  peak_half_weekday?: WorkspaceHalfYearWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain half-year/weekday directory with whole-scope values. */
export interface WorkspaceHalfYearWeekdays {
  half_year_weekdays?: WorkspaceHalfYearWeekdayEntry[];
  total_records: number;
  busiest_half_weekday?: WorkspaceHalfYearWeekdayCount | null;
  generated_at: Timestamp;
}

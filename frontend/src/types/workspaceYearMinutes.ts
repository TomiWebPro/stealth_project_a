/**
 * Authoritative workspace activity year/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_year_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×60 (relative year × UTC minute) record-count directory.
 * Cells are emitted y0-first, minute-ascending with a lowest-cell-first tie-break,
 * sharing the relative-year and minute-of-hour vocabularies with their profile directories.
 * The window caps the range at 1095 days (spanning at most four calendar years).
 * Completes the minute cross-tab row alongside year/hour, year/day-part,
 * year/weekday and year/day-type directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceYear } from "./workspaceYears";
import type { Timestamp } from "./common";

/** Record count for one relative-year/UTC-minute cell in the window. */
export interface WorkspaceYearMinuteCount {
  year: WorkspaceYear;
  minute: number;
  count: number;
}

/** Year/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearMinuteEntry {
  domain: WorkspaceDomain;
  by_year_minute?: WorkspaceYearMinuteCount[];
  peak_year_minute?: WorkspaceYearMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain year/minute directory with whole-scope values. */
export interface WorkspaceYearMinutes {
  year_minutes?: WorkspaceYearMinuteEntry[];
  total_records: number;
  busiest_year_minute?: WorkspaceYearMinuteCount | null;
  generated_at: Timestamp;
}

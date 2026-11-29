/**
 * Authoritative workspace activity half-year/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_half_year_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 2×60 (half-year × UTC minute) record-count directory.
 * Cells are emitted h1-first, minute-ascending with a lowest-cell-first tie-break,
 * sharing the half-year and minute-of-hour vocabularies with their profile directories.
 * Completes the minute cross-tab row alongside half-year/hour, half-year/day-part,
 * half-year/weekday and half-year/day-type directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceHalfYear } from "./workspaceHalfYears";
import type { Timestamp } from "./common";

/** Record count for one half-year/UTC-minute cell in the window. */
export interface WorkspaceHalfYearMinuteCount {
  half: WorkspaceHalfYear;
  minute: number;
  count: number;
}

/** Half-year/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceHalfYearMinuteEntry {
  domain: WorkspaceDomain;
  by_half_minute?: WorkspaceHalfYearMinuteCount[];
  peak_half_minute?: WorkspaceHalfYearMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain half-year/minute directory with whole-scope values. */
export interface WorkspaceHalfYearMinutes {
  half_year_minutes?: WorkspaceHalfYearMinuteEntry[];
  total_records: number;
  busiest_half_minute?: WorkspaceHalfYearMinuteCount | null;
  generated_at: Timestamp;
}

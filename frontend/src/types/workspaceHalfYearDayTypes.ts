/**
 * Authoritative workspace activity half-year/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_half_year_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 2×2 (half-year × weekday/weekend) record-count directory.
 * Cells are emitted h1-first, weekday-before-weekend with a lowest-cell-first tie-break.
 * Halves use whole-month boundaries (h1 Jan-Jun, h2 Jul-Dec), shared with the
 * half-year profile directory and distinct from quarters and seasons.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceHalfYear } from "./workspaceHalfYears";
import type { Timestamp } from "./common";

/** Record count for one half-year/day-type cell in the window. */
export interface WorkspaceHalfYearDayTypeCount {
  half: WorkspaceHalfYear;
  day_type: WorkspaceDayType;
  count: number;
}

/** Half-year/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceHalfYearDayTypeEntry {
  domain: WorkspaceDomain;
  by_half_day_type?: WorkspaceHalfYearDayTypeCount[];
  peak_half_day_type?: WorkspaceHalfYearDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain half-year/day-type directory with whole-scope values. */
export interface WorkspaceHalfYearDayTypes {
  half_day_types?: WorkspaceHalfYearDayTypeEntry[];
  total_records: number;
  busiest_half_day_type?: WorkspaceHalfYearDayTypeCount | null;
  generated_at: Timestamp;
}

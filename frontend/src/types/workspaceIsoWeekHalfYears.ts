/**
 * Authoritative workspace activity ISO-week/half-year directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_half_years.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×2 (ISO week-of-year ×
 * half-year) directory.
 * Cells are emitted ISO-week-first (w01 before w53), then h1-first (h1
 * before h2), with a lowest-cell-first tie-break, sharing the ISO-week and
 * half-year vocabularies with their profile directories.
 */

import type { WorkspaceWeek } from "./workspaceWeeks";
import type { WorkspaceHalfYear } from "./workspaceHalfYears";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/half-year cell in the window. */
export interface WorkspaceIsoWeekHalfYearCount {
  iso_week: WorkspaceWeek;
  half: WorkspaceHalfYear;
  count: number;
}

/** ISO-week/half-year directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekHalfYearEntry {
  domain: WorkspaceDomain;
  by_iso_week_half?: WorkspaceIsoWeekHalfYearCount[];
  peak_iso_week_half?: WorkspaceIsoWeekHalfYearCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/half-year directory with whole-scope values. */
export interface WorkspaceIsoWeekHalfYears {
  iso_week_halves?: WorkspaceIsoWeekHalfYearEntry[];
  total_records: number;
  busiest_iso_week_half?: WorkspaceIsoWeekHalfYearCount | null;
  generated_at: Timestamp;
}

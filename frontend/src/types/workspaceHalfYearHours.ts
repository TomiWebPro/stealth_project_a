/**
 * Authoritative workspace activity half-year/hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_half_year_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 2×24 (half-year × UTC-hour) heatmap.
 * Cells are emitted half-first (h1 Jan-Jun, h2 Jul-Dec), hour-ascending with a
 * lowest-cell-first tie-break, shared with the half-year profile directory.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceHalfYear } from "./workspaceHalfYears";
import type { Timestamp } from "./common";

/** Record count for one half-year/UTC-hour cell in the window. */
export interface WorkspaceHalfYearHourCount {
  half: WorkspaceHalfYear;
  hour: number;
  count: number;
}

/** Half-year/hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceHalfYearHourEntry {
  domain: WorkspaceDomain;
  by_half_hour?: WorkspaceHalfYearHourCount[];
  peak_half_hour?: WorkspaceHalfYearHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain half-year/hour directory with whole-scope values. */
export interface WorkspaceHalfYearHours {
  half_year_hours?: WorkspaceHalfYearHourEntry[];
  total_records: number;
  busiest_half_hour?: WorkspaceHalfYearHourCount | null;
  generated_at: Timestamp;
}

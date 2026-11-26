/**
 * Authoritative workspace activity year-hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_year_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×24 (y0-first × UTC-hour) record-count heatmap.
 * `y0` is the calendar year of `generated_at`, `y1` the year before it, through `y3`.
 * Cells are emitted in y0-first, hour-ascending order with a lowest-cell-first tie-break.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceYear } from "./workspaceYears";
import type { Timestamp } from "./common";

/** Record count for one relative-year/UTC-hour cell in the window. */
export interface WorkspaceYearHourCount {
  year: WorkspaceYear;
  hour: number;
  count: number;
}

/** Year-hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearHourEntry {
  domain: WorkspaceDomain;
  by_year_hour?: WorkspaceYearHourCount[];
  peak_year_hour?: WorkspaceYearHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain year-hour directory with whole-scope values. */
export interface WorkspaceYearHours {
  year_hours?: WorkspaceYearHourEntry[];
  total_records: number;
  busiest_year_hour?: WorkspaceYearHourCount | null;
  generated_at: Timestamp;
}

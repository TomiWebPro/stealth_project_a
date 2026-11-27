/**
 * Authoritative workspace activity year/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_year_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×4 (y0-first × 6-hour day-part) record-count heatmap.
 * `y0` is the calendar year of `generated_at`, `y1` the year before it, through `y3`.
 * Cells are emitted in y0-first, night-first order with a lowest-cell-first tie-break.
 */

import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceYear } from "./workspaceYears";
import type { Timestamp } from "./common";

/** Record count for one relative-year/day-part cell in the window. */
export interface WorkspaceYearDayPartCount {
  year: WorkspaceYear;
  part: WorkspaceDayPart;
  count: number;
}

/** Year/day-part heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearDayPartEntry {
  domain: WorkspaceDomain;
  by_year_day_part?: WorkspaceYearDayPartCount[];
  peak_year_day_part?: WorkspaceYearDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain year/day-part directory with whole-scope values. */
export interface WorkspaceYearDayParts {
  year_day_parts?: WorkspaceYearDayPartEntry[];
  total_records: number;
  busiest_year_day_part?: WorkspaceYearDayPartCount | null;
  generated_at: Timestamp;
}

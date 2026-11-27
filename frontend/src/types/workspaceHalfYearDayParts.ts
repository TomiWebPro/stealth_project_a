/**
 * Authoritative workspace activity half-year/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_half_year_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 2×4 (half-year × 6-hour day-part) record-count heatmap.
 * Cells are emitted h1-first, night-first with a lowest-cell-first tie-break.
 * Halves use whole-month boundaries (h1 Jan-Jun, h2 Jul-Dec), shared with the
 * half-year profile directory and distinct from quarters and seasons.
 */

import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceHalfYear } from "./workspaceHalfYears";
import type { Timestamp } from "./common";

/** Record count for one half-year/day-part cell in the window. */
export interface WorkspaceHalfYearDayPartCount {
  half: WorkspaceHalfYear;
  part: WorkspaceDayPart;
  count: number;
}

/** Half-year/day-part heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceHalfYearDayPartEntry {
  domain: WorkspaceDomain;
  by_half_day_part?: WorkspaceHalfYearDayPartCount[];
  peak_half_day_part?: WorkspaceHalfYearDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain half-year/day-part directory with whole-scope values. */
export interface WorkspaceHalfYearDayParts {
  half_day_parts?: WorkspaceHalfYearDayPartEntry[];
  total_records: number;
  busiest_half_day_part?: WorkspaceHalfYearDayPartCount | null;
  generated_at: Timestamp;
}

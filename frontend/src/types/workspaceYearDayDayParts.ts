/**
 * Authoritative workspace activity day-of-year/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_year_day_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 366×4 (day-of-year × 6-hour day-part) record-count heatmap.
 * Cells are emitted d001-first, night-first with a lowest-cell-first tie-break.
 * Days use whole-year tm_yday numbering (d001..d366; d366 only fills on a leap
 * day), shared with the day-of-year profile and hour-heatmap directories.
 */

import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceYearDay } from "./workspaceYearDays";
import type { Timestamp } from "./common";

/** Record count for one day-of-year/day-part cell in the window. */
export interface WorkspaceYearDayDayPartCount {
  day: WorkspaceYearDay;
  part: WorkspaceDayPart;
  count: number;
}

/** Day-of-year/day-part heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearDayDayPartEntry {
  domain: WorkspaceDomain;
  by_year_day_day_part?: WorkspaceYearDayDayPartCount[];
  peak_year_day_day_part?: WorkspaceYearDayDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-of-year/day-part directory with whole-scope values. */
export interface WorkspaceYearDayDayParts {
  year_day_day_parts?: WorkspaceYearDayDayPartEntry[];
  total_records: number;
  busiest_year_day_day_part?: WorkspaceYearDayDayPartCount | null;
  generated_at: Timestamp;
}

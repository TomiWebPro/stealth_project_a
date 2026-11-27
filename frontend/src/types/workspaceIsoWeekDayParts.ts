/**
 * Authoritative workspace activity ISO-week/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×4 (ISO week-of-year × 6-hour day-part) record-count heatmap.
 * Cells are emitted w01-first, night-first with a lowest-cell-first tie-break.
 * Weeks are canonical ISO week-of-year numbers (w01..w53; w53 only in 53-week
 * years), shared with the ISO-week profile/heatmap directories.
 */

import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeek } from "./workspaceWeeks";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/day-part cell in the window. */
export interface WorkspaceIsoWeekDayPartCount {
  week: WorkspaceWeek;
  part: WorkspaceDayPart;
  count: number;
}

/** ISO-week/day-part heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekDayPartEntry {
  domain: WorkspaceDomain;
  by_week_day_part?: WorkspaceIsoWeekDayPartCount[];
  peak_week_day_part?: WorkspaceIsoWeekDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/day-part directory with whole-scope values. */
export interface WorkspaceIsoWeekDayParts {
  week_day_parts?: WorkspaceIsoWeekDayPartEntry[];
  total_records: number;
  busiest_week_day_part?: WorkspaceIsoWeekDayPartCount | null;
  generated_at: Timestamp;
}

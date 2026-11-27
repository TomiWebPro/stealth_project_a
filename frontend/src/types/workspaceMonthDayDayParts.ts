/**
 * Authoritative workspace activity day-of-month/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_month_day_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 31×4 (day-of-month × 6-hour day-part) record-count heatmap.
 * Cells are emitted d01-first, night-first with a lowest-cell-first tie-break.
 * Days use 1..31 tm_mday numbering (d01..d31), shared with the day-of-month
 * profile and hour-heatmap directories.
 */

import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonthDay } from "./workspaceMonthDays";
import type { Timestamp } from "./common";

/** Record count for one day-of-month/day-part cell in the window. */
export interface WorkspaceMonthDayDayPartCount {
  day: WorkspaceMonthDay;
  part: WorkspaceDayPart;
  count: number;
}

/** Day-of-month/day-part heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthDayDayPartEntry {
  domain: WorkspaceDomain;
  by_month_day_day_part?: WorkspaceMonthDayDayPartCount[];
  peak_month_day_day_part?: WorkspaceMonthDayDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-of-month/day-part directory with whole-scope values. */
export interface WorkspaceMonthDayDayParts {
  month_day_day_parts?: WorkspaceMonthDayDayPartEntry[];
  total_records: number;
  busiest_month_day_day_part?: WorkspaceMonthDayDayPartCount | null;
  generated_at: Timestamp;
}

/**
 * Authoritative workspace activity month/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_month_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 12×4 (month × day-part) directory.
 * Cells are emitted January-first, night-first with a lowest-cell-first tie-break,
 * sharing the month and day-part vocabularies with their profile directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceMonth } from "./workspaceMonths";
import type { Timestamp } from "./common";

/** Record count for one month/day-part cell in the window. */
export interface WorkspaceMonthDayPartCount {
  month: WorkspaceMonth;
  part: WorkspaceDayPart;
  count: number;
}

/** Month/day-part directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthDayPartEntry {
  domain: WorkspaceDomain;
  by_month_day_part?: WorkspaceMonthDayPartCount[];
  peak_month_day_part?: WorkspaceMonthDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain month/day-part directory with whole-scope values. */
export interface WorkspaceMonthDayParts {
  month_day_parts?: WorkspaceMonthDayPartEntry[];
  total_records: number;
  busiest_month_day_part?: WorkspaceMonthDayPartCount | null;
  generated_at: Timestamp;
}

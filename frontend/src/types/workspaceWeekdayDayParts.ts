/**
 * Authoritative workspace activity weekday/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_weekday_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 7×4 (weekday × day-part) directory.
 * Cells are emitted Monday-first, night-first with a lowest-cell-first tie-break,
 * sharing the weekday and day-part vocabularies with their profile directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one weekday/day-part cell in the window. */
export interface WorkspaceWeekdayDayPartCount {
  weekday: WorkspaceWeekday;
  part: WorkspaceDayPart;
  count: number;
}

/** Weekday/day-part directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceWeekdayDayPartEntry {
  domain: WorkspaceDomain;
  by_weekday_day_part?: WorkspaceWeekdayDayPartCount[];
  peak_weekday_day_part?: WorkspaceWeekdayDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain weekday/day-part directory with whole-scope values. */
export interface WorkspaceWeekdayDayParts {
  weekday_day_parts?: WorkspaceWeekdayDayPartEntry[];
  total_records: number;
  busiest_weekday_day_part?: WorkspaceWeekdayDayPartCount | null;
  generated_at: Timestamp;
}

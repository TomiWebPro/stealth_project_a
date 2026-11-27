/**
 * Authoritative workspace activity quarter/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_quarter_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×7 (calendar quarter × weekday) directory.
 * Cells are emitted Q1-first, Monday-first with a lowest-cell-first tie-break,
 * sharing the quarter and weekday vocabularies with their profile directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceQuarter } from "./workspaceQuarters";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one quarter/weekday cell in the window. */
export interface WorkspaceQuarterWeekdayCount {
  quarter: WorkspaceQuarter;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Quarter/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceQuarterWeekdayEntry {
  domain: WorkspaceDomain;
  by_quarter_weekday?: WorkspaceQuarterWeekdayCount[];
  peak_quarter_weekday?: WorkspaceQuarterWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain quarter/weekday directory with whole-scope values. */
export interface WorkspaceQuarterWeekdays {
  quarter_weekdays?: WorkspaceQuarterWeekdayEntry[];
  total_records: number;
  busiest_quarter_weekday?: WorkspaceQuarterWeekdayCount | null;
  generated_at: Timestamp;
}

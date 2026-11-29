/**
 * Authoritative workspace activity quarter/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_quarter_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×2 (calendar quarter ×
 * weekday/weekend) directory.
 * Cells are emitted quarter-first (q1 before q4), weekday-before-weekend with a
 * lowest-cell-first tie-break, sharing the quarter and day-type vocabularies with
 * their profile directories.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceQuarter } from "./workspaceQuarters";
import type { Timestamp } from "./common";

/** Record count for one quarter/day-type cell in the window. */
export interface WorkspaceQuarterDayTypeCount {
  quarter: WorkspaceQuarter;
  day_type: WorkspaceDayType;
  count: number;
}

/** Quarter/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceQuarterDayTypeEntry {
  domain: WorkspaceDomain;
  by_quarter_day_type?: WorkspaceQuarterDayTypeCount[];
  peak_quarter_day_type?: WorkspaceQuarterDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain quarter/day-type directory with whole-scope values. */
export interface WorkspaceQuarterDayTypes {
  quarter_day_types?: WorkspaceQuarterDayTypeEntry[];
  total_records: number;
  busiest_quarter_day_type?: WorkspaceQuarterDayTypeCount | null;
  generated_at: Timestamp;
}

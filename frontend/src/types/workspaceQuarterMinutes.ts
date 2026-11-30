/**
 * Authoritative workspace activity quarter/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_quarter_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×60 (calendar quarter × UTC minute) record-count directory.
 * Cells are emitted q1-first, minute-ascending with a lowest-cell-first tie-break,
 * sharing the quarter and minute-of-hour vocabularies with their profile directories.
 * Completes the minute cross-tab row alongside quarter/hour, quarter/day-part,
 * quarter/weekday and quarter/day-type directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceQuarter } from "./workspaceQuarters";
import type { Timestamp } from "./common";

/** Record count for one calendar-quarter/UTC-minute cell in the window. */
export interface WorkspaceQuarterMinuteCount {
  quarter: WorkspaceQuarter;
  minute: number;
  count: number;
}

/** Quarter/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceQuarterMinuteEntry {
  domain: WorkspaceDomain;
  by_quarter_minute?: WorkspaceQuarterMinuteCount[];
  peak_quarter_minute?: WorkspaceQuarterMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain quarter/minute directory with whole-scope values. */
export interface WorkspaceQuarterMinutes {
  quarter_minutes?: WorkspaceQuarterMinuteEntry[];
  total_records: number;
  busiest_quarter_minute?: WorkspaceQuarterMinuteCount | null;
  generated_at: Timestamp;
}

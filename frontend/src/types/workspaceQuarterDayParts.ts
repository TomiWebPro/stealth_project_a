/**
 * Authoritative workspace activity quarter/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_quarter_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×4 (Q1-first × 6-hour day-part) record-count heatmap.
 * Cells are emitted in Q1-first, night-first order with a lowest-cell-first tie-break.
 */

import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceQuarter } from "./workspaceQuarters";
import type { Timestamp } from "./common";

/** Record count for one calendar-quarter/day-part cell in the window. */
export interface WorkspaceQuarterDayPartCount {
  quarter: WorkspaceQuarter;
  part: WorkspaceDayPart;
  count: number;
}

/** Quarter/day-part heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceQuarterDayPartEntry {
  domain: WorkspaceDomain;
  by_quarter_day_part?: WorkspaceQuarterDayPartCount[];
  peak_quarter_day_part?: WorkspaceQuarterDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain quarter/day-part directory with whole-scope values. */
export interface WorkspaceQuarterDayParts {
  quarter_day_parts?: WorkspaceQuarterDayPartEntry[];
  total_records: number;
  busiest_quarter_day_part?: WorkspaceQuarterDayPartCount | null;
  generated_at: Timestamp;
}

/**
 * Authoritative workspace activity quarter-hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_quarter_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×24 (Q1-first × UTC-hour) record-count heatmap.
 * Cells are emitted in Q1-first, hour-ascending order with a lowest-cell-first tie-break.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceQuarter } from "./workspaceQuarters";
import type { Timestamp } from "./common";

/** Record count for one calendar-quarter/UTC-hour cell in the window. */
export interface WorkspaceQuarterHourCount {
  quarter: WorkspaceQuarter;
  hour: number;
  count: number;
}

/** Quarter-hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceQuarterHourEntry {
  domain: WorkspaceDomain;
  by_quarter_hour?: WorkspaceQuarterHourCount[];
  peak_quarter_hour?: WorkspaceQuarterHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain quarter-hour directory with whole-scope values. */
export interface WorkspaceQuarterHours {
  quarter_hours?: WorkspaceQuarterHourEntry[];
  total_records: number;
  busiest_quarter_hour?: WorkspaceQuarterHourCount | null;
  generated_at: Timestamp;
}

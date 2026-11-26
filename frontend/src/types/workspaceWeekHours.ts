/**
 * Authoritative workspace activity week-hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_week_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 7×24 (Monday-first × UTC-hour) record-count heatmap.
 * Cells are emitted in Monday-first, hour-ascending order with a lowest-cell-first tie-break.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one Monday-first weekday/UTC-hour cell in the window. */
export interface WorkspaceWeekHourCount {
  weekday: WorkspaceWeekday;
  hour: number;
  count: number;
}

/** Week-hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceWeekHourEntry {
  domain: WorkspaceDomain;
  by_week_hour?: WorkspaceWeekHourCount[];
  peak_week_hour?: WorkspaceWeekHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain week-hour directory with whole-scope values. */
export interface WorkspaceWeekHours {
  week_hours?: WorkspaceWeekHourEntry[];
  total_records: number;
  busiest_week_hour?: WorkspaceWeekHourCount | null;
  generated_at: Timestamp;
}

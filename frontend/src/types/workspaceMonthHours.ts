/**
 * Authoritative workspace activity month-hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_month_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 12×24 (January-first × UTC-hour) record-count heatmap.
 * Cells are emitted in January-first, hour-ascending order with a lowest-cell-first tie-break.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonth } from "./workspaceMonths";
import type { Timestamp } from "./common";

/** Record count for one January-first month/UTC-hour cell in the window. */
export interface WorkspaceMonthHourCount {
  month: WorkspaceMonth;
  hour: number;
  count: number;
}

/** Month-hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthHourEntry {
  domain: WorkspaceDomain;
  by_month_hour?: WorkspaceMonthHourCount[];
  peak_month_hour?: WorkspaceMonthHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain month-hour directory with whole-scope values. */
export interface WorkspaceMonthHours {
  month_hours?: WorkspaceMonthHourEntry[];
  total_records: number;
  busiest_month_hour?: WorkspaceMonthHourCount | null;
  generated_at: Timestamp;
}

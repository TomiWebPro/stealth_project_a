/**
 * Authoritative workspace activity weekday/hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_weekday_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 7×24 (weekday × UTC hour) record-count heatmap.
 * Cells are emitted Monday-first, hour-ascending with a lowest-cell-first tie-break.
 * Weekdays use the canonical WorkspaceWeekday vocabulary shared with the weekday
 * profile/day-part directories; hours are plain integers 0..23.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one weekday/UTC-hour cell in the window. */
export interface WorkspaceWeekdayHourCount {
  weekday: WorkspaceWeekday;
  hour: number;
  count: number;
}

/** Weekday/hour heatmap of one canonical domain, from its own canonical feed derivation. */
export interface WorkspaceWeekdayHourEntry {
  domain: WorkspaceDomain;
  by_weekday_hour?: WorkspaceWeekdayHourCount[];
  peak_weekday_hour?: WorkspaceWeekdayHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain weekday/hour directory with whole-scope values. */
export interface WorkspaceWeekdayHours {
  weekday_hours?: WorkspaceWeekdayHourEntry[];
  total_records: number;
  busiest_weekday_hour?: WorkspaceWeekdayHourCount | null;
  generated_at: Timestamp;
}

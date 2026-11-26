/**
 * Authoritative workspace activity ISO-week/hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_year_week_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×24 (w01..w53 × UTC-hour) heatmap.
 * Cells are emitted week-first, hour-ascending with a lowest-cell-first tie-break.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeek } from "./workspaceWeeks";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/UTC-hour cell in the window. */
export interface WorkspaceYearWeekHourCount {
  week: WorkspaceWeek;
  hour: number;
  count: number;
}

/** ISO-week/hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearWeekHourEntry {
  domain: WorkspaceDomain;
  by_year_week_hour?: WorkspaceYearWeekHourCount[];
  peak_year_week_hour?: WorkspaceYearWeekHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/hour directory with whole-scope values. */
export interface WorkspaceYearWeekHours {
  year_week_hours?: WorkspaceYearWeekHourEntry[];
  total_records: number;
  busiest_year_week_hour?: WorkspaceYearWeekHourCount | null;
  generated_at: Timestamp;
}

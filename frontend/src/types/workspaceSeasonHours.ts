/**
 * Authoritative workspace activity season/hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_season_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×24 (meteorological season × UTC-hour) heatmap.
 * Cells are emitted season-first, hour-ascending with a lowest-cell-first tie-break.
 * Seasons use meteorological boundaries (spring Mar-May, summer Jun-Aug,
 * autumn Sep-Nov, winter Dec-Feb), shared with the season profile directory.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceSeason } from "./workspaceSeasons";
import type { Timestamp } from "./common";

/** Record count for one season/UTC-hour cell in the window. */
export interface WorkspaceSeasonHourCount {
  season: WorkspaceSeason;
  hour: number;
  count: number;
}

/** Season/hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceSeasonHourEntry {
  domain: WorkspaceDomain;
  by_season_hour?: WorkspaceSeasonHourCount[];
  peak_season_hour?: WorkspaceSeasonHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain season/hour directory with whole-scope values. */
export interface WorkspaceSeasonHours {
  season_hours?: WorkspaceSeasonHourEntry[];
  total_records: number;
  busiest_season_hour?: WorkspaceSeasonHourCount | null;
  generated_at: Timestamp;
}

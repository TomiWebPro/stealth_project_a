/**
 * Authoritative workspace activity season/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_season_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×2 (meteorological season ×
 * weekday/weekend) directory.
 * Cells are emitted season-first (spring before winter), weekday-before-weekend
 * with a lowest-cell-first tie-break, sharing the season and day-type vocabularies
 * with their profile directories.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceSeason } from "./workspaceSeasons";
import type { Timestamp } from "./common";

/** Record count for one season/day-type cell in the window. */
export interface WorkspaceSeasonDayTypeCount {
  season: WorkspaceSeason;
  day_type: WorkspaceDayType;
  count: number;
}

/** Season/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceSeasonDayTypeEntry {
  domain: WorkspaceDomain;
  by_season_day_type?: WorkspaceSeasonDayTypeCount[];
  peak_season_day_type?: WorkspaceSeasonDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain season/day-type directory with whole-scope values. */
export interface WorkspaceSeasonDayTypes {
  season_day_types?: WorkspaceSeasonDayTypeEntry[];
  total_records: number;
  busiest_season_day_type?: WorkspaceSeasonDayTypeCount | null;
  generated_at: Timestamp;
}

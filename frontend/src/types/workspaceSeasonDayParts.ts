/**
 * Authoritative workspace activity season/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_season_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×4 (meteorological season × 6-hour day-part) record-count heatmap.
 * Cells are emitted spring-first, night-first with a lowest-cell-first tie-break.
 * Seasons use meteorological boundaries (spring Mar-May, summer Jun-Aug,
 * autumn Sep-Nov, winter Dec-Feb), shared with the season profile directory.
 */

import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceSeason } from "./workspaceSeasons";
import type { Timestamp } from "./common";

/** Record count for one meteorological-season/day-part cell in the window. */
export interface WorkspaceSeasonDayPartCount {
  season: WorkspaceSeason;
  part: WorkspaceDayPart;
  count: number;
}

/** Season/day-part heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceSeasonDayPartEntry {
  domain: WorkspaceDomain;
  by_season_day_part?: WorkspaceSeasonDayPartCount[];
  peak_season_day_part?: WorkspaceSeasonDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain season/day-part directory with whole-scope values. */
export interface WorkspaceSeasonDayParts {
  season_day_parts?: WorkspaceSeasonDayPartEntry[];
  total_records: number;
  busiest_season_day_part?: WorkspaceSeasonDayPartCount | null;
  generated_at: Timestamp;
}

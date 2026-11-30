/**
 * Authoritative workspace activity season/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_season_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×60 (meteorological season × UTC minute) record-count directory.
 * Cells are emitted spring-first, minute-ascending with a lowest-cell-first tie-break,
 * sharing the season and minute-of-hour vocabularies with their profile directories.
 * Completes the minute cross-tab row alongside season/hour, season/day-part,
 * season/weekday and season/day-type directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceSeason } from "./workspaceSeasons";
import type { Timestamp } from "./common";

/** Record count for one meteorological-season/UTC-minute cell in the window. */
export interface WorkspaceSeasonMinuteCount {
  season: WorkspaceSeason;
  minute: number;
  count: number;
}

/** Season/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceSeasonMinuteEntry {
  domain: WorkspaceDomain;
  by_season_minute?: WorkspaceSeasonMinuteCount[];
  peak_season_minute?: WorkspaceSeasonMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain season/minute directory with whole-scope values. */
export interface WorkspaceSeasonMinutes {
  season_minutes?: WorkspaceSeasonMinuteEntry[];
  total_records: number;
  busiest_season_minute?: WorkspaceSeasonMinuteCount | null;
  generated_at: Timestamp;
}

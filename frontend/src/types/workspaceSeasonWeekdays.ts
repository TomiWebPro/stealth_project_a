/**
 * Authoritative workspace activity season/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_season_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×7 (meteorological season × weekday) directory.
 * Cells are emitted spring-first, Monday-first with a lowest-cell-first tie-break,
 * sharing the season and weekday vocabularies with their profile directories.
 * Meteorological seasons: spring (Mar-May), summer (Jun-Aug), autumn (Sep-Nov),
 * winter (Dec-Feb) — deliberately distinct from calendar quarters.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceSeason } from "./workspaceSeasons";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one season/weekday cell in the window. */
export interface WorkspaceSeasonWeekdayCount {
  season: WorkspaceSeason;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Season/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceSeasonWeekdayEntry {
  domain: WorkspaceDomain;
  by_season_weekday?: WorkspaceSeasonWeekdayCount[];
  peak_season_weekday?: WorkspaceSeasonWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain season/weekday directory with whole-scope values. */
export interface WorkspaceSeasonWeekdays {
  season_weekdays?: WorkspaceSeasonWeekdayEntry[];
  total_records: number;
  busiest_season_weekday?: WorkspaceSeasonWeekdayCount | null;
  generated_at: Timestamp;
}

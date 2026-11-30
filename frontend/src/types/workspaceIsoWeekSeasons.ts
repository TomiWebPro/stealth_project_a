/**
 * Authoritative workspace activity ISO-week/season directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_seasons.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×4 (ISO week-of-year ×
 * meteorological season) directory.
 * Cells are emitted ISO-week-first (w01 before w53), then spring-first (spring
 * before winter), with a lowest-cell-first tie-break, sharing the ISO-week and
 * season vocabularies with their profile directories.
 */

import type { WorkspaceWeek } from "./workspaceWeeks";
import type { WorkspaceSeason } from "./workspaceSeasons";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/season cell in the window. */
export interface WorkspaceIsoWeekSeasonCount {
  iso_week: WorkspaceWeek;
  season: WorkspaceSeason;
  count: number;
}

/** ISO-week/season directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekSeasonEntry {
  domain: WorkspaceDomain;
  by_iso_week_season?: WorkspaceIsoWeekSeasonCount[];
  peak_iso_week_season?: WorkspaceIsoWeekSeasonCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/season directory with whole-scope values. */
export interface WorkspaceIsoWeekSeasons {
  iso_week_seasons?: WorkspaceIsoWeekSeasonEntry[];
  total_records: number;
  busiest_iso_week_season?: WorkspaceIsoWeekSeasonCount | null;
  generated_at: Timestamp;
}

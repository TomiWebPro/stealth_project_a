/**
 * Authoritative workspace activity year/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_year_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×2 (relative-year × weekday/weekend) directory.
 * Cells are emitted y0-first, weekday-before-weekend with a lowest-cell-first tie-break,
 * sharing the relative-year and day-type vocabularies with their profile directories.
 * Years: y0 (anchor year), y1 (year before), y2, y3. Completes the year cross-tab row.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceYear } from "./workspaceYears";
import type { Timestamp } from "./common";

/** Record count for one relative-year/day-type cell in the window. */
export interface WorkspaceYearDayTypeCount {
  year: WorkspaceYear;
  day_type: WorkspaceDayType;
  count: number;
}

/** Year/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearDayTypeEntry {
  domain: WorkspaceDomain;
  by_year_day_type?: WorkspaceYearDayTypeCount[];
  peak_year_day_type?: WorkspaceYearDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain year/day-type directory with whole-scope values. */
export interface WorkspaceYearDayTypes {
  year_day_types?: WorkspaceYearDayTypeEntry[];
  total_records: number;
  busiest_year_day_type?: WorkspaceYearDayTypeCount | null;
  generated_at: Timestamp;
}

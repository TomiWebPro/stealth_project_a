/**
 * Authoritative workspace activity ISO-week/hour directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×24 (ISO week-of-year × UTC hour) record-count directory.
 * Cells are emitted w01-first, hour-ascending with a lowest-cell-first tie-break,
 * sharing the ISO-week and hour-of-day vocabularies with their profile directories.
 * Completes the hour cross-tab row alongside year/half-year/season/quarter/month/hour directories.
 * Weeks: w01..w53 (ISO week numbers; w53 only fills in 53-week years).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeek } from "./workspaceWeeks";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/UTC-hour cell in the window. */
export interface WorkspaceIsoWeekHourCount {
  week: WorkspaceWeek;
  hour: number;
  count: number;
}

/** ISO-week/hour directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekHourEntry {
  domain: WorkspaceDomain;
  by_week_hour?: WorkspaceIsoWeekHourCount[];
  peak_week_hour?: WorkspaceIsoWeekHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/hour directory with whole-scope values. */
export interface WorkspaceIsoWeekHours {
  week_hours?: WorkspaceIsoWeekHourEntry[];
  total_records: number;
  busiest_week_hour?: WorkspaceIsoWeekHourCount | null;
  generated_at: Timestamp;
}

/**
 * Authoritative workspace activity ISO-week/quarter directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_quarters.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×4 (ISO week-of-year ×
 * calendar quarter) directory.
 * Cells are emitted ISO-week-first (w01 before w53), then q1-first (q1
 * before q4), with a lowest-cell-first tie-break, sharing the ISO-week and
 * quarter vocabularies with their profile directories.
 */

import type { WorkspaceWeek } from "./workspaceWeeks";
import type { WorkspaceQuarter } from "./workspaceQuarters";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/quarter cell in the window. */
export interface WorkspaceIsoWeekQuarterCount {
  iso_week: WorkspaceWeek;
  quarter: WorkspaceQuarter;
  count: number;
}

/** ISO-week/quarter directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekQuarterEntry {
  domain: WorkspaceDomain;
  by_iso_week_quarter?: WorkspaceIsoWeekQuarterCount[];
  peak_iso_week_quarter?: WorkspaceIsoWeekQuarterCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/quarter directory with whole-scope values. */
export interface WorkspaceIsoWeekQuarters {
  iso_week_quarters?: WorkspaceIsoWeekQuarterEntry[];
  total_records: number;
  busiest_iso_week_quarter?: WorkspaceIsoWeekQuarterCount | null;
  generated_at: Timestamp;
}

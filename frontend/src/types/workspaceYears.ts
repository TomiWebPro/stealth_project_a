/**
 * Authoritative workspace activity year-profile directory contracts.
 * Mirrors backend/app/schemas/workspace_years.py — do not change one side without the other.
 * One request for a zero-filled per-domain relative-year record-count distribution.
 * `y0` is the calendar year of `generated_at`, `y1` the year before it, through `y3`.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Stable relative-year (y0..y3) vocabulary shared by every profile bucket. */
export type WorkspaceYear = "y0" | "y1" | "y2" | "y3";

/** Record count for one relative year within a domain's history window. */
export interface WorkspaceYearCount {
  year: WorkspaceYear;
  count: number;
}

/** Year profile of one domain, from its own calendar derivation. */
export interface WorkspaceYearEntry {
  domain: WorkspaceDomain;
  by_year?: WorkspaceYearCount[];
  peak_year?: WorkspaceYear | null;
  active_years: number;
}

/** Zero-filled per-domain year directory with whole-scope values. */
export interface WorkspaceYears {
  years?: WorkspaceYearEntry[];
  total_records: number;
  busiest_year?: WorkspaceYear | null;
  generated_at: Timestamp;
}

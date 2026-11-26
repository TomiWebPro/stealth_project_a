/**
 * Authoritative workspace activity half-year profile directory contracts.
 * Mirrors backend/app/schemas/workspace_half_years.py — do not change one side without the other.
 * One request for a zero-filled per-domain half-year record-count distribution.
 * `h1` (Jan-Jun) and `h2` (Jul-Dec) are the stable string keys.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Stable 1..2 half-year (h1/h2) vocabulary shared by every profile bucket. */
export type WorkspaceHalfYear = "h1" | "h2";

/** Record count for one half-year within a domain's history window. */
export interface WorkspaceHalfYearCount {
  half: WorkspaceHalfYear;
  count: number;
}

/** Half-year profile of one domain, from its own calendar derivation. */
export interface WorkspaceHalfYearEntry {
  domain: WorkspaceDomain;
  by_half?: WorkspaceHalfYearCount[];
  peak_half?: WorkspaceHalfYear | null;
  active_halves: number;
}

/** Zero-filled per-domain half-year directory with whole-scope values. */
export interface WorkspaceHalfYears {
  halves?: WorkspaceHalfYearEntry[];
  total_records: number;
  busiest_half?: WorkspaceHalfYear | null;
  generated_at: Timestamp;
}

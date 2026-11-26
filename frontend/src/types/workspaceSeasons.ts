/**
 * Authoritative workspace activity season profile directory contracts.
 * Mirrors backend/app/schemas/workspace_seasons.py — do not change one side without the other.
 * One request for a zero-filled per-domain season record-count distribution.
 * Meteorological seasons: spring (Mar-May), summer (Jun-Aug), autumn (Sep-Nov),
 * winter (Dec-Feb) — deliberately distinct from calendar quarters.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Stable spring/summer/autumn/winter vocabulary shared by every profile bucket. */
export type WorkspaceSeason = "spring" | "summer" | "autumn" | "winter";

/** Record count for one season within a domain's history window. */
export interface WorkspaceSeasonCount {
  season: WorkspaceSeason;
  count: number;
}

/** Season profile of one domain, from its own calendar derivation. */
export interface WorkspaceSeasonEntry {
  domain: WorkspaceDomain;
  by_season?: WorkspaceSeasonCount[];
  peak_season?: WorkspaceSeason | null;
  active_seasons: number;
}

/** Zero-filled per-domain season directory with whole-scope values. */
export interface WorkspaceSeasons {
  seasons?: WorkspaceSeasonEntry[];
  total_records: number;
  busiest_season?: WorkspaceSeason | null;
  generated_at: Timestamp;
}

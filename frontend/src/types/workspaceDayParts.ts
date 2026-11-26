/**
 * Authoritative workspace activity day-part profile directory contracts.
 * Mirrors backend/app/schemas/workspace_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain night/morning/afternoon/evening record-count distribution.
 * Parts are 6-hour UTC bands with a canonical night-first tie-break.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Canonical 6-hour UTC day part shared by buckets, peaks and the busiest label. */
export type WorkspaceDayPart = "night" | "morning" | "afternoon" | "evening";

/** Record count for one day part within a domain's history window. */
export interface WorkspaceDayPartCount {
  part: WorkspaceDayPart;
  count: number;
}

/** Day-part profile of one domain, from its own canonical feed derivation. */
export interface WorkspaceDayPartEntry {
  domain: WorkspaceDomain;
  by_part?: WorkspaceDayPartCount[];
  peak_part?: WorkspaceDayPart | null;
  active_parts: number;
}

/** Zero-filled per-domain day-part directory with whole-scope values. */
export interface WorkspaceDayParts {
  parts?: WorkspaceDayPartEntry[];
  total_records: number;
  busiest_part?: WorkspaceDayPart | null;
  generated_at: Timestamp;
}

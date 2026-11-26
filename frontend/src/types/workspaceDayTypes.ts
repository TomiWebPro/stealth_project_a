/**
 * Authoritative workspace activity day-type profile directory contracts.
 * Mirrors backend/app/schemas/workspace_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain weekday/weekend record-count distribution.
 * `weekday` (Mon-Fri) and `weekend` (Sat-Sun) are the stable string keys.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Stable 1..2 day-type (weekday/weekend) vocabulary shared by every bucket. */
export type WorkspaceDayType = "weekday" | "weekend";

/** Record count for one day type within a domain's history window. */
export interface WorkspaceDayTypeCount {
  day_type: WorkspaceDayType;
  count: number;
}

/** Day-type profile of one domain, from its own calendar derivation. */
export interface WorkspaceDayTypeEntry {
  domain: WorkspaceDomain;
  by_day_type?: WorkspaceDayTypeCount[];
  peak_day_type?: WorkspaceDayType | null;
  active_day_types: number;
}

/** Zero-filled per-domain day-type directory with whole-scope values. */
export interface WorkspaceDayTypes {
  day_types?: WorkspaceDayTypeEntry[];
  total_records: number;
  busiest_day_type?: WorkspaceDayType | null;
  generated_at: Timestamp;
}

/**
 * Authoritative unified timeline statistics contracts.
 * Mirrors backend/app/schemas/timeline_stats.py — do not change one side without the other.
 */

import type { TimelineKindCount } from "./timeline";
import type { Timestamp, Uuid } from "./common";

/** Timeline activity recorded for one project. */
export interface TimelineProjectCount {
  project_id: Uuid;
  entries: number;
}

/** Timeline metrics derived from the authoritative cross-domain stream. */
export interface TimelineStats {
  total_entries: number;
  total_projects: number;
  by_kind?: TimelineKindCount[];
  by_project?: TimelineProjectCount[];
  newest_entry_at?: Timestamp | null;
  generated_at: Timestamp;
}

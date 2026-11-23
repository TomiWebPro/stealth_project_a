/**
 * Authoritative timeline-domain overview contracts.
 * Mirrors backend/app/schemas/timeline_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { TimelineEntry, TimelineKindCount } from "./timeline";
import type { TimelineProjectCount } from "./timelineStats";

/** Whole-scope timeline totals derived from the authoritative stream. */
export interface TimelineDomainOverviewCounts {
  total_entries: number;
  total_projects: number;
}

/** A timeline dashboard snapshot: stats-shared totals/breakdowns + a recent page. */
export interface TimelineDomainOverview {
  counts: TimelineDomainOverviewCounts;
  by_kind?: TimelineKindCount[];
  by_project?: TimelineProjectCount[];
  recent_entries?: TimelineEntry[];
  newest_entry_at?: Timestamp | null;
  generated_at: Timestamp;
}

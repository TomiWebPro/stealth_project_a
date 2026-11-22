/**
 * Authoritative activity-domain overview contracts.
 * Mirrors backend/app/schemas/activity_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { ActivityEvent } from "./activity";
import type { ActivityKindCount, ActivityProjectCount } from "./activityStats";

/** Whole-scope activity totals derived from the authoritative event stream. */
export interface ActivityDomainOverviewCounts {
  total_events: number;
  total_participants: number;
}

/** An activity-domain dashboard snapshot: stats-shared totals/breakdowns + recent events. */
export interface ActivityDomainOverview {
  counts: ActivityDomainOverviewCounts;
  by_kind?: ActivityKindCount[];
  by_project?: ActivityProjectCount[];
  recent_events?: ActivityEvent[];
  newest_event_at?: Timestamp | null;
  generated_at: Timestamp;
}

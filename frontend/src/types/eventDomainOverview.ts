/**
 * Authoritative event-domain overview contracts.
 * Mirrors backend/app/schemas/event_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { EventFeedItem } from "./eventFeed";
import type { EventJobCount, EventTypeCount } from "./eventStats";

/** Whole-scope job-event totals derived from the authoritative store. */
export interface EventDomainOverviewCounts {
  total_events: number;
  total_jobs: number;
}

/** A job-event-domain dashboard snapshot: stats-shared totals/breakdowns + recent events. */
export interface EventDomainOverview {
  counts: EventDomainOverviewCounts;
  by_type?: EventTypeCount[];
  by_job?: EventJobCount[];
  recent_events?: EventFeedItem[];
  newest_event_at?: Timestamp | null;
  generated_at: Timestamp;
}

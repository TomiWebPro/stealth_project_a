/**
 * Authoritative workspace calendar contracts.
 * Mirrors backend/app/schemas/workspace_calendar.py — do not change one side without the other.
 * One filterable page of UTC-day buckets aggregating every authoritative per-domain calendar.
 */

import type { Timestamp } from "./common";

/** Canonical domain whose calendar contributes to the unified workspace calendar. */
export type WorkspaceCalendarDomain =
  | "activity"
  | "asset"
  | "collaboration"
  | "comment"
  | "conversation"
  | "event"
  | "extension"
  | "job"
  | "lineage"
  | "membership"
  | "message"
  | "orchestration"
  | "organization"
  | "pipeline"
  | "project"
  | "publish"
  | "retry"
  | "search"
  | "tag"
  | "timeline"
  | "upload"
  | "user"
  | "version";

/** Recorded events for one canonical domain. */
export interface WorkspaceCalendarDomainCount {
  domain: WorkspaceCalendarDomain;
  count: number;
}

/** Activity recorded on one UTC calendar day (YYYY-MM-DD). */
export interface WorkspaceCalendarDay {
  date: string;
  count: number;
  by_domain?: WorkspaceCalendarDomainCount[];
}

/** Newest-first page of active days plus whole-scope activity totals. */
export interface WorkspaceCalendar {
  days?: WorkspaceCalendarDay[];
  total: number;
  total_events: number;
  by_domain?: WorkspaceCalendarDomainCount[];
  generated_at: Timestamp;
}

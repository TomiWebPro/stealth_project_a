/**
 * Authoritative organization-calendar contracts.
 * Mirrors backend/app/schemas/organization_calendar.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";

/** Adoption activity of an organization created on a day (active/empty). */
export type OrganizationActivity = "active" | "empty";

/** Number of organizations created in one adoption-activity bucket. */
export interface OrganizationActivityCount {
  activity: OrganizationActivity;
  organizations: number;
}

/** Organizations created on one UTC calendar day (YYYY-MM-DD). */
export interface OrganizationCalendarDay {
  date: string;
  count: number;
  by_activity?: OrganizationActivityCount[];
}

/** Newest-first page of active days plus whole-scope organization totals. */
export interface OrganizationCalendar {
  days?: OrganizationCalendarDay[];
  total: number;
  total_organizations: number;
  by_activity?: OrganizationActivityCount[];
  newest_organization_at?: Timestamp | null;
  generated_at: Timestamp;
}

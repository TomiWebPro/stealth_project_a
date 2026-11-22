/**
 * Authoritative organization-membership calendar contracts.
 * Mirrors backend/app/schemas/membership_calendar.py — do not change one side without the other.
 */

import type { RoleMemberCount } from "./organizationStats";
import type { Timestamp } from "./common";

/** Memberships joined on one UTC calendar day (YYYY-MM-DD). */
export interface MembershipCalendarDay {
  date: string;
  count: number;
  by_role?: RoleMemberCount[];
}

/** Newest-first page of active days plus whole-scope membership totals. */
export interface MembershipCalendar {
  days?: MembershipCalendarDay[];
  total: number;
  total_memberships: number;
  by_role?: RoleMemberCount[];
  newest_membership_at?: Timestamp | null;
  generated_at: Timestamp;
}

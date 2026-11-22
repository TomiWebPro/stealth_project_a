/**
 * Authoritative user/account calendar contracts.
 * Mirrors backend/app/schemas/user_calendar.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";

/** Avatar coverage of an account created on a day (with_avatar/without_avatar). */
export type UserAvatar = "with_avatar" | "without_avatar";

/** Number of accounts created in one avatar-coverage bucket. */
export interface UserAvatarCount {
  avatar: UserAvatar;
  users: number;
}

/** Accounts created on one UTC calendar day (YYYY-MM-DD). */
export interface UserCalendarDay {
  date: string;
  count: number;
  by_avatar?: UserAvatarCount[];
}

/** Newest-first page of active days plus whole-scope account totals. */
export interface UserCalendar {
  days?: UserCalendarDay[];
  total: number;
  total_users: number;
  total_memberships: number;
  with_avatar: number;
  by_avatar?: UserAvatarCount[];
  newest_user_at?: Timestamp | null;
  generated_at: Timestamp;
}

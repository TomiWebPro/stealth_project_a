/**
 * Display models for the authoritative user/account calendar (C462/C464/C465
 * follow-up). Every value rendered by `UserCalendarPanel` is derived here from
 * the raw `UserCalendar` payload so empty, partial and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * The backend keeps no second index: it buckets the very same account
 * projection the user feed and stats views read into UTC calendar days, with a
 * zero-filled avatar-coverage breakdown. All helpers tolerate `undefined`
 * (query not settled / failed) and return zero-filled, render-safe values. The
 * heatmap palette and day/relative labels are the shared helpers used by every
 * other calendar panel; the canonical avatar order/labels are reused from
 * `lib/userCalendar` so this view cannot drift from the other user screens.
 */

import type { UserCalendarOptions } from "../../lib/userCalendar";
import { USER_AVATARS } from "../../lib/userCalendar";
import type {
  UserAvatar,
  UserAvatarCount,
  UserCalendar,
  UserCalendarDay,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import {
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";

// Shared heatmap palette + weekday labels reused verbatim by the other calendars.
export {
  CALENDAR_WEEKDAY_LABELS,
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";

const DAY_MS = 86_400_000;
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** Page-size chips: number of active days requested from the authority. */
export const USER_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Human label for an avatar-coverage bucket. */
export function userAvatarLabel(avatar: UserAvatar): string {
  return avatar === "with_avatar" ? "With avatar" : "Without avatar";
}

/** Badge/heatmap tone for an avatar-coverage bucket. */
export function userAvatarTone(avatar: UserAvatar): BadgeTone {
  return avatar === "with_avatar" ? "success" : "neutral";
}

/** Hook query options derived from the selected page size and optional org scope. */
export function buildUserCalendarOptions(limit: number, orgId?: string): UserCalendarOptions {
  return orgId ? { limit, orgId } : { limit };
}

export interface UserCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface UserCalendarAvatarRow {
  readonly avatar: UserAvatar;
  readonly label: string;
  readonly users: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface UserCalendarDaySegment {
  readonly avatar: UserAvatar;
  readonly label: string;
  readonly users: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical avatar tone. */
  readonly color: string;
}

export interface UserCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: UserCalendarDaySegment[];
}

export interface UserCalendarCell {
  readonly date: string;
  readonly dayOfMonth: number;
  readonly count: number;
  /** 0 (no activity) .. 4 (busiest), for heatmap shading. */
  readonly intensity: number;
  readonly isToday: boolean;
  readonly isFuture: boolean;
  readonly monthLabel: string;
  readonly ariaLabel: string;
}

export interface UserCalendarWeek {
  readonly key: string;
  readonly cells: UserCalendarCell[];
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function isValidDay(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Well-formed active days (defensive against malformed wire buckets). */
function activeDays(calendar?: UserCalendar): UserCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is UserCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-account and busiest-day signals. */
export function userCalendarHeadlineCards(
  calendar?: UserCalendar,
  now: number = Date.now(),
): UserCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with accounts created",
    },
    {
      key: "accounts",
      label: "Total accounts",
      value: String(calendar?.total_users ?? 0),
      hint: `${calendar?.total_memberships ?? 0} memberships in scope`,
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Accounts created in one day",
    },
    {
      key: "newest",
      label: "Newest account",
      value: calendarRelativeLabel(calendar?.newest_user_at, now) || "—",
      hint: "Most recent account",
    },
  ];
}

/** Zero-filled with/without-avatar legend from the whole-scope breakdown. */
export function userCalendarAvatarRows(
  calendar?: UserCalendar,
): UserCalendarAvatarRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_avatar ?? []) as UserAvatarCount[]) {
    if (bucket && bucket.avatar && Number.isFinite(bucket.users) && bucket.users >= 0) {
      counts.set(bucket.avatar, (counts.get(bucket.avatar) ?? 0) + bucket.users);
    }
  }
  const total = USER_AVATARS.reduce((sum, avatar) => sum + (counts.get(avatar) ?? 0), 0);
  return USER_AVATARS.map((avatar) => {
    const users = counts.get(avatar) ?? 0;
    const fraction = clamp01(total > 0 ? users / total : 0);
    return {
      avatar,
      label: userAvatarLabel(avatar),
      users,
      fraction,
      percent: Math.round(fraction * 100),
      tone: userAvatarTone(avatar),
    };
  });
}

/**
 * Newest-first active-day rows with a stacked per-avatar composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day avatar counts are re-sorted defensively into canonical
 * order.
 */
export function userCalendarDayRows(
  calendar?: UserCalendar,
  now: number = Date.now(),
): UserCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_avatar ?? []) as UserAvatarCount[]) {
      if (bucket && bucket.avatar && Number.isFinite(bucket.users) && bucket.users > 0) {
        perDay.set(bucket.avatar, (perDay.get(bucket.avatar) ?? 0) + bucket.users);
      }
    }
    const segments = USER_AVATARS.flatMap<UserCalendarDaySegment>((avatar) => {
      const users = perDay.get(avatar) ?? 0;
      if (users <= 0) return [];
      const tone: BadgeTone = userAvatarTone(avatar);
      return [{
        avatar,
        label: userAvatarLabel(avatar),
        users,
        fraction: clamp01(day.count > 0 ? users / day.count : 0),
        tone,
        color: calendarCellColor(SEGMENT_TONE_INTENSITY[tone] ?? 1),
      }];
    });
    return {
      date: day.date,
      dateLabel: calendarDateLabel(day.date),
      relativeTime: calendarRelativeLabel(`${day.date}T00:00:00Z`, now),
      count: day.count,
      fraction: clamp01(max > 0 ? day.count / max : 0),
      segments,
    };
  });
}

/**
 * Build a GitHub-style heatmap of the most recent `weeks` UTC weeks (Sunday →
 * Saturday), ending with the week containing `now`. Absent days are zero
 * activity; only returned active-day counts are coloured. Month labels attach to
 * the first week that starts in a new month.
 */
export function userCalendarHeatmapWeeks(
  calendar?: UserCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): UserCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: UserCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: UserCalendarCell[] = [];
    for (let weekday = 0; weekday < 7; weekday += 1) {
      const date = new Date(start.getTime() + (week * 7 + weekday) * DAY_MS);
      const iso = isoDay(date);
      const count = countByDay.get(iso) ?? 0;
      const isFuture = iso > todayIso;
      const isToday = iso === todayIso;
      cells.push({
        date: iso,
        dayOfMonth: date.getUTCDate(),
        count,
        intensity: isFuture ? 0 : calendarIntensity(count, max),
        isToday,
        isFuture,
        monthLabel: "",
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "account" : "accounts"}`,
      });
    }
    const firstDay = new Date(start.getTime() + week * 7 * DAY_MS);
    const month = firstDay.getUTCMonth();
    if (month !== lastMonth) {
      const first = cells[0];
      if (first) cells[0] = { ...first, monthLabel: MONTH_LABELS[month] ?? "" };
      lastMonth = month;
    }
    result.push({ key: isoDay(firstDay), cells });
  }
  return result;
}

/** True when the snapshot carries any active day or account. */
export function hasUserCalendarData(calendar?: UserCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_users > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function userCalendarGeneratedAtLabel(
  calendar?: UserCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

/** Scope-aware description copy for the panel header. */
export function userCalendarEmptyDescription(): string {
  return "Accounts will light up days on the calendar as teammates are added.";
}

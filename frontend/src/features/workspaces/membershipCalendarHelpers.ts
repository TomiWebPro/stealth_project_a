/**
 * Display models for the authoritative membership calendar (C439/C440/C441
 * follow-up). Every value rendered by `MembershipCalendarPanel` is derived here
 * from the raw `MembershipCalendar` payload so empty, partial, org-scoped and
 * populated states stay consistent across mock and live transports and JSX
 * stays free of inline derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * membership feed the other workspace views read into UTC calendar days, with a
 * zero-filled owner/admin/member/viewer role breakdown. All helpers tolerate
 * `undefined` (query not settled / failed) and return zero-filled, render-safe
 * values. The role order/labels/tones are reused from `membershipFeedHelpers`
 * and the canonical `MEMBER_ROLES`, so this view cannot drift from the other
 * workspace membership screens; the heatmap palette and day/relative labels are
 * the shared helpers used by every other calendar panel.
 */

import type { MembershipCalendarOptions } from "../../lib/membershipCalendar";
import { MEMBER_ROLES } from "../../lib/organizationStats";
import type {
  MemberRole,
  MembershipCalendar,
  MembershipCalendarDay,
  RoleMemberCount,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import {
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";
import {
  MEMBERSHIP_FEED_ROLES,
  membershipFeedRole,
  membershipFeedRoleFilterLabel,
} from "./membershipFeedHelpers";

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
export const MEMBERSHIP_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Role chips offered above the panel; `undefined` means "all roles". */
export const MEMBERSHIP_CALENDAR_ROLE_FILTERS: readonly (MemberRole | undefined)[] =
  MEMBERSHIP_FEED_ROLES;

/** Human label for a role chip (`undefined` is the unfiltered "All roles" chip). */
export const membershipCalendarRoleFilterLabel = membershipFeedRoleFilterLabel;

/** Hook query options derived from the active org/role scope and page size. */
export function buildMembershipCalendarOptions(
  orgId: string | undefined,
  role: MemberRole | undefined,
  limit: number,
): MembershipCalendarOptions {
  return {
    ...(orgId ? { orgId } : {}),
    ...(role ? { role } : {}),
    limit,
  };
}

export interface MembershipCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface MembershipCalendarRoleRow {
  readonly role: MemberRole;
  readonly label: string;
  readonly members: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface MembershipCalendarDaySegment {
  readonly role: MemberRole;
  readonly label: string;
  readonly members: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical role tone. */
  readonly color: string;
}

export interface MembershipCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: MembershipCalendarDaySegment[];
}

export interface MembershipCalendarCell {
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

export interface MembershipCalendarWeek {
  readonly key: string;
  readonly cells: MembershipCalendarCell[];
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
function activeDays(calendar?: MembershipCalendar): MembershipCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is MembershipCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-member and busiest-day signals. */
export function membershipCalendarHeadlineCards(
  calendar?: MembershipCalendar,
  now: number = Date.now(),
): MembershipCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with new members",
    },
    {
      key: "memberships",
      label: "Total memberships",
      value: String(calendar?.total_memberships ?? 0),
      hint: "Memberships in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Members joined in one day",
    },
    {
      key: "newest",
      label: "Newest member",
      value: calendarRelativeLabel(calendar?.newest_membership_at, now) || "—",
      hint: "Most recent join",
    },
  ];
}

/** Zero-filled owner/admin/member/viewer legend from the whole-scope breakdown. */
export function membershipCalendarRoleRows(calendar?: MembershipCalendar): MembershipCalendarRoleRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_role ?? []) as RoleMemberCount[]) {
    if (bucket && bucket.role && Number.isFinite(bucket.members) && bucket.members >= 0) {
      counts.set(bucket.role, (counts.get(bucket.role) ?? 0) + bucket.members);
    }
  }
  const total = MEMBER_ROLES.reduce((sum, role) => sum + (counts.get(role) ?? 0), 0);
  return MEMBER_ROLES.map((role) => {
    const members = counts.get(role) ?? 0;
    const fraction = clamp01(total > 0 ? members / total : 0);
    return {
      role,
      label: membershipFeedRole(role).label,
      members,
      fraction,
      percent: Math.round(fraction * 100),
      tone: membershipFeedRole(role).tone,
    };
  });
}

/**
 * Newest-first active-day rows with a stacked role composition. Day order is
 * the authority's (already newest-first by ISO date); malformed days are skipped
 * and per-day role counts are re-sorted defensively into canonical order.
 */
export function membershipCalendarDayRows(
  calendar?: MembershipCalendar,
  now: number = Date.now(),
): MembershipCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_role ?? []) as RoleMemberCount[]) {
      if (bucket && bucket.role && Number.isFinite(bucket.members) && bucket.members > 0) {
        perDay.set(bucket.role, (perDay.get(bucket.role) ?? 0) + bucket.members);
      }
    }
    const segments = MEMBER_ROLES.flatMap<MembershipCalendarDaySegment>((role) => {
      const members = perDay.get(role) ?? 0;
      if (members <= 0) return [];
      const tone: BadgeTone = membershipFeedRole(role).tone;
      return [{
        role,
        label: membershipFeedRole(role).label,
        members,
        fraction: clamp01(day.count > 0 ? members / day.count : 0),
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
export function membershipCalendarHeatmapWeeks(
  calendar?: MembershipCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): MembershipCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: MembershipCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: MembershipCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "membership" : "memberships"}`,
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

/** True when the snapshot carries any active day or membership. */
export function hasMembershipCalendarData(calendar?: MembershipCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_memberships > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function membershipCalendarGeneratedAtLabel(
  calendar?: MembershipCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

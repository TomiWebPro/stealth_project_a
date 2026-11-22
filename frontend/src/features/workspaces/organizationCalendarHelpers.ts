/**
 * Display models for the authoritative organization calendar (C458/C460/C461
 * follow-up). Every value rendered by `OrganizationCalendarPanel` is derived here
 * from the raw `OrganizationCalendar` payload so empty, partial and populated
 * states stay consistent across mock and live transports and JSX stays free of
 * inline derivation.
 *
 * The backend keeps no second index: it buckets the very same organization
 * projection the organization feed and stats views read into UTC calendar days,
 * with a zero-filled active/empty adoption breakdown. All helpers tolerate
 * `undefined` (query not settled / failed) and return zero-filled, render-safe
 * values. The heatmap palette and day/relative labels are the shared helpers used
 * by every other calendar panel; the canonical activity order/labels are reused
 * from `lib/organizationCalendar` and `organizationFeedHelpers` so this view
 * cannot drift from the other organization screens.
 */

import type { OrganizationCalendarOptions } from "../../lib/organizationCalendar";
import { ORGANIZATION_ACTIVITIES } from "../../lib/organizationCalendar";
import type {
  OrganizationActivity,
  OrganizationActivityCount,
  OrganizationCalendar,
  OrganizationCalendarDay,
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
export const ORGANIZATION_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Human label for an adoption-activity bucket. */
export function organizationActivityLabel(activity: OrganizationActivity): string {
  return activity === "active" ? "Active" : "Empty";
}

/** Badge/heatmap tone for an adoption-activity bucket. */
export function organizationActivityTone(activity: OrganizationActivity): BadgeTone {
  return activity === "active" ? "success" : "neutral";
}

/** Hook query options derived from the selected page size. */
export function buildOrganizationCalendarOptions(limit: number): OrganizationCalendarOptions {
  return { limit };
}

export interface OrganizationCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface OrganizationCalendarActivityRow {
  readonly activity: OrganizationActivity;
  readonly label: string;
  readonly organizations: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface OrganizationCalendarDaySegment {
  readonly activity: OrganizationActivity;
  readonly label: string;
  readonly organizations: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical activity tone. */
  readonly color: string;
}

export interface OrganizationCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: OrganizationCalendarDaySegment[];
}

export interface OrganizationCalendarCell {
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

export interface OrganizationCalendarWeek {
  readonly key: string;
  readonly cells: OrganizationCalendarCell[];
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
function activeDays(calendar?: OrganizationCalendar): OrganizationCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is OrganizationCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-organization and busiest-day signals. */
export function organizationCalendarHeadlineCards(
  calendar?: OrganizationCalendar,
  now: number = Date.now(),
): OrganizationCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with organizations created",
    },
    {
      key: "organizations",
      label: "Total organizations",
      value: String(calendar?.total_organizations ?? 0),
      hint: "Organizations in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Organizations created in one day",
    },
    {
      key: "newest",
      label: "Newest organization",
      value: calendarRelativeLabel(calendar?.newest_organization_at, now) || "—",
      hint: "Most recent organization",
    },
  ];
}

/** Zero-filled active/empty legend from the whole-scope breakdown. */
export function organizationCalendarActivityRows(
  calendar?: OrganizationCalendar,
): OrganizationCalendarActivityRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_activity ?? []) as OrganizationActivityCount[]) {
    if (bucket && bucket.activity && Number.isFinite(bucket.organizations) && bucket.organizations >= 0) {
      counts.set(bucket.activity, (counts.get(bucket.activity) ?? 0) + bucket.organizations);
    }
  }
  const total = ORGANIZATION_ACTIVITIES.reduce((sum, activity) => sum + (counts.get(activity) ?? 0), 0);
  return ORGANIZATION_ACTIVITIES.map((activity) => {
    const organizations = counts.get(activity) ?? 0;
    const fraction = clamp01(total > 0 ? organizations / total : 0);
    return {
      activity,
      label: organizationActivityLabel(activity),
      organizations,
      fraction,
      percent: Math.round(fraction * 100),
      tone: organizationActivityTone(activity),
    };
  });
}

/**
 * Newest-first active-day rows with a stacked per-activity composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day activity counts are re-sorted defensively into canonical
 * order.
 */
export function organizationCalendarDayRows(
  calendar?: OrganizationCalendar,
  now: number = Date.now(),
): OrganizationCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_activity ?? []) as OrganizationActivityCount[]) {
      if (bucket && bucket.activity && Number.isFinite(bucket.organizations) && bucket.organizations > 0) {
        perDay.set(bucket.activity, (perDay.get(bucket.activity) ?? 0) + bucket.organizations);
      }
    }
    const segments = ORGANIZATION_ACTIVITIES.flatMap<OrganizationCalendarDaySegment>((activity) => {
      const organizations = perDay.get(activity) ?? 0;
      if (organizations <= 0) return [];
      const tone: BadgeTone = organizationActivityTone(activity);
      return [{
        activity,
        label: organizationActivityLabel(activity),
        organizations,
        fraction: clamp01(day.count > 0 ? organizations / day.count : 0),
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
export function organizationCalendarHeatmapWeeks(
  calendar?: OrganizationCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): OrganizationCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: OrganizationCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: OrganizationCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "organization" : "organizations"}`,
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

/** True when the snapshot carries any active day or organization. */
export function hasOrganizationCalendarData(calendar?: OrganizationCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_organizations > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function organizationCalendarGeneratedAtLabel(
  calendar?: OrganizationCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

/** Scope-aware description copy for the panel header. */
export function organizationCalendarEmptyDescription(): string {
  return "Organizations will light up days on the calendar as workspaces are added.";
}

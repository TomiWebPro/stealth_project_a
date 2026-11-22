/**
 * Display models for the authoritative project calendar (C423/C424/C425
 * follow-up). Every value rendered by `ProjectCalendarPanel` is derived here from
 * the raw `ProjectCalendar` payload so empty, partial and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * project feed the project screens read into UTC calendar days, with a
 * zero-filled active/archived lifecycle breakdown. All helpers tolerate
 * `undefined` (query not settled / failed) and return zero-filled, render-safe
 * values. Lifecycle order/labels/tones are shared with `lib/projectStats` and
 * `projectFeedHelpers`, so this view cannot drift from the project feed/stats
 * screens; the heatmap palette and day/relative labels are the shared helpers
 * used by every other calendar panel.
 */

import type { ProjectCalendarOptions } from "../../lib/projectCalendar";
import { PROJECT_LIFECYCLES } from "../../lib/projectStats";
import type {
  ProjectCalendar,
  ProjectCalendarDay,
  ProjectLifecycle,
  ProjectLifecycleCount,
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
  PROJECT_FEED_LIFECYCLE_FILTERS,
  projectFeedLifecycleChipLabel,
  projectFeedLifecycleLabel,
  projectFeedLifecycleTone,
} from "./projectFeedHelpers";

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
export const PROJECT_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Lifecycle chips offered above the panel; `undefined` means "all lifecycles". */
export const PROJECT_CALENDAR_LIFECYCLE_FILTERS: readonly (ProjectLifecycle | undefined)[] =
  PROJECT_FEED_LIFECYCLE_FILTERS;

/** Human label for a lifecycle chip (`undefined` is the unfiltered "All" chip). */
export const projectCalendarLifecycleChipLabel = projectFeedLifecycleChipLabel;

/** Hook query options from the active org/lifecycle scope and page size. */
export function buildProjectCalendarOptions(
  orgId: string | undefined,
  lifecycle: ProjectLifecycle | undefined,
  limit: number,
): ProjectCalendarOptions {
  return {
    ...(orgId ? { orgId } : {}),
    ...(lifecycle ? { lifecycle } : {}),
    limit,
  };
}

export interface ProjectCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface ProjectCalendarLifecycleRow {
  readonly lifecycle: ProjectLifecycle;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface ProjectCalendarDaySegment {
  readonly lifecycle: ProjectLifecycle;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical lifecycle tone. */
  readonly color: string;
}

export interface ProjectCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: ProjectCalendarDaySegment[];
}

export interface ProjectCalendarCell {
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

export interface ProjectCalendarWeek {
  readonly key: string;
  readonly cells: ProjectCalendarCell[];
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
function activeDays(calendar?: ProjectCalendar): ProjectCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is ProjectCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-project and busiest-day signals. */
export function projectCalendarHeadlineCards(
  calendar?: ProjectCalendar,
  now: number = Date.now(),
): ProjectCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with projects",
    },
    {
      key: "projects",
      label: "Total projects",
      value: String(calendar?.total_projects ?? 0),
      hint: "Projects in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Projects in one day",
    },
    {
      key: "newest",
      label: "Newest project",
      value: calendarRelativeLabel(calendar?.newest_project_at, now) || "—",
      hint: "Most recent project",
    },
  ];
}

/** Zero-filled active/archived legend derived from the whole-scope breakdown. */
export function projectCalendarLifecycleRows(calendar?: ProjectCalendar): ProjectCalendarLifecycleRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_lifecycle ?? []) as ProjectLifecycleCount[]) {
    if (bucket && bucket.lifecycle && Number.isFinite(bucket.count) && bucket.count >= 0) {
      counts.set(bucket.lifecycle, (counts.get(bucket.lifecycle) ?? 0) + bucket.count);
    }
  }
  const total = PROJECT_LIFECYCLES.reduce((sum, lifecycle) => sum + (counts.get(lifecycle) ?? 0), 0);
  return PROJECT_LIFECYCLES.map((lifecycle) => {
    const count = counts.get(lifecycle) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      lifecycle,
      label: projectFeedLifecycleLabel(lifecycle),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: projectFeedLifecycleTone(lifecycle),
    };
  });
}

/**
 * Newest-first active-day rows with a stacked lifecycle composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day lifecycle counts are re-sorted defensively into canonical
 * order.
 */
export function projectCalendarDayRows(
  calendar?: ProjectCalendar,
  now: number = Date.now(),
): ProjectCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_lifecycle ?? []) as ProjectLifecycleCount[]) {
      if (bucket && bucket.lifecycle && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.lifecycle, (perDay.get(bucket.lifecycle) ?? 0) + bucket.count);
      }
    }
    const segments = PROJECT_LIFECYCLES.flatMap<ProjectCalendarDaySegment>((lifecycle) => {
      const count = perDay.get(lifecycle) ?? 0;
      if (count <= 0) return [];
      const tone: BadgeTone = projectFeedLifecycleTone(lifecycle);
      return [{
        lifecycle,
        label: projectFeedLifecycleLabel(lifecycle),
        count,
        fraction: clamp01(day.count > 0 ? count / day.count : 0),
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
export function projectCalendarHeatmapWeeks(
  calendar?: ProjectCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): ProjectCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: ProjectCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: ProjectCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "project" : "projects"}`,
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

/** True when the snapshot carries any active day or project. */
export function hasProjectCalendarData(calendar?: ProjectCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_projects > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function projectCalendarGeneratedAtLabel(
  calendar?: ProjectCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

/**
 * Display models for the authoritative job retry calendar (C426/C428/C429
 * follow-up). Every value rendered by `RetryCalendarPanel` is derived here from
 * the raw `RetryCalendar` payload so empty, partial and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * retried-job projection the retry feed reads into UTC calendar days, with a
 * zero-filled job-status breakdown. All helpers tolerate `undefined` (query not
 * settled / failed) and return zero-filled, render-safe values. Status order,
 * labels and tones are shared with `lib/retryStats`, `helpers` and
 * `retryStatsHelpers`, so this view cannot drift from the retry stats/feed
 * screens; the heatmap palette and day/relative labels are the shared helpers
 * used by every other calendar panel.
 */

import { JOB_STATUSES } from "../../lib/retryStats";
import type { RetryCalendarOptions } from "../../lib/retryCalendar";
import type {
  JobStatus,
  RetryCalendar,
  RetryCalendarDay,
  RetryStatusCount,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import {
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";
import { jobStatusLabel, jobStatusTone } from "./helpers";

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
export const RETRY_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Hook query options from the active project scope and page size. */
export function buildRetryCalendarOptions(
  projectId: string | undefined,
  limit: number,
): RetryCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

export interface RetryCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface RetryCalendarStatusRow {
  readonly status: JobStatus;
  readonly label: string;
  readonly jobs: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface RetryCalendarDaySegment {
  readonly status: JobStatus;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical job-status tone. */
  readonly color: string;
}

export interface RetryCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: RetryCalendarDaySegment[];
}

export interface RetryCalendarCell {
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

export interface RetryCalendarWeek {
  readonly key: string;
  readonly cells: RetryCalendarCell[];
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
function activeDays(calendar?: RetryCalendar): RetryCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is RetryCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-retry and busiest-day signals. */
export function retryCalendarHeadlineCards(
  calendar?: RetryCalendar,
  now: number = Date.now(),
): RetryCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with retries",
    },
    {
      key: "jobs",
      label: "Retried jobs",
      value: String(calendar?.total_jobs ?? 0),
      hint: `${calendar?.total_retries ?? 0} accepted retries`,
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Retries in one day",
    },
    {
      key: "newest",
      label: "Newest retry",
      value: calendarRelativeLabel(calendar?.newest_retry_at, now) || "—",
      hint: "Most recent activity",
    },
  ];
}

/** Zero-filled job-status legend derived from the whole-scope breakdown. */
export function retryCalendarStatusRows(calendar?: RetryCalendar): RetryCalendarStatusRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_status ?? []) as RetryStatusCount[]) {
    if (bucket && bucket.status && Number.isFinite(bucket.jobs)) {
      counts.set(bucket.status, (counts.get(bucket.status) ?? 0) + bucket.jobs);
    }
  }
  const total = JOB_STATUSES.reduce((sum, status) => sum + (counts.get(status) ?? 0), 0);
  return JOB_STATUSES.map((status) => {
    const jobs = counts.get(status) ?? 0;
    const fraction = clamp01(total > 0 ? jobs / total : 0);
    return {
      status,
      label: jobStatusLabel(status),
      jobs,
      fraction,
      percent: Math.round(fraction * 100),
      tone: jobStatusTone(status) ?? "neutral",
    };
  });
}

/**
 * Newest-first active-day rows with a stacked job-status composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day status counts are re-sorted defensively into canonical
 * order.
 */
export function retryCalendarDayRows(
  calendar?: RetryCalendar,
  now: number = Date.now(),
): RetryCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_status ?? []) as RetryStatusCount[]) {
      if (bucket && bucket.status && Number.isFinite(bucket.jobs) && bucket.jobs > 0) {
        perDay.set(bucket.status, (perDay.get(bucket.status) ?? 0) + bucket.jobs);
      }
    }
    const segments = JOB_STATUSES.flatMap<RetryCalendarDaySegment>((status) => {
      const jobs = perDay.get(status) ?? 0;
      if (jobs <= 0) return [];
      const tone: BadgeTone = jobStatusTone(status) ?? "neutral";
      return [{
        status,
        label: jobStatusLabel(status),
        count: jobs,
        fraction: clamp01(day.count > 0 ? jobs / day.count : 0),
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
export function retryCalendarHeatmapWeeks(
  calendar?: RetryCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): RetryCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: RetryCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: RetryCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "retry" : "retries"}`,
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

/** True when the snapshot carries any active day, retried job or accepted retry. */
export function hasRetryCalendarData(calendar?: RetryCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_retries > 0 || calendar.total_jobs > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function retryCalendarGeneratedAtLabel(
  calendar?: RetryCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

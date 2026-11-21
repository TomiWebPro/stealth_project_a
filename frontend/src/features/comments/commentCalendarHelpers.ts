/**
 * Display models for the authoritative daily comment calendar (C402/C404/C405
 * follow-up). Every value rendered by `CommentCalendarPanel` is derived here from
 * the raw `CommentCalendar` payload so empty, partial and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * comment feed the collaboration comments screens read into UTC calendar days,
 * with a zero-filled asset/project reference breakdown. All helpers tolerate
 * `undefined` (query not settled / failed) and return zero-filled, render-safe
 * values. Reference order, labels and tones are shared with `lib/commentStats`
 * and `commentStatsHelpers` so this view cannot drift from the comment stats/feed
 * screens; the heatmap palette and day/relative labels are the shared helpers
 * used by every other calendar panel.
 */

import type { CommentCalendarOptions } from "../../lib/commentCalendar";
import type {
  CommentCalendar,
  CommentCalendarDay,
  CommentReference,
  CommentReferenceCount,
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
  COMMENT_REFERENCE_LABELS,
  COMMENT_REFERENCE_ORDER,
  COMMENT_REFERENCE_TONES,
} from "./commentStatsHelpers";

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
export const COMMENT_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Hook query options from the active project scope and page size. */
export function buildCommentCalendarOptions(
  projectId: string | undefined,
  limit: number,
): CommentCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

export interface CommentCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface CommentCalendarReferenceRow {
  readonly reference: CommentReference;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface CommentCalendarDaySegment {
  readonly reference: CommentReference;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical reference tone. */
  readonly color: string;
}

export interface CommentCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: CommentCalendarDaySegment[];
}

export interface CommentCalendarCell {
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

export interface CommentCalendarWeek {
  readonly key: string;
  readonly cells: CommentCalendarCell[];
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
function activeDays(calendar?: CommentCalendar): CommentCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is CommentCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-comment and busiest-day signals. */
export function commentCalendarHeadlineCards(
  calendar?: CommentCalendar,
  now: number = Date.now(),
): CommentCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with comments",
    },
    {
      key: "comments",
      label: "Comments",
      value: String(calendar?.total_comments ?? 0),
      hint: "Recorded discussions",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Comments in one day",
    },
    {
      key: "newest",
      label: "Newest comment",
      value: calendarRelativeLabel(calendar?.newest_comment_at, now) || "—",
      hint: "Most recent signal",
    },
  ];
}

/** Zero-filled asset/project reference legend derived from the whole-scope breakdown. */
export function commentCalendarReferenceRows(
  calendar?: CommentCalendar,
): CommentCalendarReferenceRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_reference ?? []) as CommentReferenceCount[]) {
    if (bucket && bucket.reference && Number.isFinite(bucket.count)) {
      counts.set(bucket.reference, (counts.get(bucket.reference) ?? 0) + bucket.count);
    }
  }
  const total = COMMENT_REFERENCE_ORDER.reduce((sum, reference) => sum + (counts.get(reference) ?? 0), 0);
  return COMMENT_REFERENCE_ORDER.map((reference) => {
    const count = counts.get(reference) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      reference,
      label: COMMENT_REFERENCE_LABELS[reference] ?? reference,
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: COMMENT_REFERENCE_TONES[reference] ?? "neutral",
    };
  });
}

/**
 * Newest-first active-day rows with a stacked asset/project composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are skipped
 * and per-day reference counts are re-sorted defensively into the canonical order.
 */
export function commentCalendarDayRows(
  calendar?: CommentCalendar,
  now: number = Date.now(),
): CommentCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_reference ?? []) as CommentReferenceCount[]) {
      if (bucket && bucket.reference && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.reference, (perDay.get(bucket.reference) ?? 0) + bucket.count);
      }
    }
    const segments = COMMENT_REFERENCE_ORDER.flatMap<CommentCalendarDaySegment>((reference) => {
      const count = perDay.get(reference) ?? 0;
      if (count <= 0) return [];
      const tone: BadgeTone = COMMENT_REFERENCE_TONES[reference] ?? "neutral";
      return [{
        reference,
        label: COMMENT_REFERENCE_LABELS[reference] ?? reference,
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
export function commentCalendarHeatmapWeeks(
  calendar?: CommentCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): CommentCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: CommentCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: CommentCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "comment" : "comments"}`,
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

/** True when the snapshot carries any active day or comment. */
export function hasCommentCalendarData(calendar?: CommentCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_comments > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function commentCalendarGeneratedAtLabel(
  calendar?: CommentCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

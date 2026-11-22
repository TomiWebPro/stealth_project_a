/**
 * Display models for the authoritative collaboration calendar (C454/C456/C457
 * follow-up). Every value rendered by `CollaborationCalendarPanel` is derived here
 * from the raw `CollaborationCalendar` payload so empty, partial, project-scoped
 * and populated states stay consistent across mock and live transports and JSX
 * stays free of inline derivation.
 *
 * The backend keeps no second index: it buckets the very same presence/comment
 * signal projection the collaboration feed and stats views read into UTC calendar
 * days, with a zero-filled presence/comment per-kind breakdown. All helpers
 * tolerate `undefined` (query not settled / failed) and return zero-filled,
 * render-safe values. Signal order/labels/tones are reused from
 * `lib/collaborationFeed` and `collaborationFeedHelpers` so this view cannot drift
 * from the other collaboration screens; the heatmap palette and day/relative
 * labels are the shared helpers used by every other calendar panel.
 */

import { COLLABORATION_SIGNALS } from "../../lib/collaborationFeed";
import type { CollaborationCalendarOptions } from "../../lib/collaborationCalendar";
import type {
  CollaborationCalendar,
  CollaborationCalendarDay,
  CollaborationCalendarKindCount,
  CollaborationSignal,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import {
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";
import { collaborationSignalLabel, collaborationSignalTone } from "./collaborationFeedHelpers";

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
export const COLLABORATION_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Signal chips offered above the panel; `undefined` means "all signals". */
export const COLLABORATION_CALENDAR_SIGNAL_FILTERS: readonly (CollaborationSignal | undefined)[] = [
  undefined,
  ...COLLABORATION_SIGNALS,
];

/** Human label for a signal chip (`undefined` is the unfiltered "All" chip). */
export function collaborationCalendarSignalChipLabel(signal: CollaborationSignal | undefined): string {
  return signal ? collaborationSignalLabel(signal) : "All";
}

/** Hook query options derived from the active project/signal scope and page size. */
export function buildCollaborationCalendarOptions(
  projectId: string | undefined,
  signal: CollaborationSignal | undefined,
  limit: number,
): CollaborationCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(signal ? { signal } : {}),
    limit,
  };
}

export interface CollaborationCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface CollaborationCalendarKindRow {
  readonly kind: CollaborationSignal;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface CollaborationCalendarDaySegment {
  readonly kind: CollaborationSignal;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical kind tone. */
  readonly color: string;
}

export interface CollaborationCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: CollaborationCalendarDaySegment[];
}

export interface CollaborationCalendarCell {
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

export interface CollaborationCalendarWeek {
  readonly key: string;
  readonly cells: CollaborationCalendarCell[];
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
function activeDays(calendar?: CollaborationCalendar): CollaborationCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is CollaborationCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-signal and busiest-day signals. */
export function collaborationCalendarHeadlineCards(
  calendar?: CollaborationCalendar,
  now: number = Date.now(),
): CollaborationCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with collaboration signals",
    },
    {
      key: "signals",
      label: "Total signals",
      value: String(calendar?.total_signals ?? 0),
      hint: "Presence and comment signals in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Signals in one day",
    },
    {
      key: "newest",
      label: "Newest signal",
      value: calendarRelativeLabel(calendar?.newest_signal_at, now) || "—",
      hint: "Most recent signal",
    },
  ];
}

/** Zero-filled presence/comment legend from the whole-scope breakdown. */
export function collaborationCalendarKindRows(calendar?: CollaborationCalendar): CollaborationCalendarKindRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_kind ?? []) as CollaborationCalendarKindCount[]) {
    if (bucket && bucket.kind && Number.isFinite(bucket.count) && bucket.count >= 0) {
      counts.set(bucket.kind, (counts.get(bucket.kind) ?? 0) + bucket.count);
    }
  }
  const total = COLLABORATION_SIGNALS.reduce((sum, kind) => sum + (counts.get(kind) ?? 0), 0);
  return COLLABORATION_SIGNALS.map((kind) => {
    const count = counts.get(kind) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      kind,
      label: collaborationSignalLabel(kind),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: collaborationSignalTone(kind),
    };
  });
}

/**
 * Newest-first active-day rows with a stacked per-kind composition. Day order is
 * the authority's (already newest-first by ISO date); malformed days are skipped
 * and per-day kind counts are re-sorted defensively into canonical order.
 */
export function collaborationCalendarDayRows(
  calendar?: CollaborationCalendar,
  now: number = Date.now(),
): CollaborationCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_kind ?? []) as CollaborationCalendarKindCount[]) {
      if (bucket && bucket.kind && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.kind, (perDay.get(bucket.kind) ?? 0) + bucket.count);
      }
    }
    const segments = COLLABORATION_SIGNALS.flatMap<CollaborationCalendarDaySegment>((kind) => {
      const count = perDay.get(kind) ?? 0;
      if (count <= 0) return [];
      const tone: BadgeTone = collaborationSignalTone(kind);
      return [{
        kind,
        label: collaborationSignalLabel(kind),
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
export function collaborationCalendarHeatmapWeeks(
  calendar?: CollaborationCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): CollaborationCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: CollaborationCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: CollaborationCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "signal" : "signals"}`,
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

/** True when the snapshot carries any active day or collaboration signal. */
export function hasCollaborationCalendarData(calendar?: CollaborationCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_signals > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function collaborationCalendarGeneratedAtLabel(
  calendar?: CollaborationCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

/** Scope- and filter-aware description copy for the panel header. */
export function collaborationCalendarEmptyDescription(
  projectScoped: boolean,
  signalFiltered: boolean,
): string {
  if (signalFiltered) {
    return "No active days match this signal. Try a different signal or clear it.";
  }
  return projectScoped
    ? "Presence and comments in this project will appear here as teammates collaborate."
    : "Presence and comments will appear here as teammates interact with projects.";
}

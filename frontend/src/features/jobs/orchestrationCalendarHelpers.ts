/**
 * Display models for the authoritative orchestration calendar (C434/C436/C437
 * follow-up). Every value rendered by `OrchestrationCalendarPanel` is derived
 * here from the raw `OrchestrationCalendar` payload so empty, partial and
 * populated states stay consistent across mock and live transports and JSX
 * stays free of inline derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * plan/run feed the orchestration screens read into UTC calendar days, with a
 * zero-filled plan/run `by_kind` breakdown. All helpers tolerate `undefined`
 * (query not settled / failed) and return zero-filled, render-safe values. Kind
 * order, labels and tones are shared with `lib/orchestrationFeed` and
 * `orchestrationFeedHelpers`, so this view cannot drift from the orchestration
 * feed/stats screens; the heatmap palette and day/relative labels are the
 * shared helpers used by every other calendar panel.
 */

import { ORCHESTRATION_FEED_KINDS } from "../../lib/orchestrationFeed";
import type { OrchestrationCalendarOptions } from "../../lib/orchestrationCalendar";
import type {
  OrchestrationCalendar,
  OrchestrationCalendarDay,
  OrchestrationCalendarKindCount,
  OrchestrationFeedKind,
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
  ORCHESTRATION_FEED_KIND_FILTERS,
  orchestrationFeedKindChipLabel,
  orchestrationFeedKindTone,
} from "./orchestrationFeedHelpers";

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
export const ORCHESTRATION_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Plan/run chips offered above the panel; `undefined` means "all kinds". */
export const ORCHESTRATION_CALENDAR_KIND_FILTERS: readonly (OrchestrationFeedKind | undefined)[] =
  ORCHESTRATION_FEED_KIND_FILTERS;

/** Human label for a kind chip (`undefined` is the unfiltered "All" chip). */
export const orchestrationCalendarKindChipLabel = orchestrationFeedKindChipLabel;

/** Singular display label for a canonical plan/run kind. */
export function orchestrationCalendarKindLabel(kind: OrchestrationFeedKind): string {
  return kind === "plan" ? "Plan" : "Run";
}

/** Hook query options from the active project/kind scope and page size. */
export function buildOrchestrationCalendarOptions(
  projectId: string | undefined,
  kind: OrchestrationFeedKind | undefined,
  limit: number,
): OrchestrationCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(kind ? { kind } : {}),
    limit,
  };
}

export interface OrchestrationCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface OrchestrationCalendarKindRow {
  readonly kind: OrchestrationFeedKind;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface OrchestrationCalendarDaySegment {
  readonly kind: OrchestrationFeedKind;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical kind tone. */
  readonly color: string;
}

export interface OrchestrationCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: OrchestrationCalendarDaySegment[];
}

export interface OrchestrationCalendarCell {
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

export interface OrchestrationCalendarWeek {
  readonly key: string;
  readonly cells: OrchestrationCalendarCell[];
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
function activeDays(calendar?: OrchestrationCalendar): OrchestrationCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is OrchestrationCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-item and busiest-day signals. */
export function orchestrationCalendarHeadlineCards(
  calendar?: OrchestrationCalendar,
  now: number = Date.now(),
): OrchestrationCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with orchestration activity",
    },
    {
      key: "items",
      label: "Total items",
      value: String(calendar?.total_items ?? 0),
      hint: "Plans and runs in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Items in one day",
    },
    {
      key: "newest",
      label: "Newest item",
      value: calendarRelativeLabel(calendar?.newest_item_at, now) || "—",
      hint: "Most recent plan or run",
    },
  ];
}

/** Zero-filled plan/run legend derived from the whole-scope breakdown. */
export function orchestrationCalendarKindRows(calendar?: OrchestrationCalendar): OrchestrationCalendarKindRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_kind ?? []) as OrchestrationCalendarKindCount[]) {
    if (bucket && bucket.kind && Number.isFinite(bucket.count)) {
      counts.set(bucket.kind, (counts.get(bucket.kind) ?? 0) + bucket.count);
    }
  }
  const total = ORCHESTRATION_FEED_KINDS.reduce((sum, kind) => sum + (counts.get(kind) ?? 0), 0);
  return ORCHESTRATION_FEED_KINDS.map((kind) => {
    const count = counts.get(kind) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      kind,
      label: orchestrationCalendarKindLabel(kind),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: orchestrationFeedKindTone(kind),
    };
  });
}

/**
 * Newest-first active-day rows with a stacked plan/run composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day kind counts are re-sorted defensively into canonical order.
 */
export function orchestrationCalendarDayRows(
  calendar?: OrchestrationCalendar,
  now: number = Date.now(),
): OrchestrationCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_kind ?? []) as OrchestrationCalendarKindCount[]) {
      if (bucket && bucket.kind && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.kind, (perDay.get(bucket.kind) ?? 0) + bucket.count);
      }
    }
    const segments = ORCHESTRATION_FEED_KINDS.flatMap<OrchestrationCalendarDaySegment>((kind) => {
      const count = perDay.get(kind) ?? 0;
      if (count <= 0) return [];
      const tone: BadgeTone = orchestrationFeedKindTone(kind);
      return [{
        kind,
        label: orchestrationCalendarKindLabel(kind),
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
export function orchestrationCalendarHeatmapWeeks(
  calendar?: OrchestrationCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): OrchestrationCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: OrchestrationCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: OrchestrationCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "item" : "items"}`,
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

/** True when the snapshot carries any active day or orchestration item. */
export function hasOrchestrationCalendarData(calendar?: OrchestrationCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_items > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function orchestrationCalendarGeneratedAtLabel(
  calendar?: OrchestrationCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

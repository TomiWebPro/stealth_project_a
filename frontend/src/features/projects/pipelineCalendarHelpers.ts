/**
 * Display models for the authoritative production-pipeline calendar (C446/C448/
 * C449 follow-up). Every value rendered by `PipelineCalendarPanel` is derived
 * here from the raw `PipelineCalendar` payload so empty, partial, project-scoped
 * and populated states stay consistent across mock and live transports and JSX
 * stays free of inline derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * chain feed the other pipeline views read into UTC calendar days, with a
 * zero-filled training/shot/splat per-kind breakdown. All helpers tolerate
 * `undefined` (query not settled / failed) and return zero-filled, render-safe
 * values. The kind order/labels/tones are reused from `pipelineStatsHelpers`
 * and the canonical `PIPELINE_KINDS`, so this view cannot drift from the other
 * pipeline screens; the heatmap palette and day/relative labels are the shared
 * helpers used by every other calendar panel.
 */

import type { PipelineCalendarOptions } from "../../lib/pipelineCalendar";
import { PIPELINE_KINDS } from "../../lib/pipelineStats";
import type {
  PipelineCalendar,
  PipelineCalendarDay,
  PipelineCalendarKindCount,
  PipelineKind,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import {
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";
import { pipelineKindLabel, pipelineKindTone } from "./pipelineStatsHelpers";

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
export const PIPELINE_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Pipeline-kind chips offered above the panel; `undefined` means "all kinds". */
export const PIPELINE_CALENDAR_KIND_FILTERS: readonly (PipelineKind | undefined)[] = [
  undefined,
  ...PIPELINE_KINDS,
];

/** Human label for a kind chip (`undefined` is the unfiltered "All" chip). */
export function pipelineCalendarKindChipLabel(kind: PipelineKind | undefined): string {
  return kind ? pipelineKindLabel(kind) : "All";
}

/** Hook query options derived from the active project/kind scope and page size. */
export function buildPipelineCalendarOptions(
  projectId: string | undefined,
  kind: PipelineKind | undefined,
  limit: number,
): PipelineCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(kind ? { kind } : {}),
    limit,
  };
}

export interface PipelineCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface PipelineCalendarKindRow {
  readonly kind: PipelineKind;
  readonly label: string;
  readonly chains: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface PipelineCalendarDaySegment {
  readonly kind: PipelineKind;
  readonly label: string;
  readonly chains: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical kind tone. */
  readonly color: string;
}

export interface PipelineCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: PipelineCalendarDaySegment[];
}

export interface PipelineCalendarCell {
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

export interface PipelineCalendarWeek {
  readonly key: string;
  readonly cells: PipelineCalendarCell[];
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
function activeDays(calendar?: PipelineCalendar): PipelineCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is PipelineCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-chain and busiest-day signals. */
export function pipelineCalendarHeadlineCards(
  calendar?: PipelineCalendar,
  now: number = Date.now(),
): PipelineCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with new chains",
    },
    {
      key: "chains",
      label: "Total chains",
      value: String(calendar?.total_chains ?? 0),
      hint: "Chains in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Chains created in one day",
    },
    {
      key: "newest",
      label: "Newest chain",
      value: calendarRelativeLabel(calendar?.newest_chain_at, now) || "—",
      hint: "Most recent chain",
    },
  ];
}

/** Zero-filled training/shot/splat legend from the whole-scope breakdown. */
export function pipelineCalendarKindRows(calendar?: PipelineCalendar): PipelineCalendarKindRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_kind ?? []) as PipelineCalendarKindCount[]) {
    if (bucket && bucket.kind && Number.isFinite(bucket.count) && bucket.count >= 0) {
      counts.set(bucket.kind, (counts.get(bucket.kind) ?? 0) + bucket.count);
    }
  }
  const total = PIPELINE_KINDS.reduce((sum, kind) => sum + (counts.get(kind) ?? 0), 0);
  return PIPELINE_KINDS.map((kind) => {
    const chains = counts.get(kind) ?? 0;
    const fraction = clamp01(total > 0 ? chains / total : 0);
    return {
      kind,
      label: pipelineKindLabel(kind),
      chains,
      fraction,
      percent: Math.round(fraction * 100),
      tone: pipelineKindTone(kind),
    };
  });
}

/**
 * Newest-first active-day rows with a stacked per-kind composition. Day order is
 * the authority's (already newest-first by ISO date); malformed days are skipped
 * and per-day kind counts are re-sorted defensively into canonical order.
 */
export function pipelineCalendarDayRows(
  calendar?: PipelineCalendar,
  now: number = Date.now(),
): PipelineCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_kind ?? []) as PipelineCalendarKindCount[]) {
      if (bucket && bucket.kind && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.kind, (perDay.get(bucket.kind) ?? 0) + bucket.count);
      }
    }
    const segments = PIPELINE_KINDS.flatMap<PipelineCalendarDaySegment>((kind) => {
      const chains = perDay.get(kind) ?? 0;
      if (chains <= 0) return [];
      const tone: BadgeTone = pipelineKindTone(kind);
      return [{
        kind,
        label: pipelineKindLabel(kind),
        chains,
        fraction: clamp01(day.count > 0 ? chains / day.count : 0),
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
export function pipelineCalendarHeatmapWeeks(
  calendar?: PipelineCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): PipelineCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: PipelineCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: PipelineCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "chain" : "chains"}`,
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

/** True when the snapshot carries any active day or chain. */
export function hasPipelineCalendarData(calendar?: PipelineCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_chains > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function pipelineCalendarGeneratedAtLabel(
  calendar?: PipelineCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

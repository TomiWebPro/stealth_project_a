/**
 * Display models for the authoritative extension-installation calendar (C442/C444/
 * C445 follow-up). Every value rendered by `ExtensionCalendarPanel` is derived here
 * from the raw `ExtensionCalendar` payload so empty, partial, scoped and populated
 * states stay consistent across mock and live transports and JSX stays free of
 * inline derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * installation feed the extension feed/stats/overview views read into UTC calendar
 * days, with a zero-filled capability/ui/provider/runtime/bundle type breakdown.
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. The type order/labels/tones are reused from
 * `lib/extensionStats` and `extensionFeedHelpers` so this view cannot drift from
 * the other extension screens; the heatmap palette and day/relative labels are the
 * shared helpers used by every calendar panel.
 */

import type { ExtensionCalendarOptions } from "../../lib/extensionCalendar";
import { EXTENSION_TYPES } from "../../lib/extensionStats";
import type {
  ExtensionCalendar,
  ExtensionCalendarDay,
  ExtensionStatus,
  ExtensionType,
  ExtensionTypeCount,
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
  extensionFeedStatusChipLabel,
  extensionFeedTypeChipLabel,
  extensionFeedTypeTone,
} from "./extensionFeedHelpers";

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
export const EXTENSION_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Type chips offered above the panel; `undefined` means "all types". */
export const EXTENSION_CALENDAR_TYPE_FILTERS: readonly (ExtensionType | undefined)[] = [
  undefined,
  ...EXTENSION_TYPES,
];

/** Status chips offered above the panel; `undefined` means "all statuses". */
export const EXTENSION_CALENDAR_STATUS_FILTERS: readonly (ExtensionStatus | undefined)[] = [
  undefined,
  "installed",
  "enabled",
  "disabled",
  "update_available",
];

/** Human label for a type chip (`undefined` is the unfiltered "All" chip). */
export const extensionCalendarTypeFilterLabel = extensionFeedTypeChipLabel;

/** Human label for a status chip (`undefined` is the unfiltered "All" chip). */
export const extensionCalendarStatusFilterLabel = extensionFeedStatusChipLabel;

/** Hook query options derived from the active type/status scope and page size. */
export function buildExtensionCalendarOptions(
  type: ExtensionType | undefined,
  status: ExtensionStatus | undefined,
  limit: number,
): ExtensionCalendarOptions {
  return {
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    limit,
  };
}

export interface ExtensionCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface ExtensionCalendarTypeRow {
  readonly type: ExtensionType;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface ExtensionCalendarDaySegment {
  readonly type: ExtensionType;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical type tone. */
  readonly color: string;
}

export interface ExtensionCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: ExtensionCalendarDaySegment[];
}

export interface ExtensionCalendarCell {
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

export interface ExtensionCalendarWeek {
  readonly key: string;
  readonly cells: ExtensionCalendarCell[];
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
function activeDays(calendar?: ExtensionCalendar): ExtensionCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is ExtensionCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-install and busiest-day signals. */
export function extensionCalendarHeadlineCards(
  calendar?: ExtensionCalendar,
  now: number = Date.now(),
): ExtensionCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with installations",
    },
    {
      key: "installations",
      label: "Total installs",
      value: String(calendar?.total_extensions ?? 0),
      hint: "Extensions installed in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Installations in one day",
    },
    {
      key: "newest",
      label: "Newest install",
      value: calendarRelativeLabel(calendar?.newest_extension_at, now) || "—",
      hint: "Most recent installation",
    },
  ];
}

/** Zero-filled capability/ui/provider/runtime/bundle legend from the whole-scope breakdown. */
export function extensionCalendarTypeRows(calendar?: ExtensionCalendar): ExtensionCalendarTypeRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_type ?? []) as ExtensionTypeCount[]) {
    if (bucket && bucket.type && Number.isFinite(bucket.count) && bucket.count >= 0) {
      counts.set(bucket.type, (counts.get(bucket.type) ?? 0) + bucket.count);
    }
  }
  const total = EXTENSION_TYPES.reduce((sum, type) => sum + (counts.get(type) ?? 0), 0);
  return EXTENSION_TYPES.map((type) => {
    const count = counts.get(type) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    const tone = extensionFeedTypeTone(type);
    return {
      type,
      label: extensionFeedTypeChipLabel(type),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone,
    };
  });
}

/**
 * Newest-first active-day rows with a stacked per-type composition. Day order is
 * the authority's (already newest-first by ISO date); malformed days are skipped
 * and per-day type counts are re-sorted defensively into canonical order.
 */
export function extensionCalendarDayRows(
  calendar?: ExtensionCalendar,
  now: number = Date.now(),
): ExtensionCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_type ?? []) as ExtensionTypeCount[]) {
      if (bucket && bucket.type && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.type, (perDay.get(bucket.type) ?? 0) + bucket.count);
      }
    }
    const segments = EXTENSION_TYPES.flatMap<ExtensionCalendarDaySegment>((type) => {
      const count = perDay.get(type) ?? 0;
      if (count <= 0) return [];
      const tone = extensionFeedTypeTone(type);
      return [{
        type,
        label: extensionFeedTypeChipLabel(type),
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
export function extensionCalendarHeatmapWeeks(
  calendar?: ExtensionCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): ExtensionCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: ExtensionCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: ExtensionCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "installation" : "installations"}`,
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

/** True when the snapshot carries any active day or installation. */
export function hasExtensionCalendarData(calendar?: ExtensionCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_extensions > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function extensionCalendarGeneratedAtLabel(
  calendar?: ExtensionCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

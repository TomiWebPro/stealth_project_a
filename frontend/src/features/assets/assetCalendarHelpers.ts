/**
 * Display models for the authoritative asset calendar (C390/C392/C393 follow-up).
 * Every value rendered by `AssetCalendarPanel` is derived here from the raw
 * `AssetCalendar` payload so empty, partial and populated states stay consistent
 * across mock and live transports and JSX stays free of inline derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative asset
 * feed the Assets browser reads into UTC calendar days. All helpers tolerate
 * `undefined` (query not settled / failed) and return zero-filled, render-safe
 * values. Asset-type order, labels and tones are shared with `lib/assetStats`,
 * `assetStatsHelpers` and `assetFeedHelpers` so the calendar cannot drift from
 * the asset inventory stats and feed views.
 */

import { ASSET_TYPES } from "../../lib/assetStats";
import type { AssetCalendarOptions } from "../../lib/assetCalendar";
import type {
  AssetCalendar,
  AssetCalendarDay,
  AssetType,
  AssetTypeCount,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { assetTypeTone } from "./helpers";
import { assetTypeLabel } from "./assetStatsHelpers";
import {
  calendarCellColor,
  SEGMENT_TONE_INTENSITY,
} from "../activity/activityCalendarHelpers";

// Shared heatmap palette + tone intensity reused verbatim by the calendar panels.
export { calendarCellColor, SEGMENT_TONE_INTENSITY } from "../activity/activityCalendarHelpers";

const DAY_MS = 86_400_000;
const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** Page-size chips: number of active days requested from the authority. */
export const ASSET_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Type chips offered above the panel; `undefined` means "all types". */
export const ASSET_CALENDAR_TYPE_FILTERS: readonly (AssetType | undefined)[] = [
  undefined,
  ...ASSET_TYPES,
];

/** Human label for a type chip (`undefined` is the unfiltered "All" chip). */
export function assetCalendarTypeChipLabel(type: AssetType | undefined): string {
  return type === undefined ? "All" : assetTypeLabel(type);
}

/** Hook query options from the active project/type scope and page size. */
export function buildAssetCalendarOptions(
  projectId: string | undefined,
  type: AssetType | undefined,
  limit: number,
): AssetCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(type ? { type } : {}),
    limit,
  };
}

export interface AssetCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface AssetCalendarTypeRow {
  readonly type: AssetType;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface AssetCalendarDaySegment {
  readonly type: AssetType;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical type tone. */
  readonly color: string;
}

export interface AssetCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: AssetCalendarDaySegment[];
}

export interface AssetCalendarCell {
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

export interface AssetCalendarWeek {
  readonly key: string;
  readonly cells: AssetCalendarCell[];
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

const dateFormatter = new Intl.DateTimeFormat("en", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** Friendly "Jan 5, 2026" label for an ISO UTC day. */
export function calendarDateLabel(iso: string): string {
  if (!isValidDay(iso)) return "";
  const parsed = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? "" : dateFormatter.format(parsed);
}

/** Relative label for an ISO timestamp, or an empty string when absent. */
export function calendarRelativeLabel(value?: string | null, now: number = Date.now()): string {
  if (!value) return "";
  return formatRelative(value, now);
}

/** Whole-scope counts plus newest-asset and busiest-day signals. */
export function assetCalendarHeadlineCards(
  calendar?: AssetCalendar,
  now: number = Date.now(),
): AssetCalendarCard[] {
  const days = (calendar?.days ?? []).filter(
    (day): day is AssetCalendarDay => Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with assets",
    },
    {
      key: "assets",
      label: "Total assets",
      value: String(calendar?.total_assets ?? 0),
      hint: "Assets in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Assets in one day",
    },
    {
      key: "newest",
      label: "Newest asset",
      value: calendarRelativeLabel(calendar?.newest_asset_at, now) || "—",
      hint: "Most recent asset",
    },
  ];
}

/** Zero-filled per-type legend derived from the whole-scope breakdown. */
export function assetCalendarTypeRows(calendar?: AssetCalendar): AssetCalendarTypeRow[] {
  const counts = new Map<string, number>();
  for (const bucket of calendar?.by_type ?? []) {
    if (bucket && bucket.type && Number.isFinite(bucket.count)) {
      counts.set(bucket.type, (counts.get(bucket.type) ?? 0) + bucket.count);
    }
  }
  const total = ASSET_TYPES.reduce((sum, type) => sum + (counts.get(type) ?? 0), 0);
  return ASSET_TYPES.map((type) => {
    const count = counts.get(type) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      type,
      label: assetTypeLabel(type),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: assetTypeTone(type),
    };
  });
}

/**
 * Newest-first active-day rows with a stacked per-type composition. Day order is
 * the authority's (already newest-first by ISO date); malformed days are skipped
 * and per-day type counts are re-sorted defensively into the canonical order.
 */
export function assetCalendarDayRows(
  calendar?: AssetCalendar,
  now: number = Date.now(),
): AssetCalendarDayRow[] {
  const days = (calendar?.days ?? []).filter(
    (day): day is AssetCalendarDay => Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_type ?? []) as AssetTypeCount[]) {
      if (bucket && bucket.type && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.type, (perDay.get(bucket.type) ?? 0) + bucket.count);
      }
    }
    const segments = ASSET_TYPES.flatMap<AssetCalendarDaySegment>((type) => {
      const count = perDay.get(type) ?? 0;
      if (count <= 0) return [];
      const tone: BadgeTone = assetTypeTone(type);
      return [{
        type,
        label: assetTypeLabel(type),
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

/** 0..4 intensity bucket for a day relative to the busiest active day. */
export function calendarIntensity(count: number, max: number): number {
  if (!Number.isFinite(count) || count <= 0 || !Number.isFinite(max) || max <= 0) return 0;
  const ratio = count / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

/**
 * Build a GitHub-style heatmap of the most recent `weeks` UTC weeks (Sunday →
 * Saturday), ending with the week containing `now`. Absent days are zero
 * activity; only the returned active-day counts are coloured. Month labels are
 * attached to the first week that starts in a new month.
 */
export function assetCalendarHeatmapWeeks(
  calendar?: AssetCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): AssetCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = (calendar?.days ?? []).filter(
    (day): day is AssetCalendarDay => Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const today = new Date(now);
  const todayIso = isoDay(today);
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: AssetCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: AssetCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "asset" : "assets"}`,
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

/** Weekday column labels, Sunday-first, matching `assetCalendarHeatmapWeeks`. */
export const CALENDAR_WEEKDAY_LABELS: readonly string[] = WEEKDAY_LABELS;

/** True when the snapshot carries any active day or asset. */
export function hasAssetCalendarData(calendar?: AssetCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_assets > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function assetCalendarGeneratedAtLabel(
  calendar?: AssetCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

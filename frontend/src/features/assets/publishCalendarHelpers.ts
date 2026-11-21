/**
 * Display models for the authoritative daily publish calendar (C398/C400/C401
 * follow-up). Every value rendered by `PublishCalendarPanel` is derived here from
 * the raw `PublishCalendar` payload so empty, partial and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * publish feed the published-deliverables screens read into UTC calendar days,
 * with a zero-filled per-asset-type breakdown. All helpers tolerate `undefined`
 * (query not settled / failed) and return zero-filled, render-safe values. Asset
 * type order, labels and tones are shared with `lib/assetStats`,
 * `assetStatsHelpers` and the other calendar panels so this view cannot drift.
 */

import { ASSET_TYPES } from "../../lib/assetStats";
import type { PublishCalendarOptions } from "../../lib/publishCalendar";
import type {
  AssetType,
  AssetTypeCount,
  PublishCalendar,
  PublishCalendarDay,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { assetTypeLabel } from "./assetStatsHelpers";
import { assetTypeTone } from "./helpers";
import {
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "./assetCalendarHelpers";

// Shared heatmap palette + weekday labels reused verbatim by the other calendars.
export {
  CALENDAR_WEEKDAY_LABELS,
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "./assetCalendarHelpers";

const DAY_MS = 86_400_000;
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** Page-size chips: number of active days requested from the authority. */
export const PUBLISH_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Hook query options from the active project scope and page size. */
export function buildPublishCalendarOptions(
  projectId: string | undefined,
  limit: number,
): PublishCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

export interface PublishCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface PublishCalendarTypeRow {
  readonly type: AssetType;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface PublishCalendarDaySegment {
  readonly type: AssetType;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical asset type tone. */
  readonly color: string;
}

export interface PublishCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: PublishCalendarDaySegment[];
}

export interface PublishCalendarCell {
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

export interface PublishCalendarWeek {
  readonly key: string;
  readonly cells: PublishCalendarCell[];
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
function activeDays(calendar?: PublishCalendar): PublishCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is PublishCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-publish and busiest-day signals. */
export function publishCalendarHeadlineCards(
  calendar?: PublishCalendar,
  now: number = Date.now(),
): PublishCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with publications",
    },
    {
      key: "published",
      label: "Published",
      value: String(calendar?.total_published ?? 0),
      hint: "Assets with publish receipts",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Publishes in one day",
    },
    {
      key: "newest",
      label: "Newest publish",
      value: calendarRelativeLabel(calendar?.newest_published_at, now) || "—",
      hint: "Most recent delivery",
    },
  ];
}

/** Zero-filled per-asset-type legend derived from the whole-scope breakdown. */
export function publishCalendarTypeRows(calendar?: PublishCalendar): PublishCalendarTypeRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_type ?? []) as AssetTypeCount[]) {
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
export function publishCalendarDayRows(
  calendar?: PublishCalendar,
  now: number = Date.now(),
): PublishCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_type ?? []) as AssetTypeCount[]) {
      if (bucket && bucket.type && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.type, (perDay.get(bucket.type) ?? 0) + bucket.count);
      }
    }
    const segments = ASSET_TYPES.flatMap<PublishCalendarDaySegment>((type) => {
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

/**
 * Build a GitHub-style heatmap of the most recent `weeks` UTC weeks (Sunday →
 * Saturday), ending with the week containing `now`. Absent days are zero
 * activity; only returned active-day counts are coloured. Month labels attach to
 * the first week that starts in a new month.
 */
export function publishCalendarHeatmapWeeks(
  calendar?: PublishCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): PublishCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: PublishCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: PublishCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "publish" : "publishes"}`,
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

/** True when the snapshot carries any active day or published asset. */
export function hasPublishCalendarData(calendar?: PublishCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_published > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function publishCalendarGeneratedAtLabel(
  calendar?: PublishCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

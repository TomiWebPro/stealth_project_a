/**
 * Display models for the authoritative asset version calendar (C394/C396/C397
 * follow-up). Every value rendered by `VersionCalendarPanel` is derived here from
 * the raw `VersionCalendar` payload so empty, partial and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * version feed the asset version screens read into UTC calendar days, with an
 * ascending per-version-number breakdown. All helpers tolerate `undefined`
 * (query not settled / failed) and return zero-filled, render-safe values.
 * Version labels are shared with `versionStatsHelpers`/`versionFeedHelpers` and
 * the heatmap palette with the other calendar panels so this view cannot drift.
 */

import type { VersionCalendarOptions } from "../../lib/versionCalendar";
import type {
  VersionCalendar,
  VersionCalendarDay,
  VersionNumberCount,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { versionNumberLabel } from "./versionStatsHelpers";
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

/** Deterministic badge/segment tone per version number (v1, v2, ... cycle). */
const VERSION_TONES: readonly BadgeTone[] = ["info", "accent", "success", "warning", "neutral", "danger"];

/** Page-size chips: number of active days requested from the authority. */
export const VERSION_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Hook query options from the active project scope and page size. */
export function buildVersionCalendarOptions(
  projectId: string | undefined,
  limit: number,
): VersionCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

/** Stable tone for a version-number badge or stacked segment. */
export function versionCalendarVersionTone(version: number): BadgeTone {
  if (!Number.isInteger(version) || version < 1) return "neutral";
  return VERSION_TONES[(version - 1) % VERSION_TONES.length] ?? "neutral";
}

export interface VersionCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface VersionCalendarVersionRow {
  readonly version: number;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface VersionCalendarDaySegment {
  readonly version: number;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical version tone. */
  readonly color: string;
}

export interface VersionCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: VersionCalendarDaySegment[];
}

export interface VersionCalendarCell {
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

export interface VersionCalendarWeek {
  readonly key: string;
  readonly cells: VersionCalendarCell[];
}

function isValidDay(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Well-formed active days (defensive against malformed wire buckets). */
function activeDays(calendar?: VersionCalendar): VersionCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is VersionCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-version and busiest-day signals. */
export function versionCalendarHeadlineCards(
  calendar?: VersionCalendar,
  now: number = Date.now(),
): VersionCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with versions",
    },
    {
      key: "versions",
      label: "Total versions",
      value: String(calendar?.total_versions ?? 0),
      hint: "Version records in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Versions in one day",
    },
    {
      key: "newest",
      label: "Newest version",
      value: calendarRelativeLabel(calendar?.newest_version_at, now) || "—",
      hint: "Most recent version",
    },
  ];
}

/** Ascending per-version legend derived from the whole-scope breakdown. */
export function versionCalendarVersionRows(calendar?: VersionCalendar): VersionCalendarVersionRow[] {
  const counts = new Map<number, number>();
  for (const bucket of (calendar?.by_version ?? []) as VersionNumberCount[]) {
    if (bucket && Number.isFinite(bucket.version) && Number.isFinite(bucket.count)) {
      counts.set(bucket.version, (counts.get(bucket.version) ?? 0) + bucket.count);
    }
  }
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  return [...counts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([version, count]) => {
      const fraction = clamp01(total > 0 ? count / total : 0);
      return {
        version,
        label: versionNumberLabel(version),
        count,
        fraction,
        percent: Math.round(fraction * 100),
        tone: versionCalendarVersionTone(version),
      };
    });
}

/**
 * Newest-first active-day rows with a stacked per-version composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day version counts are re-sorted defensively ascending.
 */
export function versionCalendarDayRows(
  calendar?: VersionCalendar,
  now: number = Date.now(),
): VersionCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perVersion = new Map<number, number>();
    for (const bucket of (day.by_version ?? []) as VersionNumberCount[]) {
      if (bucket && Number.isFinite(bucket.version) && Number.isFinite(bucket.count) && bucket.count > 0) {
        perVersion.set(bucket.version, (perVersion.get(bucket.version) ?? 0) + bucket.count);
      }
    }
    const segments = [...perVersion.entries()]
      .sort((a, b) => a[0] - b[0])
      .map<VersionCalendarDaySegment>(([version, count]) => {
        const tone = versionCalendarVersionTone(version);
        return {
          version,
          label: versionNumberLabel(version),
          count,
          fraction: clamp01(day.count > 0 ? count / day.count : 0),
          tone,
          color: calendarCellColor(SEGMENT_TONE_INTENSITY[tone] ?? 1),
        };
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
 * activity; only returned active-day counts are coloured. Month labels attach
 * to the first week that starts in a new month.
 */
export function versionCalendarHeatmapWeeks(
  calendar?: VersionCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): VersionCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: VersionCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: VersionCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "version" : "versions"}`,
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

/** True when the snapshot carries any active day or version record. */
export function hasVersionCalendarData(calendar?: VersionCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_versions > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function versionCalendarGeneratedAtLabel(
  calendar?: VersionCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

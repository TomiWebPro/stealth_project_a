/**
 * Display models for the authoritative asset lineage calendar (C430/C432/C433
 * follow-up). Every value rendered by `LineageCalendarPanel` is derived here from
 * the raw `LineageCalendar` payload so empty, partial and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * The backend keeps no second index: it buckets the very same typed-relationship
 * projection the lineage feed reads into UTC calendar days, with a zero-filled
 * relationship-type breakdown. All helpers tolerate `undefined` (query not
 * settled / failed) and return zero-filled, render-safe values. Type order,
 * labels and tones are shared with `lib/lineageStats`, `lineageStatsHelpers` and
 * `lineageFeedHelpers`, so this view cannot drift from the lineage stats/feed
 * screens; the heatmap palette and day/relative labels are the shared helpers
 * used by every other calendar panel.
 */

import { LINEAGE_RELATIONSHIP_TYPES } from "../../lib/lineageStats";
import type { LineageCalendarOptions } from "../../lib/lineageCalendar";
import type {
  LineageCalendar,
  LineageCalendarDay,
  LineageTypeCount,
  RelationshipType,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import {
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";
import { lineageTypeLabel, lineageTypeTone } from "./lineageStatsHelpers";

// Shared heatmap palette + weekday labels reused verbatim by the other calendars.
export {
  CALENDAR_WEEKDAY_LABELS,
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";
// Canonical type labels/tones shared with the lineage stats/feed views.
export { lineageTypeLabel, lineageTypeTone } from "./lineageStatsHelpers";

const DAY_MS = 86_400_000;
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** Page-size chips: number of active days requested from the authority. */
export const LINEAGE_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Hook query options from the active project scope and page size. */
export function buildLineageCalendarOptions(
  projectId: string | undefined,
  limit: number,
): LineageCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

export interface LineageCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface LineageCalendarTypeRow {
  readonly type: RelationshipType;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface LineageCalendarDaySegment {
  readonly type: RelationshipType;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical relationship-type tone. */
  readonly color: string;
}

export interface LineageCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: LineageCalendarDaySegment[];
}

export interface LineageCalendarCell {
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

export interface LineageCalendarWeek {
  readonly key: string;
  readonly cells: LineageCalendarCell[];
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
function activeDays(calendar?: LineageCalendar): LineageCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is LineageCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-link and busiest-day signals. */
export function lineageCalendarHeadlineCards(
  calendar?: LineageCalendar,
  now: number = Date.now(),
): LineageCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with relationships",
    },
    {
      key: "relationships",
      label: "Relationships",
      value: String(calendar?.total_relationships ?? 0),
      hint: "Typed asset links",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Links in one day",
    },
    {
      key: "newest",
      label: "Newest link",
      value: calendarRelativeLabel(calendar?.newest_relationship_at, now) || "—",
      hint: "Most recent activity",
    },
  ];
}

/** Zero-filled relationship-type legend derived from the whole-scope breakdown. */
export function lineageCalendarTypeRows(calendar?: LineageCalendar): LineageCalendarTypeRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_type ?? []) as LineageTypeCount[]) {
    if (bucket && bucket.type && Number.isFinite(bucket.count)) {
      counts.set(bucket.type, (counts.get(bucket.type) ?? 0) + bucket.count);
    }
  }
  // Append any non-canonical types from the payload after the canonical ones so
  // the UI never drops data while keeping a deterministic order.
  const order: string[] = [...LINEAGE_RELATIONSHIP_TYPES];
  for (const key of counts.keys()) {
    if (!order.includes(key)) order.push(key);
  }
  const total = order.reduce((sum, type) => sum + (counts.get(type) ?? 0), 0);
  return order.map((type) => {
    const count = counts.get(type) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      type: type as RelationshipType,
      label: lineageTypeLabel(type),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: lineageTypeTone(type),
    };
  });
}

/**
 * Newest-first active-day rows with a stacked relationship-type composition. Day
 * order is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day type counts are re-sorted defensively into canonical order.
 */
export function lineageCalendarDayRows(
  calendar?: LineageCalendar,
  now: number = Date.now(),
): LineageCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_type ?? []) as LineageTypeCount[]) {
      if (bucket && bucket.type && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.type, (perDay.get(bucket.type) ?? 0) + bucket.count);
      }
    }
    const order: string[] = [...LINEAGE_RELATIONSHIP_TYPES];
    for (const key of perDay.keys()) {
      if (!order.includes(key)) order.push(key);
    }
    const segments = order.flatMap<LineageCalendarDaySegment>((type) => {
      const count = perDay.get(type) ?? 0;
      if (count <= 0) return [];
      const tone = lineageTypeTone(type);
      return [{
        type: type as RelationshipType,
        label: lineageTypeLabel(type),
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
export function lineageCalendarHeatmapWeeks(
  calendar?: LineageCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): LineageCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: LineageCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: LineageCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${
          count === 1 ? "relationship" : "relationships"
        }`,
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

/** True when the snapshot carries any active day or relationship link. */
export function hasLineageCalendarData(calendar?: LineageCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_relationships > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function lineageCalendarGeneratedAtLabel(
  calendar?: LineageCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

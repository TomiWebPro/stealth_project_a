/**
 * Display models for the authoritative search-document calendar (C450/C452/C453
 * follow-up). Every value rendered by `SearchCalendarPanel` is derived here from
 * the raw `SearchCalendar` payload so empty, partial, project-scoped and populated
 * states stay consistent across mock and live transports and JSX stays free of
 * inline derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * search-document feed the other search views read into UTC calendar days, with a
 * zero-filled project/asset/conversation per-kind breakdown. All helpers tolerate
 * `undefined` (query not settled / failed) and return zero-filled, render-safe
 * values. Kind order/labels/tones are reused from `lib/searchStats` and
 * `searchStatsHelpers` so this view cannot drift from the other search screens;
 * the heatmap palette and day/relative labels are the shared helpers used by
 * every other calendar panel.
 */

import type { SearchCalendarOptions } from "../../lib/searchCalendar";
import { SEARCH_STAT_KINDS } from "../../lib/searchStats";
import type {
  SearchCalendar,
  SearchCalendarDay,
  SearchKindCount,
  SearchResultKind,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import {
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";
import { searchKindLabel, searchKindTone } from "./searchStatsHelpers";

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
export const SEARCH_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Kind chips offered above the panel; `undefined` means "all kinds". */
export const SEARCH_CALENDAR_KIND_FILTERS: readonly (SearchResultKind | undefined)[] = [
  undefined,
  ...SEARCH_STAT_KINDS,
];

/** Human label for a kind chip (`undefined` is the unfiltered "All" chip). */
export function searchCalendarKindChipLabel(kind: SearchResultKind | undefined): string {
  return kind ? searchKindLabel(kind) : "All";
}

/** Hook query options derived from the active project/kind scope and page size. */
export function buildSearchCalendarOptions(
  projectId: string | undefined,
  kind: SearchResultKind | undefined,
  limit: number,
): SearchCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(kind ? { kind } : {}),
    limit,
  };
}

export interface SearchCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface SearchCalendarKindRow {
  readonly kind: SearchResultKind;
  readonly label: string;
  readonly documents: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface SearchCalendarDaySegment {
  readonly kind: SearchResultKind;
  readonly label: string;
  readonly documents: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical kind tone. */
  readonly color: string;
}

export interface SearchCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: SearchCalendarDaySegment[];
}

export interface SearchCalendarCell {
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

export interface SearchCalendarWeek {
  readonly key: string;
  readonly cells: SearchCalendarCell[];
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
function activeDays(calendar?: SearchCalendar): SearchCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is SearchCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-document and busiest-day signals. */
export function searchCalendarHeadlineCards(
  calendar?: SearchCalendar,
  now: number = Date.now(),
): SearchCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with new documents",
    },
    {
      key: "documents",
      label: "Total documents",
      value: String(calendar?.total_documents ?? 0),
      hint: "Documents in this scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Documents updated in one day",
    },
    {
      key: "newest",
      label: "Newest document",
      value: calendarRelativeLabel(calendar?.newest_document_at, now) || "—",
      hint: "Most recently updated",
    },
  ];
}

/** Zero-filled project/asset/conversation legend from the whole-scope breakdown. */
export function searchCalendarKindRows(calendar?: SearchCalendar): SearchCalendarKindRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_kind ?? []) as SearchKindCount[]) {
    if (bucket && bucket.kind && Number.isFinite(bucket.count) && bucket.count >= 0) {
      counts.set(bucket.kind, (counts.get(bucket.kind) ?? 0) + bucket.count);
    }
  }
  const total = SEARCH_STAT_KINDS.reduce((sum, kind) => sum + (counts.get(kind) ?? 0), 0);
  return SEARCH_STAT_KINDS.map((kind) => {
    const documents = counts.get(kind) ?? 0;
    const fraction = clamp01(total > 0 ? documents / total : 0);
    return {
      kind,
      label: searchKindLabel(kind),
      documents,
      fraction,
      percent: Math.round(fraction * 100),
      tone: searchKindTone(kind),
    };
  });
}

/**
 * Newest-first active-day rows with a stacked per-kind composition. Day order is
 * the authority's (already newest-first by ISO date); malformed days are skipped
 * and per-day kind counts are re-sorted defensively into canonical order.
 */
export function searchCalendarDayRows(
  calendar?: SearchCalendar,
  now: number = Date.now(),
): SearchCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_kind ?? []) as SearchKindCount[]) {
      if (bucket && bucket.kind && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.kind, (perDay.get(bucket.kind) ?? 0) + bucket.count);
      }
    }
    const segments = SEARCH_STAT_KINDS.flatMap<SearchCalendarDaySegment>((kind) => {
      const documents = perDay.get(kind) ?? 0;
      if (documents <= 0) return [];
      const tone: BadgeTone = searchKindTone(kind);
      return [{
        kind,
        label: searchKindLabel(kind),
        documents,
        fraction: clamp01(day.count > 0 ? documents / day.count : 0),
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
export function searchCalendarHeatmapWeeks(
  calendar?: SearchCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): SearchCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: SearchCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: SearchCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "document" : "documents"}`,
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

/** True when the snapshot carries any active day or document. */
export function hasSearchCalendarData(calendar?: SearchCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_documents > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function searchCalendarGeneratedAtLabel(
  calendar?: SearchCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

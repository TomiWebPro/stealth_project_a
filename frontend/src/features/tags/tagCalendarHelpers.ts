/**
 * Display models for the authoritative tag calendar (C573/C575/C576 follow-up).
 * Every value rendered by `TagCalendarPanel` is derived here from the raw
 * `TagCalendar` payload so empty, partial and populated states stay consistent
 * across mock and live transports and JSX stays free of inline derivation.
 *
 * The backend keeps no second index: it buckets the very same distinct-tag
 * derivation the tag index, stats and feed read into UTC calendar days, with a
 * per-project attribution breakdown. All helpers tolerate `undefined` (query not
 * settled / failed) and return zero-filled, render-safe values. The heatmap
 * palette, weekday labels and date/time helpers are shared verbatim with the
 * other calendar panels so this view cannot drift from them.
 */

import type { TagCalendarOptions } from "../../lib/tagCalendar";
import type {
  TagCalendar,
  TagCalendarDay,
  TagCalendarProjectCount,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import {
  SEGMENT_TONE_INTENSITY,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
} from "../activity/activityCalendarHelpers";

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
/** Stable palette used to distinguish the per-project composition segments. */
const PROJECT_TONES: readonly BadgeTone[] = [
  "accent", "info", "success", "warning", "danger", "neutral",
];

/** Page-size chips: number of active days requested from the authority. */
export const TAG_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Hook query options from the active project scope and page size. */
export function buildTagCalendarOptions(
  projectId: string | undefined,
  limit: number,
): TagCalendarOptions {
  return {
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

/** Short, human-friendly label for a project UUID in a compact row. */
export function tagCalendarProjectLabel(projectId?: string | null): string {
  if (!projectId) return "Unknown";
  return projectId.length > 8 ? `${projectId.slice(0, 8)}…` : projectId;
}

/** Deterministic tone for a project id so its segment colour is stable. */
function projectTone(projectId: string): BadgeTone {
  let hash = 0;
  for (let i = 0; i < projectId.length; i += 1) {
    hash = (hash * 31 + projectId.charCodeAt(i)) >>> 0;
  }
  return PROJECT_TONES[hash % PROJECT_TONES.length] ?? "neutral";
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
function activeDays(calendar?: TagCalendar): TagCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is TagCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

export interface TagCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** Whole-scope counts plus newest-tag and busiest-day signals. */
export function tagCalendarHeadlineCards(
  calendar?: TagCalendar,
  now: number = Date.now(),
): TagCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with tag activity",
    },
    {
      key: "tags",
      label: "Tags applied",
      value: String(calendar?.total_tags ?? 0),
      hint: "Distinct tags last applied",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Tags in one day",
    },
    {
      key: "newest",
      label: "Newest tag",
      value: calendarRelativeLabel(calendar?.newest_tag_at, now) || "—",
      hint: "Most recent tag application",
    },
  ];
}

export interface TagCalendarProjectRow {
  readonly projectId: string;
  readonly label: string;
  readonly tags: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
  readonly color: string;
}

/** Zero-filled per-project legend derived from the whole-scope breakdown. */
export function tagCalendarProjectRows(calendar?: TagCalendar): TagCalendarProjectRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_project ?? []) as TagCalendarProjectCount[]) {
    if (bucket && bucket.project_id && Number.isFinite(bucket.tags)) {
      counts.set(bucket.project_id, (counts.get(bucket.project_id) ?? 0) + bucket.tags);
    }
  }
  const total = Array.from(counts.values()).reduce((sum, count) => sum + count, 0);
  return Array.from(counts.entries())
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([projectId, tags]) => {
      const fraction = clamp01(total > 0 ? tags / total : 0);
      const tone = projectTone(projectId);
      return {
        projectId,
        label: tagCalendarProjectLabel(projectId),
        tags,
        fraction,
        percent: Math.round(fraction * 100),
        tone,
        color: calendarCellColor(SEGMENT_TONE_INTENSITY[tone] ?? 1),
      };
    });
}

export interface TagCalendarDaySegment {
  readonly projectId: string;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the stable per-project tone. */
  readonly color: string;
}

export interface TagCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: TagCalendarDaySegment[];
}

/**
 * Newest-first active-day rows with a stacked per-project composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day project counts are re-sorted defensively.
 */
export function tagCalendarDayRows(
  calendar?: TagCalendar,
  now: number = Date.now(),
): TagCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_project ?? []) as TagCalendarProjectCount[]) {
      if (bucket && bucket.project_id && Number.isFinite(bucket.tags) && bucket.tags > 0) {
        perDay.set(bucket.project_id, (perDay.get(bucket.project_id) ?? 0) + bucket.tags);
      }
    }
    const segments = Array.from(perDay.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map<TagCalendarDaySegment>(([projectId, count]) => {
        const tone = projectTone(projectId);
        return {
          projectId,
          label: tagCalendarProjectLabel(projectId),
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

export interface TagCalendarCell {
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

export interface TagCalendarWeek {
  readonly key: string;
  readonly cells: TagCalendarCell[];
}

/**
 * Build a GitHub-style heatmap of the most recent `weeks` UTC weeks (Sunday →
 * Saturday), ending with the week containing `now`. Absent days are zero
 * activity; only returned active-day counts are coloured. Month labels attach to
 * the first week that starts in a new month.
 */
export function tagCalendarHeatmapWeeks(
  calendar?: TagCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): TagCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: TagCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: TagCalendarCell[] = [];
    for (let weekday = 0; weekday < 7; weekday += 1) {
      const date = new Date(start.getTime() + (week * 7 + weekday) * DAY_MS);
      const dayIso = isoDay(date);
      const count = countByDay.get(dayIso) ?? 0;
      const isFuture = dayIso > todayIso;
      const isToday = dayIso === todayIso;
      cells.push({
        date: dayIso,
        dayOfMonth: date.getUTCDate(),
        count,
        intensity: isFuture ? 0 : calendarIntensity(count, max),
        isToday,
        isFuture,
        monthLabel: "",
        ariaLabel: `${calendarDateLabel(dayIso)}: ${count} ${count === 1 ? "tag" : "tags"}`,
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

/** True when the snapshot carries any active day or applied tag. */
export function hasTagCalendarData(calendar?: TagCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_tags > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function tagCalendarGeneratedAtLabel(
  calendar?: TagCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

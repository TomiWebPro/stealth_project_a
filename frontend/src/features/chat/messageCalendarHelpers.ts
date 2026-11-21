/**
 * Display models for the authoritative message calendar (C414/C416/C417
 * follow-up). Every value rendered by `MessageCalendarPanel` is derived here from
 * the raw `MessageCalendar` payload so empty, partial and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * The backend keeps no second index: it buckets the very same authoritative
 * message feed the chat screens read into UTC calendar days, with a zero-filled
 * message-role breakdown. All helpers tolerate `undefined` (query not settled /
 * failed) and return zero-filled, render-safe values. Role order, labels and
 * tones are shared with `conversationStatsHelpers` and the canonical
 * `MESSAGE_ROLES`, so this view cannot drift from the message stats/feed screens;
 * the heatmap palette and day/relative labels are the shared helpers used by
 * every other calendar panel.
 */

import type { MessageCalendarOptions } from "../../lib/messageCalendar";
import type {
  MessageCalendar,
  MessageCalendarDay,
  MessageRole,
  RoleMessageCount,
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
  MESSAGE_ROLE_LABELS,
  MESSAGE_ROLE_ORDER,
  MESSAGE_ROLE_TONES,
} from "./conversationStatsHelpers";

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
export const MESSAGE_CALENDAR_LIMITS: readonly number[] = [7, 30, 90];

/** Role filter chips: "all" or one of the canonical message roles. */
export const MESSAGE_CALENDAR_ROLE_FILTERS: readonly (MessageRole | "all")[] = [
  "all",
  ...MESSAGE_ROLE_ORDER,
];

/** Human-readable label for a role filter chip. */
export function messageRoleFilterLabel(value: MessageRole | "all"): string {
  return value === "all" ? "All" : MESSAGE_ROLE_LABELS[value] ?? value;
}

/**
 * Hook query options from the active conversation/project scope, role filter and
 * page size. An "all" role filter is omitted so the authority applies no role scope.
 */
export function buildMessageCalendarOptions(
  conversationId: string | undefined,
  projectId: string | undefined,
  role: MessageRole | "all",
  limit: number,
): MessageCalendarOptions {
  return {
    ...(conversationId ? { conversationId } : {}),
    ...(projectId ? { projectId } : {}),
    ...(role !== "all" ? { role } : {}),
    limit,
  };
}

export interface MessageCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface MessageCalendarRoleRow {
  readonly role: MessageRole;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

export interface MessageCalendarDaySegment {
  readonly role: MessageRole;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical role tone. */
  readonly color: string;
}

export interface MessageCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: MessageCalendarDaySegment[];
}

export interface MessageCalendarCell {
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

export interface MessageCalendarWeek {
  readonly key: string;
  readonly cells: MessageCalendarCell[];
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
function activeDays(calendar?: MessageCalendar): MessageCalendarDay[] {
  return (calendar?.days ?? []).filter(
    (day): day is MessageCalendarDay =>
      Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
}

/** Whole-scope counts plus newest-message and busiest-day signals. */
export function messageCalendarHeadlineCards(
  calendar?: MessageCalendar,
  now: number = Date.now(),
): MessageCalendarCard[] {
  const days = activeDays(calendar);
  const busiest = days.reduce((max, day) => Math.max(max, day.count), 0);
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "Days with messages",
    },
    {
      key: "messages",
      label: "Messages",
      value: String(calendar?.total_messages ?? 0),
      hint: "Sent in scope",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Messages in one day",
    },
    {
      key: "newest",
      label: "Newest message",
      value: calendarRelativeLabel(calendar?.newest_message_at, now) || "—",
      hint: "Most recent signal",
    },
  ];
}

/** Zero-filled message-role legend derived from the whole-scope breakdown. */
export function messageCalendarRoleRows(
  calendar?: MessageCalendar,
): MessageCalendarRoleRow[] {
  const counts = new Map<string, number>();
  for (const bucket of (calendar?.by_role ?? []) as RoleMessageCount[]) {
    if (bucket && bucket.role && Number.isFinite(bucket.count)) {
      counts.set(bucket.role, (counts.get(bucket.role) ?? 0) + bucket.count);
    }
  }
  const total = MESSAGE_ROLE_ORDER.reduce((sum, role) => sum + (counts.get(role) ?? 0), 0);
  return MESSAGE_ROLE_ORDER.map((role) => {
    const count = counts.get(role) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      role,
      label: MESSAGE_ROLE_LABELS[role] ?? role,
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: MESSAGE_ROLE_TONES[role] ?? "neutral",
    };
  });
}

/**
 * Newest-first active-day rows with a stacked message-role composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day role counts are re-sorted defensively into canonical order.
 */
export function messageCalendarDayRows(
  calendar?: MessageCalendar,
  now: number = Date.now(),
): MessageCalendarDayRow[] {
  const days = activeDays(calendar);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of (day.by_role ?? []) as RoleMessageCount[]) {
      if (bucket && bucket.role && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.role, (perDay.get(bucket.role) ?? 0) + bucket.count);
      }
    }
    const segments = MESSAGE_ROLE_ORDER.flatMap<MessageCalendarDaySegment>((role) => {
      const count = perDay.get(role) ?? 0;
      if (count <= 0) return [];
      const tone: BadgeTone = MESSAGE_ROLE_TONES[role] ?? "neutral";
      return [{
        role,
        label: MESSAGE_ROLE_LABELS[role] ?? role,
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
export function messageCalendarHeatmapWeeks(
  calendar?: MessageCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): MessageCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = activeDays(calendar);
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: MessageCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: MessageCalendarCell[] = [];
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
        ariaLabel: `${calendarDateLabel(iso)}: ${count} ${count === 1 ? "message" : "messages"}`,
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

/** True when the snapshot carries any active day or message. */
export function hasMessageCalendarData(calendar?: MessageCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_messages > 0 || calendar.total > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function messageCalendarGeneratedAtLabel(
  calendar?: MessageCalendar,
  now: number = Date.now(),
): string {
  return calendarRelativeLabel(calendar?.generated_at, now);
}

/**
 * Display models for the authoritative cross-domain workspace calendar
 * (C690 backend / C692 mocks / C694 CI follow-up). Every value rendered by
 * `WorkspaceCalendarPanel` is derived here from the raw `WorkspaceCalendar`
 * payload so loading/error/missing/empty/populated states stay consistent
 * across mock and live transports and the JSX stays free of inline derivation.
 *
 * The backend keeps no second index: each UTC-day bucket aggregates the same
 * 23 canonical per-domain calendars the workspace boards and feeds read, so the
 * unified view cannot drift. All helpers tolerate `undefined` (query not
 * settled / failed) and return zero-filled, render-safe values. Domain order,
 * labels and tones are shared with the canonical domain list so the breakdown
 * stays in the authority's deterministic order.
 */

import { WORKSPACE_CALENDAR_DOMAINS, type WorkspaceCalendarOptions } from "../../lib/workspaceCalendar";
import type {
  WorkspaceCalendar,
  WorkspaceCalendarDay,
  WorkspaceCalendarDomain,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";

const DAY_MS = 86_400_000;
const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** Active-day page-size chips, all inside the endpoint's 1..365 bound. */
export const WORKSPACE_CALENDAR_DAY_LIMITS: readonly number[] = [7, 30, 90];
/** Default active-day page, matching the authoritative endpoint default. */
export const WORKSPACE_CALENDAR_DEFAULT_DAYS = 30;

/** Domain filter options; `undefined` is the workspace-wide "all domains" sentinel. */
export const WORKSPACE_CALENDAR_DOMAIN_FILTERS: readonly (WorkspaceCalendarDomain | undefined)[] = [
  undefined,
  ...WORKSPACE_CALENDAR_DOMAINS,
];

const DOMAIN_LABELS: Readonly<Record<WorkspaceCalendarDomain, string>> = {
  activity: "Activity",
  asset: "Assets",
  collaboration: "Collaboration",
  comment: "Comments",
  conversation: "Conversations",
  event: "Events",
  extension: "Extensions",
  job: "Jobs",
  lineage: "Lineage",
  membership: "Membership",
  message: "Messages",
  orchestration: "Orchestration",
  organization: "Organizations",
  pipeline: "Pipelines",
  project: "Projects",
  publish: "Publishes",
  retry: "Retries",
  search: "Search",
  tag: "Tags",
  timeline: "Timeline",
  upload: "Uploads",
  user: "Users",
  version: "Versions",
};

const DOMAIN_TONES: Readonly<Record<WorkspaceCalendarDomain, BadgeTone>> = {
  activity: "accent",
  asset: "info",
  collaboration: "accent",
  comment: "info",
  conversation: "accent",
  event: "warning",
  extension: "neutral",
  job: "info",
  lineage: "accent",
  membership: "success",
  message: "info",
  orchestration: "warning",
  organization: "success",
  pipeline: "warning",
  project: "success",
  publish: "success",
  retry: "warning",
  search: "info",
  tag: "neutral",
  timeline: "accent",
  upload: "neutral",
  user: "success",
  version: "info",
};

/** Map a canonical tone to a heatmap intensity for stacked per-day bars. */
const TONE_INTENSITY: Readonly<Record<BadgeTone, number>> = {
  neutral: 1,
  accent: 2,
  info: 3,
  success: 4,
  warning: 2,
  danger: 4,
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
}

function isValidDay(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const dateFormatter = new Intl.DateTimeFormat("en", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** Friendly "Jan 5, 2026" label for an ISO UTC day, or "" when malformed. */
export function workspaceCalendarDateLabel(iso: string): string {
  if (!isValidDay(iso)) return "";
  const parsed = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? "" : dateFormatter.format(parsed);
}

/** Compact relative label for an ISO timestamp, or "" when absent. */
export function workspaceCalendarRelativeLabel(value?: string | null, now: number = Date.now()): string {
  return value ? formatRelative(value, now) : "";
}

/** Human label / badge tone for one canonical calendar domain. */
export function workspaceCalendarDomainLabel(domain: WorkspaceCalendarDomain): string {
  return DOMAIN_LABELS[domain] ?? "Other";
}

export function workspaceCalendarDomainTone(domain: WorkspaceCalendarDomain): BadgeTone {
  return DOMAIN_TONES[domain] ?? "neutral";
}

/** Label for the domain filter select, including the "all domains" sentinel. */
export function workspaceCalendarDomainChipLabel(domain?: WorkspaceCalendarDomain): string {
  return domain ? workspaceCalendarDomainLabel(domain) : "All domains";
}

/** Hook query options from the active domain/project scopes and active-day page. */
export function buildWorkspaceCalendarOptions(
  domain: WorkspaceCalendarDomain | undefined,
  projectId: string | undefined,
  days: number = WORKSPACE_CALENDAR_DEFAULT_DAYS,
): WorkspaceCalendarOptions {
  const trimmed = projectId?.trim();
  return {
    ...(domain ? { domain } : {}),
    ...(trimmed ? { projectId: trimmed } : {}),
    days,
  };
}

export interface WorkspaceCalendarCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** Whole-scope headline counts: active days, events, busiest day and active domains. */
export function workspaceCalendarCards(calendar?: WorkspaceCalendar): WorkspaceCalendarCard[] {
  const days = (calendar?.days ?? []).filter(
    (day): day is WorkspaceCalendarDay => Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
  const busiest = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  const activeDomains = (calendar?.by_domain ?? []).filter(
    (bucket) => bucket && bucket.domain && count(bucket.count) > 0,
  ).length;
  return [
    {
      key: "days",
      label: "Active days",
      value: String(calendar?.total ?? days.length),
      hint: "UTC days with activity",
    },
    {
      key: "events",
      label: "Total events",
      value: String(calendar?.total_events ?? 0),
      hint: "Whole-scope recorded events",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: busiest > 0 ? String(busiest) : "—",
      hint: "Events in one day",
    },
    {
      key: "domains",
      label: "Active domains",
      value: `${activeDomains}/${WORKSPACE_CALENDAR_DOMAINS.length}`,
      hint: "Canonical calendars contributing",
    },
  ];
}

export interface WorkspaceCalendarDomainRow {
  readonly domain: WorkspaceCalendarDomain;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

/** Zero-filled, deterministically ordered per-domain legend from the whole-scope breakdown. */
export function workspaceCalendarDomainRows(calendar?: WorkspaceCalendar): WorkspaceCalendarDomainRow[] {
  const counts = new Map<string, number>();
  for (const bucket of calendar?.by_domain ?? []) {
    if (bucket && bucket.domain && Number.isFinite(bucket.count)) {
      counts.set(bucket.domain, (counts.get(bucket.domain) ?? 0) + count(bucket.count));
    }
  }
  const total = WORKSPACE_CALENDAR_DOMAINS.reduce((sum, domain) => sum + (counts.get(domain) ?? 0), 0);
  return WORKSPACE_CALENDAR_DOMAINS.map((domain) => {
    const value = counts.get(domain) ?? 0;
    const fraction = clamp01(total > 0 ? value / total : 0);
    return {
      domain,
      label: workspaceCalendarDomainLabel(domain),
      count: value,
      fraction,
      percent: Math.round(fraction * 100),
      tone: workspaceCalendarDomainTone(domain),
    };
  });
}

export interface WorkspaceCalendarDaySegment {
  readonly domain: WorkspaceCalendarDomain;
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly tone: BadgeTone;
  /** Rendered bar colour, derived from the canonical domain tone. */
  readonly color: string;
}

export interface WorkspaceCalendarDayRow {
  readonly date: string;
  readonly dateLabel: string;
  readonly relativeTime: string;
  readonly count: number;
  /** Share of the busiest visible day, 0..1, for the day's activity bar. */
  readonly fraction: number;
  readonly segments: WorkspaceCalendarDaySegment[];
}

/**
 * Newest-first active-day rows with a stacked per-domain composition. Day order
 * is the authority's (already newest-first by ISO date); malformed days are
 * skipped and per-day domain counts are projected in canonical order.
 */
export function workspaceCalendarDayRows(
  calendar?: WorkspaceCalendar,
  now: number = Date.now(),
): WorkspaceCalendarDayRow[] {
  const days = (calendar?.days ?? []).filter(
    (day): day is WorkspaceCalendarDay => Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return days.map((day) => {
    const perDay = new Map<string, number>();
    for (const bucket of day.by_domain ?? []) {
      if (bucket && bucket.domain && Number.isFinite(bucket.count) && bucket.count > 0) {
        perDay.set(bucket.domain, (perDay.get(bucket.domain) ?? 0) + count(bucket.count));
      }
    }
    const segments = WORKSPACE_CALENDAR_DOMAINS.flatMap<WorkspaceCalendarDaySegment>((domain) => {
      const value = perDay.get(domain) ?? 0;
      if (value <= 0) return [];
      const tone = workspaceCalendarDomainTone(domain);
      return [{
        domain,
        label: workspaceCalendarDomainLabel(domain),
        count: value,
        fraction: clamp01(day.count > 0 ? value / day.count : 0),
        tone,
        color: workspaceCalendarCellColor(TONE_INTENSITY[tone] ?? 1),
      }];
    });
    return {
      date: day.date,
      dateLabel: workspaceCalendarDateLabel(day.date),
      relativeTime: workspaceCalendarRelativeLabel(`${day.date}T00:00:00Z`, now),
      count: day.count,
      fraction: clamp01(max > 0 ? day.count / max : 0),
      segments,
    };
  });
}

/** 0..4 intensity bucket for a day relative to the busiest active day. */
export function workspaceCalendarIntensity(countValue: number, max: number): number {
  if (!Number.isFinite(countValue) || countValue <= 0 || !Number.isFinite(max) || max <= 0) return 0;
  const ratio = countValue / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

/** Heatmap fill colour for an intensity bucket (dark-theme friendly teal scale). */
export function workspaceCalendarCellColor(intensity: number): string {
  const palette = [
    "var(--surface-raised, #1b2431)",
    "rgba(16, 185, 129, 0.25)",
    "rgba(16, 185, 129, 0.45)",
    "rgba(16, 185, 129, 0.7)",
    "rgba(16, 185, 129, 1)",
  ];
  return palette[Math.min(4, Math.max(0, Math.floor(intensity)))] ?? "var(--surface-raised, #1b2431)";
}

export interface WorkspaceCalendarCell {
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

export interface WorkspaceCalendarWeek {
  readonly key: string;
  readonly cells: WorkspaceCalendarCell[];
}

/** GitHub-style heatmap of the most recent `weeks` UTC weeks (Sunday → Saturday). */
export function workspaceCalendarHeatmapWeeks(
  calendar?: WorkspaceCalendar,
  now: number = Date.now(),
  weeks: number = 12,
): WorkspaceCalendarWeek[] {
  const countByDay = new Map<string, number>();
  const days = (calendar?.days ?? []).filter(
    (day): day is WorkspaceCalendarDay => Boolean(day) && isValidDay(day.date) && Number.isFinite(day.count),
  );
  for (const day of days) countByDay.set(day.date, day.count);
  const max = days.reduce((peak, day) => Math.max(peak, day.count), 0);

  const todayIso = isoDay(new Date(now));
  const currentSunday = new Date(`${todayIso}T00:00:00Z`);
  currentSunday.setUTCDate(currentSunday.getUTCDate() - currentSunday.getUTCDay());
  const start = new Date(currentSunday.getTime() - (Math.max(1, weeks) - 1) * 7 * DAY_MS);

  const result: WorkspaceCalendarWeek[] = [];
  let lastMonth = -1;
  for (let week = 0; week < Math.max(1, weeks); week += 1) {
    const cells: WorkspaceCalendarCell[] = [];
    for (let weekday = 0; weekday < 7; weekday += 1) {
      const date = new Date(start.getTime() + (week * 7 + weekday) * DAY_MS);
      const iso = isoDay(date);
      const value = countByDay.get(iso) ?? 0;
      const isFuture = iso > todayIso;
      const isToday = iso === todayIso;
      cells.push({
        date: iso,
        dayOfMonth: date.getUTCDate(),
        count: value,
        intensity: isFuture ? 0 : workspaceCalendarIntensity(value, max),
        isToday,
        isFuture,
        monthLabel: "",
        ariaLabel: `${workspaceCalendarDateLabel(iso)}: ${value} ${value === 1 ? "event" : "events"}`,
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

/** Weekday column labels, Sunday-first, matching `workspaceCalendarHeatmapWeeks`. */
export const WORKSPACE_CALENDAR_WEEKDAY_LABELS: readonly string[] = WEEKDAY_LABELS;

/** True when the snapshot carries any active day or recorded event. */
export function hasWorkspaceCalendarData(calendar?: WorkspaceCalendar): boolean {
  if (!calendar) return false;
  return calendar.total_events > 0 || calendar.total > 0;
}

/** Empty-state copy scoped to the active domain / project filter. */
export function workspaceCalendarEmptyDescription(
  domain?: WorkspaceCalendarDomain,
  projectScoped: boolean = false,
): string {
  const scope = domain ? ` for ${workspaceCalendarDomainLabel(domain).toLowerCase()}` : "";
  const project = projectScoped ? " in this project" : " across the workspace";
  return `No active days${scope}${project} in this period. Days light up as the studio records activity.`;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function workspaceCalendarGeneratedAtLabel(
  calendar?: WorkspaceCalendar,
  now: number = Date.now(),
): string {
  return workspaceCalendarRelativeLabel(calendar?.generated_at, now);
}

/**
 * Authoritative workspace activity-streak directory derivation + query helpers.
 *
 * The backend (`WorkspaceStreaksRepository`) keeps no second index: every domain's
 * active-day set is read verbatim from that domain's own `/{domain}/calendar`
 * buckets, so the directory cannot drift from the per-domain views. An active day
 * has a positive count; the current streak counts consecutive active days ending
 * on the repository clock's UTC date, the longest streak is the longest run inside
 * a trailing `window` (1..365), and `active_days` is the distinct active-day count.
 * Every canonical domain is emitted in declaration order with zero-filled values;
 * `active_domains` and `longest_streak` describe the whole filtered scope.
 *
 * Mock mode reproduces that composition by reusing the very same per-domain
 * calendar derivations the live endpoint reads, so parity holds for populated,
 * scoped, filtered, empty and error cases. Validation happens up front with the
 * shared 422 envelope and an unknown project yields a shared 404.
 *
 * The wire shape mirrors `backend/app/schemas/workspace_streaks.py`; it is declared
 * locally (as with `lib/workspaceTrends`) so the transport stays decoupled from the
 * parity-checked canonical types index.
 */

import { ApiError } from "../api/client";
import {
  WORKSPACE_PEAK_DOMAINS,
  WORKSPACE_PEAKS_PROJECT_SCOPED,
} from "./workspacePeaks";
import { domainCalendarDays } from "./workspaceCalendar";
import type { WorkspaceCalendarSeeds } from "./workspaceCalendar";
import type { WorkspaceDomain } from "./types";

/** Canonical domain order used for the zero-filled directory (mirrors the backend tuple). */
export const WORKSPACE_STREAK_DOMAINS: readonly WorkspaceDomain[] = WORKSPACE_PEAK_DOMAINS;

/** Domains whose calendar derivations expose a project axis (the backend `_PROJECT_SCOPED` set). */
export const WORKSPACE_STREAKS_PROJECT_SCOPED: ReadonlySet<WorkspaceDomain> =
  WORKSPACE_PEAKS_PROJECT_SCOPED;

/** Coarse display tone derived from a domain's current active-day streak. */
export type WorkspaceStreakTone = "inactive" | "emerging" | "consistent" | "strong";

/** Active-day streak of one domain, from its own calendar derivation. */
export interface WorkspaceStreakEntry {
  domain: WorkspaceDomain;
  current_streak: number;
  longest_streak: number;
  active_days: number;
  tone: WorkspaceStreakTone;
}

/** Zero-filled per-domain streak directory with whole-scope values (mirrors `WorkspaceStreaks`). */
export interface WorkspaceStreaks {
  streaks?: WorkspaceStreakEntry[];
  active_domains: number;
  longest_streak: number;
  generated_at: string;
}

/** Optional filters mirrored from the authoritative `/workspace/streaks` endpoint. */
export interface WorkspaceStreaksOptions {
  readonly domain?: WorkspaceDomain;
  readonly projectId?: string;
  readonly window?: number;
}

/** All authoritative seed collections the 23 per-domain calendars read from. */
export type WorkspaceStreaksSeeds = WorkspaceCalendarSeeds;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_WORKSPACE_STREAK_WINDOW = 90;
export const MAX_WORKSPACE_STREAK_WINDOW = 365;
// The calendars are derived on the fly and have no HTTP cap at the repository
// layer; an effectively unlimited limit makes sure every active day is read.
const ALL_DAYS = 1_000_000_000;
const DAY_MS = 86_400_000;

/** ISO date (UTC) `days` days from an ISO date-only string, matching Python's timedelta. */
function shiftDate(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * Mirror the router's optional enum `domain`, optional-UUID `project_id` and
 * bounded `window` (ge=1, le=365) validation so mock and live fail identically with
 * the shared normalized 422 envelope. An unknown-but-valid project is raised as a
 * normalized 404 by {@link deriveWorkspaceStreaks}, matching `ProjectRepository.get_or_raise`.
 */
export function validateWorkspaceStreaksArgs(options: WorkspaceStreaksOptions = {}): void {
  if (options.domain !== undefined && !WORKSPACE_STREAK_DOMAINS.includes(options.domain)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid workspace streak domain.",
      details: [
        {
          field: "domain",
          message: `domain must be one of ${WORKSPACE_STREAK_DOMAINS.join(", ")}`,
        },
      ],
    });
  }
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (
    options.window !== undefined &&
    (!Number.isInteger(options.window) ||
      options.window < 1 ||
      options.window > MAX_WORKSPACE_STREAK_WINDOW)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Streak window must be between 1 and 365 days.",
      details: [{ field: "window", message: "window must be between 1 and 365" }],
    });
  }
}

/** Classify the current streak into a coarse display tone, exactly as the backend repository. */
export function workspaceStreakTone(current: number): WorkspaceStreakTone {
  if (current === 0) return "inactive";
  if (current < 3) return "emerging";
  if (current < 7) return "consistent";
  return "strong";
}

export interface WorkspaceStreakMetrics {
  readonly current_streak: number;
  readonly longest_streak: number;
  readonly active_days: number;
}

/**
 * Return `(current_streak, longest_streak, active_days)` for one domain's active
 * date set, exactly as the backend repository: only active days inside the
 * trailing window count, the current run ends on the anchor date, and the longest
 * run is measured over the sorted active days.
 */
export function workspaceStreakMetrics(
  activeDates: readonly string[],
  anchor: string,
  window: number,
): WorkspaceStreakMetrics {
  const start = shiftDate(anchor, -(window - 1));
  const active = [...new Set(activeDates)]
    .filter((day) => day >= start && day <= anchor)
    .sort();
  const activeSet = new Set(active);

  let current = 0;
  let cursor = anchor;
  while (activeSet.has(cursor)) {
    current += 1;
    cursor = shiftDate(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  let previous: string | undefined;
  for (const day of active) {
    run = previous !== undefined && day === shiftDate(previous, 1) ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  return { current_streak: current, longest_streak: longest, active_days: active.length };
}

/**
 * Derive the directory exactly as the backend repository does: select one domain
 * or all 23 (a project scope drops non-project domains), read each domain's active
 * days from its own canonical calendar derivation, measure the streaks inside the
 * trailing window and zero-fill the directory in canonical order. Whole-scope
 * values cover the whole filtered scope, never a page.
 */
export function deriveWorkspaceStreaks(
  seeds: WorkspaceStreaksSeeds,
  options: WorkspaceStreaksOptions = {},
): WorkspaceStreaks {
  if (options.projectId !== undefined && !seeds.projects.some((p) => p.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' was not found.`,
    });
  }

  const window = options.window ?? DEFAULT_WORKSPACE_STREAK_WINDOW;
  const anchor = seeds.now.slice(0, 10);

  let selected: readonly WorkspaceDomain[] =
    options.domain !== undefined ? [options.domain] : WORKSPACE_STREAK_DOMAINS;
  if (options.projectId !== undefined) {
    selected = selected.filter((name) => WORKSPACE_STREAKS_PROJECT_SCOPED.has(name));
  }

  const derived = new Map<WorkspaceDomain, WorkspaceStreakMetrics>();
  for (const name of selected) {
    const scoped: { readonly projectId: string } | undefined =
      options.projectId !== undefined && WORKSPACE_STREAKS_PROJECT_SCOPED.has(name)
        ? { projectId: options.projectId }
        : undefined;
    const activeDates: string[] = [];
    for (const day of domainCalendarDays(name, seeds, { ...(scoped ?? {}), days: ALL_DAYS })) {
      if (day.count > 0) activeDates.push(day.date);
    }
    derived.set(name, workspaceStreakMetrics(activeDates, anchor, window));
  }

  const streaks: WorkspaceStreakEntry[] = WORKSPACE_STREAK_DOMAINS.map((domain) => {
    const metrics = derived.get(domain) ?? {
      current_streak: 0,
      longest_streak: 0,
      active_days: 0,
    };
    return {
      domain,
      current_streak: metrics.current_streak,
      longest_streak: metrics.longest_streak,
      active_days: metrics.active_days,
      tone: workspaceStreakTone(metrics.current_streak),
    };
  });

  return {
    streaks,
    active_domains: [...derived.values()].filter((metrics) => metrics.active_days > 0).length,
    longest_streak: Math.max(0, ...[...derived.values()].map((m) => m.longest_streak)),
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/streaks` request. */
export function workspaceStreaksQueryParams(
  options: WorkspaceStreaksOptions = {},
): Record<string, string | number | undefined> {
  return { domain: options.domain, project_id: options.projectId, window: options.window };
}

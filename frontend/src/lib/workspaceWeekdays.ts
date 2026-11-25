/**
 * Authoritative workspace activity weekday-profile derivation + query helpers.
 *
 * The backend keeps no second index: every domain's daily record counts are read
 * verbatim from that domain's own `/{domain}/calendar` buckets. This module
 * reproduces that composition over the shared mock seeds so live and mock mode
 * cannot drift. Positive-count days inside the trailing window contribute their
 * full count to a Monday-first weekday bucket; ties choose the earliest canonical
 * weekday and an empty profile has no peak. Every canonical domain is emitted in
 * declaration order with seven zero-filled buckets.
 *
 * `total_records` and `busiest_weekday` describe the whole filtered scope, not the
 * zero-filled directory. A project scope is validated (unknown -> 404) and only
 * forwarded to calendars with a project axis; org/global domains stay zeroed.
 */

import { ApiError } from "../api/client";
import type {
  WorkspaceDomain,
  WorkspaceWeekday,
  WorkspaceWeekdayCount,
  WorkspaceWeekdayEntry,
  WorkspaceWeekdays,
} from "../types";
import {
  WORKSPACE_PEAK_DOMAINS,
  WORKSPACE_PEAKS_PROJECT_SCOPED,
} from "./workspacePeaks";
import { domainCalendarDays } from "./workspaceCalendar";
import type { WorkspaceCalendarSeeds } from "./workspaceCalendar";

/** Canonical domain order used for the zero-filled directory. */
export const WORKSPACE_WEEKDAY_DOMAINS: readonly WorkspaceDomain[] = WORKSPACE_PEAK_DOMAINS;

/** Domains whose calendar derivations expose a project axis. */
export const WORKSPACE_WEEKDAYS_PROJECT_SCOPED: ReadonlySet<WorkspaceDomain> =
  WORKSPACE_PEAKS_PROJECT_SCOPED;

/** Canonical Monday-first weekday vocabulary. */
export const WORKSPACE_WEEKDAY_ORDER: readonly WorkspaceWeekday[] = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const;

/** Optional filters mirrored from the authoritative `/workspace/weekdays` endpoint. */
export interface WorkspaceWeekdaysOptions {
  readonly domain?: WorkspaceDomain;
  readonly projectId?: string;
  readonly window?: number;
}

/** All authoritative seed collections the 23 per-domain calendars read from. */
export type WorkspaceWeekdaysSeeds = WorkspaceCalendarSeeds;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY_MS = 86_400_000;
const ALL_DAYS = 1_000_000_000;
export const DEFAULT_WORKSPACE_WEEKDAY_WINDOW = 90;
export const MAX_WORKSPACE_WEEKDAY_WINDOW = 365;

function shiftDate(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** Mirror the router's domain/UUID/window validation with the shared 422 envelope. */
export function validateWorkspaceWeekdaysArgs(options: WorkspaceWeekdaysOptions = {}): void {
  if (options.domain !== undefined && !WORKSPACE_WEEKDAY_DOMAINS.includes(options.domain)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid workspace weekday domain.",
      details: [
        {
          field: "domain",
          message: `domain must be one of ${WORKSPACE_WEEKDAY_DOMAINS.join(", ")}`,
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
      options.window > MAX_WORKSPACE_WEEKDAY_WINDOW)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Weekday window must be between 1 and 365 days.",
      details: [{ field: "window", message: "window must be between 1 and 365" }],
    });
  }
}

/** Pick the busiest weekday, breaking ties by canonical Monday-first order. */
export function workspacePeakWeekday(buckets: readonly number[]): WorkspaceWeekday | null {
  if (buckets.reduce((total, count) => total + count, 0) <= 0) return null;
  let peakIndex = 0;
  for (let index = 1; index < buckets.length; index += 1) {
    if ((buckets[index] ?? 0) > (buckets[peakIndex] ?? 0)) peakIndex = index;
  }
  return WORKSPACE_WEEKDAY_ORDER[peakIndex] ?? null;
}

export interface WorkspaceWeekdayProfile {
  readonly by_weekday: WorkspaceWeekdayCount[];
  readonly peak_weekday: WorkspaceWeekday | null;
  readonly active_days: number;
}

/**
 * Project canonical calendar day buckets into a bounded weekday profile. Counts
 * are weighted records, while `active_days` counts distinct positive-count dates.
 */
export function workspaceWeekdayProfile(
  days: readonly { readonly date: string; readonly count: number }[],
  anchor: string,
  window: number,
): WorkspaceWeekdayProfile {
  const start = shiftDate(anchor, -(window - 1));
  const buckets = [0, 0, 0, 0, 0, 0, 0];
  const activeDates = new Set<string>();

  for (const day of days) {
    if (day.count <= 0 || day.date < start || day.date > anchor) continue;
    const timestamp = Date.parse(`${day.date}T00:00:00.000Z`);
    if (!Number.isFinite(timestamp)) continue;
    // JS uses Sunday=0; shift so Monday=0 for the canonical wire vocabulary.
    const weekdayIndex = (new Date(timestamp).getUTCDay() + 6) % 7;
    buckets[weekdayIndex] = (buckets[weekdayIndex] ?? 0) + day.count;
    activeDates.add(day.date);
  }

  return {
    by_weekday: WORKSPACE_WEEKDAY_ORDER.map((weekday, index) => ({
      weekday,
      count: buckets[index] ?? 0,
    })),
    peak_weekday: workspacePeakWeekday(buckets),
    active_days: activeDates.size,
  };
}

/** Derive the zero-filled directory exactly as the backend repository does. */
export function deriveWorkspaceWeekdays(
  seeds: WorkspaceWeekdaysSeeds,
  options: WorkspaceWeekdaysOptions = {},
): WorkspaceWeekdays {
  if (options.projectId !== undefined && !seeds.projects.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' was not found.`,
    });
  }

  const window = options.window ?? DEFAULT_WORKSPACE_WEEKDAY_WINDOW;
  const anchor = seeds.now.slice(0, 10);
  let selected: readonly WorkspaceDomain[] =
    options.domain !== undefined ? [options.domain] : WORKSPACE_WEEKDAY_DOMAINS;
  if (options.projectId !== undefined) {
    selected = selected.filter((domain) => WORKSPACE_WEEKDAYS_PROJECT_SCOPED.has(domain));
  }

  const derived = new Map<WorkspaceDomain, WorkspaceWeekdayProfile>();
  for (const domain of selected) {
    const projectId =
      options.projectId !== undefined && WORKSPACE_WEEKDAYS_PROJECT_SCOPED.has(domain)
        ? options.projectId
        : undefined;
    derived.set(
      domain,
      workspaceWeekdayProfile(
        domainCalendarDays(domain, seeds, {
          ...(projectId !== undefined ? { projectId } : {}),
          days: ALL_DAYS,
        }),
        anchor,
        window,
      ),
    );
  }

  const emptyProfile = (): WorkspaceWeekdayProfile => ({
    by_weekday: WORKSPACE_WEEKDAY_ORDER.map((weekday) => ({ weekday, count: 0 })),
    peak_weekday: null,
    active_days: 0,
  });
  const weekdays: WorkspaceWeekdayEntry[] = WORKSPACE_WEEKDAY_DOMAINS.map((domain) => ({
    domain,
    ...(derived.get(domain) ?? emptyProfile()),
  }));

  // Whole-scope totals aggregate only selected/derived domains, never zero-filled
  // rows, matching the backend repository.
  const scopeBuckets = [0, 0, 0, 0, 0, 0, 0];
  for (const profile of derived.values()) {
    profile.by_weekday.forEach((bucket, index) => {
      scopeBuckets[index] = (scopeBuckets[index] ?? 0) + bucket.count;
    });
  }

  return {
    weekdays,
    total_records: scopeBuckets.reduce((total, count) => total + count, 0),
    busiest_weekday: workspacePeakWeekday(scopeBuckets),
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/weekdays` request. */
export function workspaceWeekdaysQueryParams(
  options: WorkspaceWeekdaysOptions = {},
): Record<string, string | number | undefined> {
  return { domain: options.domain, project_id: options.projectId, window: options.window };
}

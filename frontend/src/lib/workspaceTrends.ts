/**
 * Authoritative workspace activity-trend directory derivation + query helpers.
 *
 * The backend (`WorkspaceTrendsRepository`) keeps no second index: every domain's
 * recent/prior record count is read verbatim from that domain's own
 * `/{domain}/calendar` active-day buckets, so the directory cannot drift from the
 * per-domain views. Both windows are anchored on the same clock and bounded by
 * `window` (1..90). Every canonical domain is emitted in declaration order with
 * zero-filled values; `total_recent`, `total_prior` and `trending_up` describe the
 * whole filtered scope and are never bounded.
 *
 * Mock mode reproduces that composition by reusing the very same per-domain
 * calendar derivations the live endpoint reads, so parity holds for populated,
 * scoped, filtered, empty and error cases. Validation happens up front with the
 * shared 422 envelope and an unknown project yields a shared 404.
 *
 * The wire shape mirrors `backend/app/schemas/workspace_trends.py`; it is declared
 * locally (as with `lib/workspacePeaks`) so the transport stays decoupled from the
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
export const WORKSPACE_TREND_DOMAINS: readonly WorkspaceDomain[] = WORKSPACE_PEAK_DOMAINS;

/** Domains whose calendar derivations expose a project axis (the backend `_PROJECT_SCOPED` set). */
export const WORKSPACE_TRENDS_PROJECT_SCOPED: ReadonlySet<WorkspaceDomain> =
  WORKSPACE_PEAKS_PROJECT_SCOPED;

/** Activity direction of one canonical domain over the compared windows. */
export type WorkspaceTrend = "inactive" | "new" | "up" | "down" | "flat";

/** Recent-vs-prior activity of one domain, from its own calendar derivation. */
export interface WorkspaceTrendEntry {
  domain: WorkspaceDomain;
  recent_count: number;
  prior_count: number;
  trend: WorkspaceTrend;
  change_percent: number;
}

/** Zero-filled per-domain trend directory with whole-scope values (mirrors `WorkspaceTrends`). */
export interface WorkspaceTrends {
  trends?: WorkspaceTrendEntry[];
  total_recent: number;
  total_prior: number;
  trending_up: number;
  generated_at: string;
}

/** Optional filters mirrored from the authoritative `/workspace/trends` endpoint. */
export interface WorkspaceTrendsOptions {
  readonly domain?: WorkspaceDomain;
  readonly projectId?: string;
  readonly window?: number;
}

/** All authoritative seed collections the 23 per-domain calendars read from. */
export type WorkspaceTrendsSeeds = WorkspaceCalendarSeeds;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_WORKSPACE_TREND_WINDOW = 30;
export const MAX_WORKSPACE_TREND_WINDOW = 90;
// The calendars are derived on the fly and have no HTTP cap at the repository
// layer; an effectively unlimited limit makes sure every active day is read.
const ALL_DAYS = 1_000_000_000;

/** ISO date (UTC) `days` days from an ISO date-only string, matching Python's timedelta. */
function shiftDate(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/**
 * Mirror the router's optional enum `domain`, optional-UUID `project_id` and
 * bounded `window` (ge=1, le=90) validation so mock and live fail identically with
 * the shared normalized 422 envelope. An unknown-but-valid project is raised as a
 * normalized 404 by {@link deriveWorkspaceTrends}, matching `ProjectRepository.get_or_raise`.
 */
export function validateWorkspaceTrendsArgs(options: WorkspaceTrendsOptions = {}): void {
  if (options.domain !== undefined && !WORKSPACE_TREND_DOMAINS.includes(options.domain)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid workspace trend domain.",
      details: [
        {
          field: "domain",
          message: `domain must be one of ${WORKSPACE_TREND_DOMAINS.join(", ")}`,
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
      options.window > MAX_WORKSPACE_TREND_WINDOW)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Trend window must be between 1 and 90 days.",
      details: [{ field: "window", message: "window must be between 1 and 90" }],
    });
  }
}

/** Classify the movement from `prior` to `recent`, exactly as the backend repository. */
export function workspaceTrendDirection(recent: number, prior: number): WorkspaceTrend {
  if (recent === 0 && prior === 0) return "inactive";
  if (prior === 0) return "new";
  if (recent > prior) return "up";
  if (recent < prior) return "down";
  return "flat";
}

/**
 * Derive the directory exactly as the backend repository does: select one domain
 * or all 23 (a project scope drops non-project domains), read each domain's
 * active-day buckets from its own canonical calendar derivation, sum the counts
 * inside the recent/prior windows and zero-fill the directory in canonical order.
 * Counts and whole-scope values cover the whole filtered scope, never a page.
 */
export function deriveWorkspaceTrends(
  seeds: WorkspaceTrendsSeeds,
  options: WorkspaceTrendsOptions = {},
): WorkspaceTrends {
  if (options.projectId !== undefined && !seeds.projects.some((p) => p.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' was not found.`,
    });
  }

  const window = options.window ?? DEFAULT_WORKSPACE_TREND_WINDOW;
  const anchor = seeds.now.slice(0, 10);
  const recentStart = shiftDate(anchor, -(window - 1));
  const priorStart = shiftDate(anchor, -(2 * window - 1));
  const priorEnd = shiftDate(anchor, -window);

  let selected: readonly WorkspaceDomain[] =
    options.domain !== undefined ? [options.domain] : WORKSPACE_TREND_DOMAINS;
  if (options.projectId !== undefined) {
    selected = selected.filter((name) => WORKSPACE_TRENDS_PROJECT_SCOPED.has(name));
  }

  const counts = new Map<WorkspaceDomain, { recent: number; prior: number }>();
  for (const name of selected) {
    const scoped: { readonly projectId: string } | undefined =
      options.projectId !== undefined && WORKSPACE_TRENDS_PROJECT_SCOPED.has(name)
        ? { projectId: options.projectId }
        : undefined;
    let recent = 0;
    let prior = 0;
    for (const day of domainCalendarDays(name, seeds, { ...(scoped ?? {}), days: ALL_DAYS })) {
      if (day.date >= recentStart && day.date <= anchor) {
        recent += day.count;
      } else if (day.date >= priorStart && day.date <= priorEnd) {
        prior += day.count;
      }
    }
    counts.set(name, { recent, prior });
  }

  const trends: WorkspaceTrendEntry[] = WORKSPACE_TREND_DOMAINS.map((domain) => {
    const { recent, prior } = counts.get(domain) ?? { recent: 0, prior: 0 };
    return {
      domain,
      recent_count: recent,
      prior_count: prior,
      trend: workspaceTrendDirection(recent, prior),
      change_percent: prior > 0 ? Math.round(((recent - prior) * 100 * 10) / prior) / 10 : 0,
    };
  });

  return {
    trends,
    total_recent: [...counts.values()].reduce((sum, count) => sum + count.recent, 0),
    total_prior: [...counts.values()].reduce((sum, count) => sum + count.prior, 0),
    trending_up: trends.filter((entry) => entry.trend === "up" && counts.has(entry.domain)).length,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/trends` request. */
export function workspaceTrendsQueryParams(
  options: WorkspaceTrendsOptions = {},
): Record<string, string | number | undefined> {
  return { domain: options.domain, project_id: options.projectId, window: options.window };
}

/**
 * Authoritative orchestration-domain overview derivation + query helpers (C470
 * follow-up).
 *
 * The backend (`OrchestrationOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `OrchestrationStatsRepository.stats` supplies the whole-scope plan/run/work
 * totals, the zero-filled stage/project breakdowns and the plan/run recency
 * signals, while `OrchestrationFeedRepository.feed` supplies the bounded
 * newest-first recent plans/runs. Both read the same plan/run stores the
 * `/orchestration` routers write.
 *
 * `lib/orchestrationOverview` reproduces that derivation by reusing
 * `deriveOrchestrationStats`/`deriveOrchestrationFeed` over the same plan/run/
 * project seeds, so the stats, feed, calendar and overview views cannot
 * disagree in mock mode either and the parity guard can drive both transports
 * over identical data. Only `recent_items` is bounded by `recent_limit` and
 * narrowed by `kind`; counts and breakdowns always describe the whole filtered
 * scope. Router-style 422 validation and an unknown-project 404 (raised by the
 * feed derivation) are mirrored by the fetch layer.
 */

import { ApiError } from "../api/client";
import { deriveOrchestrationFeed, ORCHESTRATION_FEED_KINDS } from "./orchestrationFeed";
import { deriveOrchestrationStats } from "./orchestrationStats";
import type {
  OrchestrationFeedKind,
  OrchestrationOverview,
  OrchestrationPlan,
  OrchestrationRun,
  Project,
} from "./types";

/** Optional scope/page bound mirrored from the authoritative `/orchestration/overview` endpoint. */
export interface OrchestrationOverviewOptions {
  readonly projectId?: string;
  /** Narrows only `recent_items`; counts and breakdowns stay whole-scope. */
  readonly kind?: OrchestrationFeedKind;
  readonly recentLimit?: number;
}

export const DEFAULT_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id`, optional enum `kind` and
 * bounded `recent_limit` validation so mock and live fail identically with the
 * shared normalized error envelope. An unknown (but well-formed) project is
 * checked against the project seeds by the mock fetch, matching
 * `projects.get_or_raise` on the backend.
 */
export function validateOrchestrationOverviewArgs(
  options: OrchestrationOverviewOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.kind !== undefined && !ORCHESTRATION_FEED_KINDS.includes(options.kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid orchestration feed kind.",
      details: [{ field: "kind", message: "kind must be one of plan, run" }],
    });
  }
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Orchestration overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the orchestration dashboard snapshot exactly as the backend repository
 * does: whole-scope counts, zero-filled breakdowns and both recency signals come
 * from the stats projection, while only the newest-first `recent_items` page —
 * optionally narrowed by `kind` — comes from the feed projection. An empty scope
 * yields zero counts, zero-filled stage buckets, an empty recent list and `null`
 * recency signals (never an error).
 */
export function deriveOrchestrationOverview(
  plans: readonly OrchestrationPlan[],
  runs: readonly OrchestrationRun[],
  projects: readonly Project[],
  now: string,
  options: OrchestrationOverviewOptions = {},
): OrchestrationOverview {
  const { recentLimit = DEFAULT_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveOrchestrationStats(plans, runs, now, { projectId: options.projectId });
  const feed = deriveOrchestrationFeed(plans, runs, projects, now, {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    ...(options.kind ? { kind: options.kind } : {}),
    limit: recentLimit,
  });

  return {
    counts: {
      plans: stats.total_plans,
      runs: stats.total_runs,
      steps: stats.total_steps,
      jobs_linked: stats.total_jobs_linked,
    },
    by_stage: stats.by_stage,
    by_project: stats.by_project,
    recent_items: feed.items ?? [],
    newest_plan_at: stats.newest_plan_at,
    newest_run_at: stats.newest_run_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/orchestration/overview` request. */
export function orchestrationOverviewQueryParams(
  options: OrchestrationOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, kind: options.kind, recent_limit: options.recentLimit };
}

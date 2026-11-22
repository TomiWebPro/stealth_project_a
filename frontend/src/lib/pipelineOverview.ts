/**
 * Authoritative pipeline-domain overview derivation + query helpers (C466
 * follow-up).
 *
 * The backend (`PipelineOverviewRepository`) keeps no second index: it combines
 * two existing authoritative projections so the snapshot cannot drift —
 * `PipelineStatsRepository.stats` supplies the whole-scope chain/job/asset totals
 * and the zero-filled per-kind/per-project breakdowns, while
 * `PipelineFeedRepository.feed` supplies the bounded newest-first recent chains
 * and the newest-chain recency. Both read the same three chain collections the
 * `/pipelines` router lists.
 *
 * `lib/pipelineOverview` reproduces that derivation by reusing
 * `derivePipelineStats`/`derivePipelineFeed` over the same chain/project seeds,
 * so the stats, feed, calendar and overview views cannot disagree in mock mode
 * either and the parity guard can drive both transports over identical data.
 * Only `recent_chains` is bounded by `recent_limit`; counts and breakdowns
 * always describe the whole filtered scope. Router-style 422 validation and an
 * unknown-project 404 (raised by the feed derivation) are mirrored by the fetch
 * layer.
 */

import { ApiError } from "../api/client";
import { derivePipelineFeed } from "./pipelineFeed";
import { derivePipelineStats } from "./pipelineStats";
import type { PipelineChainRecord } from "./pipelineStats";
import type { PipelineOverview, Project } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/pipelines/overview` endpoint. */
export interface PipelineOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is checked against the project
 * seeds by the mock fetch, matching `projects.get_or_raise` on the backend.
 */
export function validatePipelineOverviewArgs(options: PipelineOverviewOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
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
      message: "Pipeline overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the pipeline dashboard snapshot exactly as the backend repository does:
 * whole-scope counts and zero-filled breakdowns come from the stats projection,
 * while only the newest-first `recent_chains` page and its recency come from the
 * feed projection. An empty scope yields zero counts, zero-filled breakdowns, an
 * empty recent list and a `null` recency (never an error).
 */
export function derivePipelineOverview(
  chains: readonly PipelineChainRecord[],
  projects: readonly Project[],
  now: string,
  options: PipelineOverviewOptions = {},
): PipelineOverview {
  const { recentLimit = DEFAULT_OVERVIEW_RECENT_LIMIT } = options;
  const stats = derivePipelineStats(chains, now, { projectId: options.projectId });
  const feed = derivePipelineFeed(chains, projects, now, {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: recentLimit,
  });
  const items = feed.items ?? [];

  return {
    counts: {
      chains: stats.total_chains,
      jobs: stats.total_jobs,
      assets: stats.total_assets,
    },
    by_kind: stats.by_kind,
    by_project: stats.by_project,
    recent_chains: items,
    newest_chain_at: items[0]?.created_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/pipelines/overview` request. */
export function pipelineOverviewQueryParams(
  options: PipelineOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}

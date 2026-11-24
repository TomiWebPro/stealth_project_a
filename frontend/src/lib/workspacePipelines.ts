/**
 * Authoritative workspace pipeline-board derivation + query helpers (C667
 * follow-up).
 *
 * The backend (`WorkspacePipelinesRepository`) keeps no second index: it pages
 * over the same authoritative chain feed that backs `/pipelines/feed` and
 * composes every row from the canonical `ChainOverviewRepository.overview`
 * derivation, so the board cannot drift from
 * `/pipelines/{chain_id}/overview`. The zero-filled `by_kind`/`by_project`
 * breakdowns reuse `PipelineStatsRepository.stats` (backing `/pipelines/stats`)
 * so they agree with that snapshot for the same optional `project_id` scope.
 * All reads are fresh on every call.
 *
 * Rows follow the feed's deterministic newest-first `(created_at, chain_id)`
 * order. An optional `project_id` narrows rows, `total` and both breakdowns
 * together; `total` and the breakdowns are never bounded by `limit` — only
 * `chains` is a bounded page. An unknown project is raised as a 404 by the
 * fetch layer, matching `projects.get_or_raise` on the backend.
 *
 * `lib/workspacePipelines` reproduces that composition from the shared mock
 * seeds — reusing the canonical pipeline-feed, single-chain-overview and
 * pipeline-stats helpers — so mock mode stays at parity with live
 * `/workspace/pipelines` and the parity guard can drive both transports over
 * identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveChainOverview } from "./chainOverview";
import type { ChainOverviewSeeds } from "./chainOverview";
import { derivePipelineFeed } from "./pipelineFeed";
import { derivePipelineStats } from "./pipelineStats";
import type { WorkspacePipelineBoard, WorkspacePipelineRow } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/workspace/pipelines` endpoint. */
export interface WorkspacePipelinesBoardOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export type WorkspacePipelinesBoardSeeds = ChainOverviewSeeds;

export const DEFAULT_WORKSPACE_PIPELINES_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and `limit` bounds (ge=1,
 * le=100) so mock and live fail identically with the shared normalized 422
 * envelope. An unknown (but well-formed) project is checked against the project
 * seeds by the mock fetch and raises a normalized 404, matching
 * `projects.get_or_raise` on the backend.
 */
export function validateWorkspacePipelinesBoardArgs(
  options: WorkspacePipelinesBoardOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Pipeline board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * pipeline feed over the authoritative chains (unbounded here, so `total` is
 * the whole filtered scope), count the whole filtered scope into the canonical
 * pipeline-stats breakdowns, then compose a bounded page where each row reuses
 * the canonical single-chain overview derivation. An empty scope yields a
 * zero-filled board with an empty page (never an error).
 */
export function deriveWorkspacePipelines(
  seeds: WorkspacePipelinesBoardSeeds,
  options: WorkspacePipelinesBoardOptions = {},
): WorkspacePipelineBoard {
  const { limit = DEFAULT_WORKSPACE_PIPELINES_BOARD_LIMIT } = options;
  const feed = derivePipelineFeed(seeds.chains, seeds.projects, seeds.now, {
    ...(options.projectId !== undefined ? { projectId: options.projectId } : {}),
    limit: Number.MAX_SAFE_INTEGER,
  });
  const stats = derivePipelineStats(seeds.chains, seeds.now, {
    ...(options.projectId !== undefined ? { projectId: options.projectId } : {}),
  });

  const rows: WorkspacePipelineRow[] = (feed.items ?? []).slice(0, limit).map((item) => {
    // Feed items always resolve to a seeded chain, so the overview cannot 404
    // here; reuse it verbatim so each row agrees with /pipelines/{id}/overview.
    const overview = deriveChainOverview(item.chain_id, seeds);
    return {
      chain_id: overview.chain_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      kind: overview.kind,
      created_by: overview.created_by,
      created_at: overview.created_at,
      counts: overview.counts,
    };
  });

  return {
    chains: rows,
    total: feed.total,
    by_kind: stats.by_kind,
    by_project: stats.by_project,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/pipelines` request. */
export function workspacePipelinesBoardQueryParams(
  options: WorkspacePipelinesBoardOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}

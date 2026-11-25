/**
 * Authoritative workspace orchestration-board derivation + query helpers (C686
 * follow-up).
 *
 * The backend (`WorkspaceOrchestrationRepository`) keeps no second index: it
 * composes every row from the canonical orchestration feed that backs
 * `/orchestration/feed`, reuses the zero-filled `by_stage` breakdown from
 * `/orchestration/stats` and reuses each row's whole-entry count block from
 * `/orchestration/plans/{id}/overview` or `/orchestration/runs/{id}/overview`,
 * so the board cannot drift from any of those views. All reads are fresh on
 * every call.
 *
 * Rows follow the feed's deterministic newest-first `(created_at, kind, id)`
 * order. An optional `project_id` narrows rows, `total` and the breakdown
 * together (and an unknown project is a shared 404, matching the feed); an
 * optional `kind` narrows rows and `total` only, while `by_stage` keeps describing
 * the whole project scope. `total` and the breakdown are never bounded by
 * `limit` — only `entries` is a bounded page. Because every row comes from the
 * canonical feed, its overview always resolves, so no fallback counts are
 * needed. Validation happens up front with the shared 422 envelope.
 *
 * `lib/workspaceOrchestration` reproduces that composition from the shared mock
 * seeds — reusing the canonical orchestration-feed, plan/run-overview and
 * orchestration-stats helpers — so mock mode stays at parity with live
 * `/workspace/orchestration` and the parity guard can drive both transports
 * over identical fixtures.
 */

import { ApiError } from "../api/client";
import { ORCHESTRATION_FEED_KINDS } from "./orchestrationFeed";
import { deriveOrchestrationFeed } from "./orchestrationFeed";
import { deriveOrchestrationStats } from "./orchestrationStats";
import { derivePlanOverview } from "./planOverview";
import { deriveRunOverview } from "./runOverview";
import type {
  Job,
  OrchestrationPlan,
  OrchestrationRun,
  Project,
  WorkspaceOrchestrationBoard,
  WorkspaceOrchestrationRow,
} from "./types";

/** Optional scope/page bound mirrored from the authoritative `/workspace/orchestration` endpoint. */
export interface WorkspaceOrchestrationBoardOptions {
  readonly projectId?: string;
  readonly kind?: WorkspaceOrchestrationRow["kind"];
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceOrchestrationBoardSeeds {
  readonly plans: readonly OrchestrationPlan[];
  readonly runs: readonly OrchestrationRun[];
  readonly projects: readonly Project[];
  readonly jobs: readonly Job[];
  readonly now: string;
}

export const DEFAULT_WORKSPACE_ORCHESTRATION_BOARD_LIMIT = 50;
// The feed page is capped at the HTTP layer; its repository derivation has no
// cap, so an effectively unlimited limit yields every entry before the page.
const ALL_ENTRIES = 1_000_000_000;
// Row projections do not need the overview's sibling page; only the whole-entry
// count block is surfaced by the board.
const NO_RECENTS = 0;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// The board router bounds `limit` to 100 (the canonical feed allows 200), so
// validation mirrors the board endpoint rather than reusing the feed validator.
const MAX_LIMIT = 100;

/**
 * Mirror the board router's optional-UUID `project_id`, optional enum `kind` and
 * bounded `limit` (ge=1, le=100) validation so mock and live fail identically
 * with the shared normalized 422 envelope. An unknown-but-valid project is not
 * handled here — it yields a normalized 404 in the fetch, matching the feed.
 */
export function validateWorkspaceOrchestrationBoardArgs(
  options: WorkspaceOrchestrationBoardOptions = {},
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
      message: "Invalid orchestration board kind.",
      details: [{ field: "kind", message: "kind must be one of plan, run" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * orchestration feed over the authoritative plan/run stores (unbounded here, so
 * `total` is the whole filtered scope), count the whole project scope into the
 * canonical orchestration-stats `by_stage` breakdown, then compose a bounded
 * page where each row reuses the matching single-entry overview's count block
 * (plan rows use the plan overview, run rows the run overview). An empty scope
 * yields a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceOrchestration(
  seeds: WorkspaceOrchestrationBoardSeeds,
  options: WorkspaceOrchestrationBoardOptions = {},
): WorkspaceOrchestrationBoard {
  const { limit = DEFAULT_WORKSPACE_ORCHESTRATION_BOARD_LIMIT } = options;
  const feed = deriveOrchestrationFeed(
    seeds.plans,
    seeds.runs,
    seeds.projects,
    seeds.now,
    {
      ...(options.projectId !== undefined ? { projectId: options.projectId } : {}),
      ...(options.kind !== undefined ? { kind: options.kind } : {}),
      limit: ALL_ENTRIES,
    },
  );
  const stats = deriveOrchestrationStats(seeds.plans, seeds.runs, seeds.now, {
    ...(options.projectId !== undefined ? { projectId: options.projectId } : {}),
  });

  const rows: WorkspaceOrchestrationRow[] = (feed.items ?? []).slice(0, limit).map((item) => {
    const identity = {
      id: item.id,
      kind: item.kind,
      plan_id: item.plan_id,
      run_id: item.run_id,
      project_id: item.project_id,
      project_name: item.project_name,
      goal: item.goal,
      stage: item.stage,
      created_at: item.created_at,
    };
    if (item.kind === "plan") {
      const counts = derivePlanOverview(
        item.plan_id,
        seeds.plans,
        seeds.runs,
        seeds.projects,
        seeds.now,
        { recentLimit: NO_RECENTS },
      ).counts;
      return { ...identity, plan_counts: counts, run_counts: null };
    }
    // Every run row comes from the same feed the run overview reads, so this
    // always resolves; row projections do not need the overview's sibling page.
    const counts = deriveRunOverview(
      item.run_id ?? "",
      seeds.runs,
      seeds.plans,
      seeds.jobs,
      seeds.projects,
      seeds.now,
      { recentLimit: NO_RECENTS },
    ).counts;
    return { ...identity, plan_counts: null, run_counts: counts };
  });

  return {
    entries: rows,
    total: feed.total,
    by_stage: stats.by_stage,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/orchestration` request. */
export function workspaceOrchestrationBoardQueryParams(
  options: WorkspaceOrchestrationBoardOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, kind: options.kind, limit: options.limit };
}

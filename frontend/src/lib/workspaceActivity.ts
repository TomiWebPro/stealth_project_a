/**
 * Authoritative workspace activity-board derivation + query helpers (C622 follow-up).
 *
 * The backend (`WorkspaceActivityRepository`) keeps no second index: it pages over
 * the same authoritative event derivation that backs `/activity` and
 * `/activity/stats`, and composes every row from the canonical
 * `ActivityOverviewRepository.overview` derivation, so the board cannot drift from
 * `/activity/{event_id}/overview`. The zero-filled kind breakdown uses the same
 * canonical `ActivityKind` literal and `ActivityKindCount` wire shape as
 * `/activity/stats`. Every read is fresh on every call.
 *
 * Events arrive newest-first with a deterministic `(timestamp, id)` tie-break from
 * the authoritative feed. Optional `kind`/`project_id` filters narrow the scope;
 * `total` and the zero-filled `by_kind` breakdown describe the whole filtered
 * scope and are never bounded by `limit` — only `activities` is a bounded page.
 *
 * `lib/workspaceActivity` reproduces that composition from the shared mock seeds
 * — reusing the single-event overview helper as `/activity/{event_id}/overview` —
 * so mock mode stays at parity with live `/workspace/activity` and the parity
 * guard can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveActivityFeed } from "./activity";
import { ACTIVITY_STAT_KINDS, ALL_ACTIVITY_EVENTS } from "./activityStats";
import { deriveActivityOverview } from "./activityOverview";
import type {
  ActivityKind,
  ActivityKindCount,
  Asset,
  Comment,
  Job,
  Project,
  WorkspaceActivityBoard,
  WorkspaceActivityRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/activity` endpoint. */
export interface WorkspaceActivityBoardOptions {
  readonly kind?: ActivityKind;
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceActivityBoardSeeds {
  readonly assets: readonly Asset[];
  readonly jobs: readonly Job[];
  readonly comments: readonly Comment[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_ACTIVITY_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional kind/project id and `limit` bounds (ge=1, le=100)
 * so mock and live fail identically with the shared normalized 422 envelope. An
 * unknown project id is a 404 checked by the fetch layer.
 */
export function validateWorkspaceActivityBoardArgs(
  options: WorkspaceActivityBoardOptions = {},
): void {
  const { kind, projectId, limit } = options;
  if (kind !== undefined && !ACTIVITY_STAT_KINDS.includes(kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid activity kind.",
      details: [{ field: "kind", message: "kind must be one of asset, publish, job, comment" }],
    });
  }
  if (projectId !== undefined && !UUID_PATTERN.test(projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > MAX_BOARD_LIMIT)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Activity board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * newest-first activity feed over the authoritative stores (unbounded here, with
 * the optional filters applied), count the whole filtered scope into zero-filled
 * `by_kind` buckets, then compose a bounded page from the canonical single-event
 * overview derivation (with no sibling page, since that is not part of a board
 * row). An empty scope yields a zero-filled board with an empty page (never an
 * error).
 */
export function deriveWorkspaceActivity(
  seeds: WorkspaceActivityBoardSeeds,
  options: WorkspaceActivityBoardOptions = {},
): WorkspaceActivityBoard {
  const { kind, projectId, limit = DEFAULT_WORKSPACE_ACTIVITY_BOARD_LIMIT } = options;

  const feed = deriveActivityFeed(seeds.assets, seeds.jobs, seeds.comments, {
    ...(kind !== undefined ? { kind } : {}),
    ...(projectId !== undefined ? { projectId } : {}),
    limit: ALL_ACTIVITY_EVENTS,
  });
  const events = feed.events ?? [];

  const kindCounts = new Map<ActivityKind, number>();
  for (const event of events) {
    kindCounts.set(event.kind, (kindCounts.get(event.kind) ?? 0) + 1);
  }
  const byKind: ActivityKindCount[] = ACTIVITY_STAT_KINDS.map((current) => ({
    kind: current,
    count: kindCounts.get(current) ?? 0,
  }));

  const activities: WorkspaceActivityRow[] = events.slice(0, limit).map((event) => {
    const overview = deriveActivityOverview(event.id, seeds, { recentLimit: 0 });
    return {
      id: overview.id,
      kind: overview.kind,
      project_id: overview.project_id,
      project_name: overview.project_name,
      actor_id: overview.actor_id,
      label: overview.label,
      detail: overview.detail,
      timestamp: overview.timestamp,
      tone: overview.tone,
      counts: overview.counts,
    };
  });

  return {
    activities,
    total: feed.total,
    by_kind: byKind,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/activity` request. */
export function workspaceActivityBoardQueryParams(
  options: WorkspaceActivityBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    kind: options.kind,
    project_id: options.projectId,
    limit: options.limit,
  };
}

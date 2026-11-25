/**
 * Authoritative workspace collaboration-board derivation + query helpers (C680
 * follow-up).
 *
 * The backend (`WorkspaceCollaborationRepository`) keeps no second index: it
 * composes every row from the canonical collaboration feed that backs
 * `/collaboration/feed`, reuses the zero-filled `by_state` breakdown from
 * `/collaboration/stats` and reuses each row's project-scoped count block from
 * `/collaboration/{signal_key}/overview`, so the board cannot drift from any of
 * those views. All reads are fresh on every call.
 *
 * Rows follow the feed's deterministic newest-first
 * `(occurred_at, signal_id, signal, project_id)` order. An optional `project_id`
 * narrows rows, `total` and the breakdown together (and an unknown project is a
 * shared 404, matching the feed); an optional `signal` narrows rows and `total`
 * only, while `by_state` keeps describing the whole project scope. `total` and
 * the breakdown are never bounded by `limit` — only `signals` is a bounded page.
 * Because every row comes from the canonical feed, its overview always resolves,
 * so no fallback counts are needed. Validation happens up front with the shared
 * 422 envelope.
 *
 * `lib/workspaceCollaboration` reproduces that composition from the shared mock
 * seeds — reusing the canonical collaboration-feed, single-signal-overview and
 * collaboration-stats helpers — so mock mode stays at parity with live
 * `/workspace/collaboration` and the parity guard can drive both transports
 * over identical fixtures.
 */

import { ApiError } from "../api/client";
import { COLLABORATION_SIGNALS, deriveCollaborationFeed } from "./collaborationFeed";
import {
  buildCollaborationSignalKey,
  deriveCollaborationOverview,
} from "./collaborationOverview";
import type { CollaborationOverviewSeeds } from "./collaborationOverview";
import { deriveCollaborationStats } from "./collaborationStats";
import type {
  CollaborationSignal,
  WorkspaceCollaborationBoard,
  WorkspaceCollaborationRow,
} from "./types";

/** Optional scope/page bound mirrored from the authoritative `/workspace/collaboration` endpoint. */
export interface WorkspaceCollaborationBoardOptions {
  readonly projectId?: string;
  readonly signal?: CollaborationSignal;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceCollaborationBoardSeeds extends CollaborationOverviewSeeds {}

export const DEFAULT_WORKSPACE_COLLABORATION_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
// The feed page is capped at the HTTP layer; its repository derivation has no
// cap, so an effectively unlimited limit yields every signal before the page.
const ALL_SIGNALS = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id`, optional enum `signal` and
 * bounded `limit` (ge=1, le=100) validation so mock and live fail identically
 * with the shared normalized 422 envelope. An unknown-but-valid project is not
 * handled here — it yields a normalized 404 in the fetch, matching the feed.
 */
export function validateWorkspaceCollaborationBoardArgs(
  options: WorkspaceCollaborationBoardOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.signal !== undefined && !COLLABORATION_SIGNALS.includes(options.signal)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid collaboration signal.",
      details: [{ field: "signal", message: "signal must be presence or comment" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Collaboration board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * collaboration feed over the authoritative presence/comment stores (unbounded
 * here, so `total` is the whole filtered scope), count the whole project scope
 * into the canonical collaboration-stats state breakdown, then compose a bounded
 * page where each row reuses the canonical single-signal overview counts. An
 * empty scope yields a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceCollaboration(
  seeds: WorkspaceCollaborationBoardSeeds,
  options: WorkspaceCollaborationBoardOptions = {},
): WorkspaceCollaborationBoard {
  const { limit = DEFAULT_WORKSPACE_COLLABORATION_BOARD_LIMIT, signal } = options;
  const feed = deriveCollaborationFeed(
    seeds.presences,
    seeds.comments,
    seeds.projects,
    seeds.now,
    {
      ...(options.projectId !== undefined ? { projectId: options.projectId } : {}),
      ...(signal !== undefined ? { signal } : {}),
      limit: ALL_SIGNALS,
    },
  );
  const stats = deriveCollaborationStats(seeds.presences, seeds.comments, seeds.now, {
    projectId: options.projectId,
  });

  const rows: WorkspaceCollaborationRow[] = (feed.items ?? []).slice(0, limit).map((item) => {
    // Every row comes from the same feed the overview reads, so this always
    // resolves; row projections do not need the overview's sibling page.
    const key = buildCollaborationSignalKey(item.signal, item.project_id, item.signal_id);
    const { counts } = deriveCollaborationOverview(key, seeds, { recentLimit: 0 });
    return {
      signal_id: item.signal_id,
      signal: item.signal,
      project_id: item.project_id,
      project_name: item.project_name,
      actor_id: item.actor_id,
      state: item.state,
      body: item.body,
      asset_id: item.asset_id,
      occurred_at: item.occurred_at,
      counts,
    };
  });

  return {
    signals: rows,
    total: feed.total,
    by_state: stats.by_state,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/collaboration` request. */
export function workspaceCollaborationBoardQueryParams(
  options: WorkspaceCollaborationBoardOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, signal: options.signal, limit: options.limit };
}

/**
 * Authoritative workspace timeline-board derivation + query helpers (C683
 * follow-up).
 *
 * The backend (`WorkspaceTimelineRepository`) keeps no second index: it composes
 * every row from the canonical timeline feed that backs `/timeline`, reuses the
 * zero-filled `by_kind` breakdown from `/timeline/stats` and reuses each row's
 * joined project context and project-scoped count block from
 * `/timeline/{entry_key}/overview`, so the board cannot drift from any of those
 * views. All reads are fresh on every call.
 *
 * Rows follow the feed's deterministic newest-first `(occurred_at, kind, id)`
 * order. An optional `project_id` narrows rows, `total` and the breakdown
 * together (and an unknown project is a shared 404, matching the feed); an
 * optional `kind` narrows rows and `total` only, while `by_kind` keeps describing
 * the whole project scope. `total` and the breakdown are never bounded by
 * `limit` — only `entries` is a bounded page. Because every row comes from the
 * canonical feed, its overview always resolves, so no fallback counts are
 * needed. Validation happens up front with the shared 422 envelope.
 *
 * `lib/workspaceTimeline` reproduces that composition from the shared mock
 * seeds — reusing the canonical timeline-feed, single-entry-overview and
 * timeline-stats helpers — so mock mode stays at parity with live
 * `/workspace/timeline` and the parity guard can drive both transports over
 * identical fixtures.
 */

import { deriveTimeline, type TimelineSeeds, validateTimelineArgs } from "./timeline";
import { buildTimelineEntryKey, deriveTimelineOverview } from "./timelineOverview";
import { deriveTimelineStats } from "./timelineStats";
import type { WorkspaceTimelineBoard, WorkspaceTimelineRow } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/workspace/timeline` endpoint. */
export interface WorkspaceTimelineBoardOptions {
  readonly projectId?: string;
  readonly kind?: WorkspaceTimelineRow["kind"];
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceTimelineBoardSeeds extends TimelineSeeds {}

export const DEFAULT_WORKSPACE_TIMELINE_BOARD_LIMIT = 50;
// The feed page is capped at the HTTP layer; its repository derivation has no
// cap, so an effectively unlimited limit yields every entry before the page.
const ALL_ENTRIES = 1_000_000_000;
// Row projections do not need the overview's sibling page; only identity, the
// joined project name and the whole-scope count block are surfaced by the board.
const NO_RECENTS = 0;

/**
 * Mirror the router's optional-UUID `project_id`, optional enum `kind` and
 * bounded `limit` (ge=1, le=100) validation by reusing the canonical timeline
 * validator, so mock and live fail identically with the shared normalized 422
 * envelope. An unknown-but-valid project is not handled here — it yields a
 * normalized 404 in the fetch, matching the feed.
 */
export function validateWorkspaceTimelineBoardArgs(
  options: WorkspaceTimelineBoardOptions = {},
): void {
  validateTimelineArgs(options);
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * timeline feed over the authoritative cross-domain stores (unbounded here, so
 * `total` is the whole filtered scope), count the whole project scope into the
 * canonical timeline-stats `by_kind` breakdown, then compose a bounded page
 * where each row reuses the canonical single-entry overview's project context
 * and count block. An empty scope yields a zero-filled board with an empty page
 * (never an error).
 */
export function deriveWorkspaceTimeline(
  seeds: WorkspaceTimelineBoardSeeds,
  options: WorkspaceTimelineBoardOptions = {},
): WorkspaceTimelineBoard {
  const { limit = DEFAULT_WORKSPACE_TIMELINE_BOARD_LIMIT } = options;
  const feed = deriveTimeline(seeds, {
    ...(options.projectId !== undefined ? { projectId: options.projectId } : {}),
    ...(options.kind !== undefined ? { kind: options.kind } : {}),
    limit: ALL_ENTRIES,
  });
  const stats = deriveTimelineStats(seeds, { projectId: options.projectId });

  const rows: WorkspaceTimelineRow[] = (feed.items ?? []).slice(0, limit).map((item) => {
    // Every row comes from the same feed the overview reads, so this always
    // resolves; row projections do not need the overview's sibling page.
    const key = buildTimelineEntryKey(item.kind, item.id);
    const overview = deriveTimelineOverview(key, seeds, { recentLimit: NO_RECENTS });
    return {
      kind: item.kind,
      entry_id: item.id,
      project_id: item.project_id,
      project_name: overview.project_name,
      occurred_at: item.occurred_at,
      label: item.label,
      detail: item.detail,
      tone: item.tone,
      counts: overview.counts,
    };
  });

  return {
    entries: rows,
    total: feed.total,
    by_kind: stats.by_kind,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/timeline` request. */
export function workspaceTimelineBoardQueryParams(
  options: WorkspaceTimelineBoardOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, kind: options.kind, limit: options.limit };
}

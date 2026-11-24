/**
 * Authoritative workspace publish-board derivation + query helpers (C608 follow-up).
 *
 * The backend (`WorkspacePublishesRepository`) keeps no second index: it pages over
 * the authoritative `ASSETS` store and composes every row from the canonical
 * `PublishOverviewRepository.overview` derivation, so the board cannot drift from
 * `/publishes/{asset_id}/overview`. `total` and the zero-filled `by_type` breakdown
 * describe the whole filtered scope and are never bounded by `limit`; only
 * `publishes` is a bounded newest-first page with a deterministic
 * `(published_at, asset_id)` tie-break. The buckets use the same canonical
 * `AssetType` literal and `AssetTypeCount` type as `/assets/stats`.
 *
 * `lib/workspacePublishes` reproduces that composition from the shared mock seeds
 * — reusing the single-publication overview helper as `/publishes/{id}/overview`
 * and the publish-feed receipt parser as `/publishes` — so mock mode stays at
 * parity with the live `/workspace/publishes` endpoint and the parity guard can
 * drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { ASSET_TYPES } from "./assetStats";
import { derivePublishFeed } from "./publishFeed";
import { derivePublishOverview } from "./publishOverview";
import type {
  Asset,
  AssetType,
  AssetTypeCount,
  Project,
  WorkspacePublishBoard,
  WorkspacePublishRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/publishes` endpoint. */
export interface WorkspacePublishBoardOptions {
  readonly type?: AssetType;
  readonly projectId?: string;
  readonly limit?: number;
}

export const DEFAULT_WORKSPACE_PUBLISH_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's canonical `type` filter, optional-UUID `project_id` and
 * `limit` bounds (ge=1, le=100) so mock and live fail identically with the shared
 * normalized 422 envelope. An unknown project id is a 404 checked by the fetch
 * layer.
 */
export function validateWorkspacePublishBoardArgs(
  options: WorkspacePublishBoardOptions = {},
): void {
  const { type, projectId, limit } = options;
  if (type !== undefined && !ASSET_TYPES.includes(type)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid asset type.",
      details: [{ field: "type", message: "type must be a valid asset type" }],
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
  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Publish board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: project the canonical
 * publish feed (so receipt parsing, soft-delete exclusion, ordering and project
 * joins cannot drift from `/publishes`), apply the optional type scope, count the
 * whole filtered scope into zero-filled canonical asset-type buckets, then compose
 * bounded rows from the canonical single-publication overview derivation (with an
 * empty sibling page, since that is not part of a board row). Empty stores yield a
 * zero-filled board with an empty page (never an error).
 */
export function deriveWorkspacePublishBoard(
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: WorkspacePublishBoardOptions = {},
): WorkspacePublishBoard {
  const { type, projectId, limit = DEFAULT_WORKSPACE_PUBLISH_BOARD_LIMIT } = options;

  const feed = derivePublishFeed(assets, projects, now, {
    ...(projectId !== undefined ? { projectId } : {}),
    limit: Number.MAX_SAFE_INTEGER,
  });
  const items = (feed.items ?? []).filter(
    (item) => type === undefined || item.asset_type === type,
  );

  const typeCounts = new Map<AssetType, number>();
  for (const current of ASSET_TYPES) typeCounts.set(current, 0);
  for (const item of items) {
    typeCounts.set(item.asset_type, (typeCounts.get(item.asset_type) ?? 0) + 1);
  }

  const publishes: WorkspacePublishRow[] = items.slice(0, limit).map((item) => {
    const overview = derivePublishOverview(
      item.asset_id,
      { assets, projects, now },
      { recentLimit: 0 },
    );
    return {
      asset_id: overview.asset_id,
      asset_name: overview.asset_name,
      asset_type: overview.asset_type,
      project_id: overview.project_id,
      project_name: overview.project_name,
      version: overview.version,
      size_bytes: overview.size_bytes,
      published_at: overview.published_at,
      counts: overview.counts,
    };
  });

  const byType: AssetTypeCount[] = ASSET_TYPES.map((current) => ({
    type: current,
    count: typeCounts.get(current) ?? 0,
  }));

  return {
    publishes,
    total: items.length,
    by_type: byType,
    generated_at: now,
  };
}

/** Query-string values for the live `/workspace/publishes` request. */
export function workspacePublishBoardQueryParams(
  options: WorkspacePublishBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    type: options.type,
    project_id: options.projectId,
    limit: options.limit,
  };
}

/**
 * Authoritative workspace asset-board derivation + query helpers (C588
 * follow-up).
 *
 * The backend (`WorkspaceAssetsRepository`) keeps no second index: it pages over
 * the authoritative asset store and composes every row from the canonical
 * `AssetOverviewRepository.overview` derivation, so the board cannot drift from
 * the single-asset endpoint. `total` and the zero-filled type/status breakdowns
 * describe the whole filtered scope and are never bounded by `limit`; only
 * `assets` is a bounded newest-first page with a deterministic
 * `(created_at, id)` tie-break. Soft-deleted assets are excluded throughout.
 *
 * `lib/workspaceAssets` reproduces that composition from the shared mock seeds
 * — reusing the same asset-overview helper and the canonical asset type/status
 * literals as `/assets/stats` — so mock mode stays at parity with the live
 * `/workspace/assets` endpoint and the parity guard can drive both transports
 * over identical fixtures.
 */

import { ApiError } from "../api/client";
import { ASSET_STATUSES, ASSET_TYPES } from "./assetStats";
import { deriveAssetOverview } from "./assetOverview";
import type { AssetRelationshipRecord } from "./lineageStats";
import type { AssetVersionFeedRecord } from "./versionFeed";
import type {
  Asset,
  AssetStatus,
  AssetStatusCount,
  AssetType,
  AssetTypeCount,
  Comment,
  Project,
  WorkspaceAssetBoard,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/assets` endpoint. */
export interface WorkspaceAssetBoardOptions {
  readonly type?: AssetType;
  readonly status?: AssetStatus;
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceAssetBoardSeeds {
  readonly projects: readonly Project[];
  readonly assets: readonly Asset[];
  readonly assetVersions: readonly AssetVersionFeedRecord[];
  readonly relationships: readonly AssetRelationshipRecord[];
  readonly comments: readonly Comment[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_ASSET_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's literal filters, optional-UUID `project_id` and `limit`
 * bounds (ge=1, le=100) so mock and live fail identically with the shared
 * normalized 422 envelope. An unknown project id is a 404 checked by the fetch
 * layer.
 */
export function validateWorkspaceAssetBoardArgs(
  options: WorkspaceAssetBoardOptions = {},
): void {
  const { type, status, projectId, limit } = options;
  if (type !== undefined && !ASSET_TYPES.includes(type)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid asset type.",
      details: [{ field: "type", message: "type must be a valid asset type" }],
    });
  }
  if (status !== undefined && !ASSET_STATUSES.includes(status)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid asset status.",
      details: [{ field: "status", message: "status must be a valid asset status" }],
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
      message: "Asset board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: exclude soft-deleted
 * assets, apply the optional project/type/status scopes, reverse sort by
 * `(created_at, id)`, count the whole filtered scope before the page, then
 * compose bounded rows from the canonical single-asset overview derivation
 * (without its recent-version page). Empty stores yield a zero-filled board
 * with an empty page (never an error).
 */
export function deriveWorkspaceAssetBoard(
  seeds: WorkspaceAssetBoardSeeds,
  options: WorkspaceAssetBoardOptions = {},
): WorkspaceAssetBoard {
  const { type, status, projectId, limit = DEFAULT_WORKSPACE_ASSET_BOARD_LIMIT } = options;
  const live = seeds.assets
    .filter(
      (asset) =>
        (asset.status ?? "ready") !== "deleted" &&
        (projectId === undefined || asset.project_id === projectId) &&
        (type === undefined || asset.type === type) &&
        (status === undefined || (asset.status ?? "ready") === status),
    )
    .sort(
      (a, b) =>
        b.created_at.localeCompare(a.created_at) || String(b.id).localeCompare(String(a.id)),
    );

  const typeCounts = new Map<string, number>();
  const statusCounts = new Map<string, number>();
  for (const asset of live) {
    typeCounts.set(asset.type, (typeCounts.get(asset.type) ?? 0) + 1);
    const current = asset.status ?? "ready";
    statusCounts.set(current, (statusCounts.get(current) ?? 0) + 1);
  }

  const overviewSeeds = {
    projects: seeds.projects,
    assets: seeds.assets,
    assetVersions: seeds.assetVersions,
    relationships: seeds.relationships,
    comments: seeds.comments,
    now: seeds.now,
  };
  const assets = live.slice(0, limit).map((asset) => {
    const overview = deriveAssetOverview(asset.id, overviewSeeds, { recentLimit: 0 });
    return {
      asset_id: overview.asset_id,
      asset_name: overview.asset_name,
      asset_type: overview.asset_type,
      status: overview.status,
      version: overview.version,
      project_id: overview.project_id,
      project_name: overview.project_name,
      created_at: overview.created_at,
      published: overview.published,
      counts: overview.counts,
    };
  });

  const byType: AssetTypeCount[] = ASSET_TYPES.map((current) => ({
    type: current,
    count: typeCounts.get(current) ?? 0,
  }));
  const byStatus: AssetStatusCount[] = ASSET_STATUSES.map((current) => ({
    status: current,
    count: statusCounts.get(current) ?? 0,
  }));

  return {
    assets,
    total: live.length,
    by_type: byType,
    by_status: byStatus,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/assets` request. */
export function workspaceAssetBoardQueryParams(
  options: WorkspaceAssetBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    type: options.type,
    status: options.status,
    project_id: options.projectId,
    limit: options.limit,
  };
}

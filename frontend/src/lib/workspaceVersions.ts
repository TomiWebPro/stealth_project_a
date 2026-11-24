/**
 * Authoritative workspace version-board derivation + query helpers (C616 follow-up).
 *
 * The backend (`WorkspaceVersionsRepository`) keeps no second index: it pages over
 * the authoritative `ASSET_VERSIONS` store and composes every row from the
 * canonical `VersionOverviewRepository.overview` derivation, so the board cannot
 * drift from `/assets/{asset_id}/versions/{version}/overview`. A version record
 * carries no project or lifecycle status of its own, so it is attributed to its
 * asset: records of soft-deleted or unknown assets are excluded (matching
 * `/versions/feed` and `/versions/stats`), and project display names are joined
 * from the authoritative project store with a stable fallback. Ordering is by
 * descending `(created_at, asset_id, version)` so the wire shape is byte-for-byte
 * identical across storage adapters.
 *
 * `total` and the ascending `by_version` breakdown describe the whole filtered
 * scope and are never bounded by `limit`; only `versions` is a bounded page. The
 * buckets use the same canonical `VersionNumberCount` wire shape as
 * `/versions/stats`.
 *
 * `lib/workspaceVersions` reproduces that composition from the shared mock seeds
 * — reusing the single-version overview helper as
 * `/assets/{id}/versions/{version}/overview` — so mock mode stays at parity with
 * live `/workspace/versions` and the parity guard can drive both transports over
 * identical fixtures.
 */

import { ApiError } from "../api/client";
import type { AssetVersionFeedRecord } from "./versionFeed";
import { deriveVersionOverview } from "./versionOverview";
import type {
  Asset,
  Project,
  VersionNumberCount,
  WorkspaceVersionBoard,
  WorkspaceVersionRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/versions` endpoint. */
export interface WorkspaceVersionBoardOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceVersionBoardSeeds {
  readonly versions: readonly AssetVersionFeedRecord[];
  readonly assets: readonly Asset[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_VERSION_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and `limit` bounds (ge=1, le=100)
 * so mock and live fail identically with the shared normalized 422 envelope. An
 * unknown project id is a 404 checked by the fetch layer.
 */
export function validateWorkspaceVersionBoardArgs(
  options: WorkspaceVersionBoardOptions = {},
): void {
  const { projectId, limit } = options;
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
      message: "Version board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: attribute each version
 * to its live asset (skipping soft-deleted/orphan records), optionally scope to one
 * project, count the whole filtered scope into ascending `by_version` buckets,
 * then compose a bounded newest-first page from the canonical single-version
 * overview derivation (with an empty sibling page, since that is not part of a
 * board row). An empty store yields a zero-filled board with an empty page (never
 * an error).
 */
export function deriveWorkspaceVersions(
  versions: readonly AssetVersionFeedRecord[],
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: WorkspaceVersionBoardOptions = {},
): WorkspaceVersionBoard {
  const { projectId, limit = DEFAULT_WORKSPACE_VERSION_BOARD_LIMIT } = options;

  const liveAssets = new Map<string, Asset>();
  for (const asset of assets) {
    if ((asset.status ?? "ready") === "deleted") continue;
    liveAssets.set(asset.id, asset);
  }

  const candidates = versions.filter((version) => {
    const asset = liveAssets.get(version.asset_id);
    if (asset === undefined) return false; // orphan / soft-deleted asset
    return projectId === undefined || asset.project_id === projectId;
  });

  candidates.sort(
    (a, b) =>
      b.created_at.localeCompare(a.created_at) ||
      b.asset_id.localeCompare(a.asset_id) ||
      b.version - a.version,
  );

  const versionCounts = new Map<number, number>();
  for (const version of candidates) {
    versionCounts.set(version.version, (versionCounts.get(version.version) ?? 0) + 1);
  }

  const seeds = { assets, projects, assetVersions: versions, now };
  const boardVersions: WorkspaceVersionRow[] = candidates.slice(0, limit).map((version) => {
    const overview = deriveVersionOverview(version.asset_id, version.version, seeds, {
      recentLimit: 0,
    });
    return {
      asset_id: overview.asset_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      asset_name: overview.asset_name,
      asset_type: overview.asset_type,
      version: overview.version,
      created_by: overview.created_by,
      created_at: overview.created_at,
      is_latest: overview.is_latest,
      counts: overview.counts,
    };
  });

  const byVersion: VersionNumberCount[] = [...versionCounts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([version, count]) => ({ version, count }));

  return {
    versions: boardVersions,
    total: candidates.length,
    by_version: byVersion,
    generated_at: now,
  };
}

/** Query-string values for the live `/workspace/versions` request. */
export function workspaceVersionBoardQueryParams(
  options: WorkspaceVersionBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    project_id: options.projectId,
    limit: options.limit,
  };
}

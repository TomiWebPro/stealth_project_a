/**
 * Authoritative workspace lineage-board derivation + query helpers (C619 follow-up).
 *
 * The backend (`WorkspaceLineageRepository`) keeps no second index: it pages over
 * the authoritative `ASSET_RELATIONSHIPS` store and composes every row from the
 * canonical `LineageOverviewRepository.overview` derivation, so the board cannot
 * drift from `/lineage/{relationship_id}/overview`. A relationship is attributed
 * to the project of its live source asset; links from soft-deleted or unknown
 * sources are excluded (matching `/lineage/feed` and `/lineage/stats`). Records are
 * ordered by descending `(created_at, id)` for a deterministic newest-first page
 * across both storage adapters.
 *
 * `total` and the zero-filled `by_type` breakdown describe the whole filtered
 * scope and are never bounded by `limit`; only `relationships` is a bounded page.
 * The buckets use the same canonical `LineageTypeCount` wire shape as
 * `/lineage/stats`. The optional `project_id` filter and `limit` bound are
 * validated so mock and live fail identically with the shared 422 envelope; an
 * unknown project is a 404 checked by the fetch layer.
 *
 * `lib/workspaceLineage` reproduces that composition from the shared mock seeds
 * so mock mode stays at parity with live `/workspace/lineage` and the parity guard
 * can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import type { AssetRelationshipRecord } from "./lineageStats";
import { LINEAGE_RELATIONSHIP_TYPES } from "./lineageStats";
import { deriveLineageOverview } from "./lineageOverview";
import type { Asset, LineageTypeCount, Project, WorkspaceLineageBoard, WorkspaceLineageRow } from "./types";

/** Optional filters mirrored from the authoritative `/workspace/lineage` endpoint. */
export interface WorkspaceLineageBoardOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceLineageBoardSeeds {
  readonly relationships: readonly AssetRelationshipRecord[];
  readonly assets: readonly Asset[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_LINEAGE_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and `limit` bounds (ge=1, le=100)
 * so mock and live fail identically with the shared normalized 422 envelope. An
 * unknown project id is a 404 checked by the fetch layer.
 */
export function validateWorkspaceLineageBoardArgs(
  options: WorkspaceLineageBoardOptions = {},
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
      message: "Lineage board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: attribute each link to
 * its live source asset (skipping soft-deleted/unknown sources), optionally scope
 * to one project, count the whole filtered scope into zero-filled `by_type`
 * buckets, then compose a bounded newest-first page from the canonical
 * single-relationship overview derivation (with an empty sibling page, since that
 * is not part of a board row). An empty store yields a zero-filled board with an
 * empty page (never an error).
 */
export function deriveWorkspaceLineageBoard(
  seeds: WorkspaceLineageBoardSeeds,
  options: WorkspaceLineageBoardOptions = {},
): WorkspaceLineageBoard {
  const { projectId, limit = DEFAULT_WORKSPACE_LINEAGE_BOARD_LIMIT } = options;

  const liveAssets = new Map<string, Asset>();
  for (const asset of seeds.assets) {
    if ((asset.status ?? "ready") === "deleted") continue;
    liveAssets.set(asset.id, asset);
  }

  const candidates = seeds.relationships.filter((rel) => {
    const source = liveAssets.get(rel.from_asset_id);
    return source !== undefined && (projectId === undefined || source.project_id === projectId);
  });
  candidates.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));

  const typeCounts = new Map<string, number>();
  for (const rel of candidates) {
    typeCounts.set(rel.type, (typeCounts.get(rel.type) ?? 0) + 1);
  }

  const overviewSeeds = {
    relationships: seeds.relationships,
    assets: seeds.assets,
    projects: seeds.projects,
    now: seeds.now,
  };
  const rows: WorkspaceLineageRow[] = candidates.slice(0, limit).map((rel) => {
    const overview = deriveLineageOverview(rel.id, overviewSeeds, { recentLimit: 0 });
    return {
      id: overview.id,
      from_asset_id: overview.from_asset_id,
      to_asset_id: overview.to_asset_id,
      from_asset_name: overview.from_asset_name,
      to_asset_name: overview.to_asset_name,
      from_asset_type: overview.from_asset_type,
      to_asset_type: overview.to_asset_type,
      project_id: overview.project_id,
      project_name: overview.project_name,
      type: overview.type,
      created_at: overview.created_at,
      counts: overview.counts,
    };
  });

  const byType: LineageTypeCount[] = LINEAGE_RELATIONSHIP_TYPES.map((type) => ({
    type,
    count: typeCounts.get(type) ?? 0,
  }));

  return {
    relationships: rows,
    total: candidates.length,
    by_type: byType,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/lineage` request. */
export function workspaceLineageBoardQueryParams(
  options: WorkspaceLineageBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    project_id: options.projectId,
    limit: options.limit,
  };
}

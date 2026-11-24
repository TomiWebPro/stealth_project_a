/**
 * Authoritative workspace operation-board derivation + query helpers (C663
 * follow-up).
 *
 * The backend (`WorkspaceOperationsRepository`) keeps no second index: it pages
 * over the same authoritative operation feed that backs `/operations/feed` and
 * composes every row from the canonical `OperationOverviewRepository.overview`
 * derivation, so the board cannot drift from
 * `/operations/{operation_id}/overview`. The zero-filled
 * `by_output_type`/`by_input_type` breakdowns reuse
 * `OperationStatsRepository.stats` (backing `/operations/stats`) so they agree
 * with that snapshot for the same optional `streaming`/`provider_id` scope.
 * All reads are fresh on every call.
 *
 * The catalog has no registration timestamp, so rows follow the feed's
 * deterministic ascending `(title, operation_id)` order. An optional
 * `streaming`/`provider_id` filter narrows rows, `total` and both breakdowns
 * together; `total` and the breakdowns are never bounded by `limit` — only
 * `operations` is a bounded page.
 *
 * `lib/workspaceOperations` reproduces that composition from the shared mock
 * seeds — reusing the canonical operation-feed, single-operation-overview and
 * operation-stats helpers — so mock mode stays at parity with live
 * `/workspace/operations` and the parity guard can drive both transports over
 * identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveOperationFeed } from "./operationFeed";
import { deriveOperationOverview } from "./operationOverview";
import { deriveOperationStats } from "./operationStats";
import type {
  OperationCatalog,
  Provider,
  WorkspaceOperationBoard,
  WorkspaceOperationRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/operations` endpoint. */
export interface WorkspaceOperationsBoardOptions {
  readonly streaming?: boolean;
  readonly providerId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceOperationsBoardSeeds {
  /** Static versioned operation catalog the canonical overview derives from. */
  readonly catalog: OperationCatalog;
  /** Authoritative provider store that advertises catalog operations. */
  readonly providers: readonly Provider[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_OPERATIONS_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;

/**
 * Mirror the router's optional boolean `streaming`, string `provider_id` and
 * `limit` bounds (ge=1, le=100) so mock and live fail identically with the
 * shared normalized 422 envelope.
 */
export function validateWorkspaceOperationsBoardArgs(
  options: WorkspaceOperationsBoardOptions = {},
): void {
  if (options.streaming !== undefined && typeof options.streaming !== "boolean") {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid streaming filter.",
      details: [{ field: "streaming", message: "streaming must be a boolean" }],
    });
  }
  if (options.providerId !== undefined && typeof options.providerId !== "string") {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid provider id.",
      details: [{ field: "provider_id", message: "provider_id must be a string" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Operation board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * operation feed over the authoritative catalog (unbounded here, so `total` is
 * the whole filtered scope), count the whole filtered scope into the canonical
 * operation-stats asset-type breakdowns, then compose a bounded page where each
 * row reuses the canonical single-operation overview derivation. An empty
 * scope yields a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceOperations(
  seeds: WorkspaceOperationsBoardSeeds,
  options: WorkspaceOperationsBoardOptions = {},
): WorkspaceOperationBoard {
  const { streaming, providerId, limit = DEFAULT_WORKSPACE_OPERATIONS_BOARD_LIMIT } = options;
  const operations = seeds.catalog.operations ?? [];
  const feedOptions = {
    ...(streaming !== undefined ? { streaming } : {}),
    ...(providerId !== undefined ? { provider_id: providerId } : {}),
    limit: Number.MAX_SAFE_INTEGER,
  };
  const statsOptions = {
    ...(streaming !== undefined ? { streaming } : {}),
    ...(providerId !== undefined ? { provider_id: providerId } : {}),
  };

  const feed = deriveOperationFeed(operations, seeds.now, feedOptions);
  const items = feed.items ?? [];
  const stats = deriveOperationStats(operations, seeds.now, statsOptions);

  const rows: WorkspaceOperationRow[] = items.slice(0, limit).map((item) => {
    const overview = deriveOperationOverview(item.operation_id, seeds.providers, seeds.catalog, seeds.now);
    return {
      operation_id: overview.operation_id,
      title: overview.title,
      description: overview.description,
      schema_version: overview.schema_version,
      input_types: overview.input_types,
      output_types: overview.output_types,
      setting_keys: overview.setting_keys,
      streaming: overview.streaming,
      provider_ids: overview.provider_ids,
      provider_bindings: overview.provider_bindings,
      counts: overview.counts,
    };
  });

  return {
    operations: rows,
    total: feed.total,
    by_output_type: stats.by_output_type,
    by_input_type: stats.by_input_type,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/operations` request. */
export function workspaceOperationsBoardQueryParams(
  options: WorkspaceOperationsBoardOptions = {},
): Record<string, string | number | boolean | undefined> {
  return { streaming: options.streaming, provider_id: options.providerId, limit: options.limit };
}

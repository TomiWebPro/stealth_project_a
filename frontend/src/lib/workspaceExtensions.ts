/**
 * Authoritative workspace extension-board derivation + query helpers (C641
 * follow-up).
 *
 * The backend (`WorkspaceExtensionsRepository`) keeps no second index: it pages
 * over the same authoritative extension feed that backs `/extensions/feed` and
 * `/extensions/stats`, and composes every row from the canonical
 * `ExtensionOverviewRepository.overview` derivation, so the board cannot drift
 * from `/extensions/{extension_id}/overview`. The zero-filled status/type
 * breakdowns use the same canonical `ExtensionStatus`/`ExtensionType` literals
 * and `ExtensionStatusCount`/`ExtensionTypeCount` wire shapes as
 * `/extensions/stats`. Every read is fresh on every call.
 *
 * Extensions arrive newest-first with a deterministic `(installed_at,
 * extension_id)` tie-break from the authoritative feed (installations without a
 * recorded install time are skipped). Optional `type`/`status` filters narrow
 * the scope; `total` and the zero-filled `by_status`/`by_type` breakdowns
 * describe the whole filtered scope and are never bounded by `limit` — only
 * `extensions` is a bounded page.
 *
 * `lib/workspaceExtensions` reproduces that composition from the shared mock
 * seeds — reusing the canonical extension-feed and single-extension-overview
 * helpers — so mock mode stays at parity with live `/workspace/extensions` and
 * the parity guard can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveExtensionFeed } from "./extensionFeed";
import { deriveExtensionOverview } from "./extensionOverview";
import { EXTENSION_STATUSES, EXTENSION_TYPES } from "./extensionStats";
import type {
  Extension,
  ExtensionStatus,
  ExtensionStatusCount,
  ExtensionType,
  ExtensionTypeCount,
  WorkspaceExtensionBoard,
  WorkspaceExtensionRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/extensions` endpoint. */
export interface WorkspaceExtensionsBoardOptions {
  readonly type?: ExtensionType;
  readonly status?: ExtensionStatus;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceExtensionsBoardSeeds {
  readonly extensions: readonly Extension[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_EXTENSIONS_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;

/**
 * Mirror the router's optional enum `type`/`status` and `limit` bounds (ge=1,
 * le=100) so mock and live fail identically with the shared normalized 422
 * envelope.
 */
export function validateWorkspaceExtensionsBoardArgs(
  options: WorkspaceExtensionsBoardOptions = {},
): void {
  if (options.type !== undefined && !EXTENSION_TYPES.includes(options.type)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid extension type.",
      details: [
        { field: "type", message: "type must be one of capability, ui, provider, runtime, bundle" },
      ],
    });
  }
  if (options.status !== undefined && !EXTENSION_STATUSES.includes(options.status)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid extension status.",
      details: [
        {
          field: "status",
          message: "status must be one of installed, enabled, disabled, update_available",
        },
      ],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Extension board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * newest-first extension feed over the authoritative store (unbounded here),
 * apply the optional type/status filters, count the whole filtered scope into
 * zero-filled `by_status`/`by_type` buckets, then compose a bounded page where
 * each row reuses the canonical single-extension overview derivation. An empty
 * scope yields a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceExtensions(
  seeds: WorkspaceExtensionsBoardSeeds,
  options: WorkspaceExtensionsBoardOptions = {},
): WorkspaceExtensionBoard {
  const { type, status, limit = DEFAULT_WORKSPACE_EXTENSIONS_BOARD_LIMIT } = options;

  const feed = deriveExtensionFeed(seeds.extensions, seeds.now, {
    ...(type !== undefined ? { type } : {}),
    ...(status !== undefined ? { status } : {}),
    limit: Number.MAX_SAFE_INTEGER,
  });
  const items = feed.items ?? [];

  const statusCounts = new Map<string, number>();
  const typeCounts = new Map<string, number>();
  for (const item of items) {
    statusCounts.set(item.status, (statusCounts.get(item.status) ?? 0) + 1);
    typeCounts.set(item.type, (typeCounts.get(item.type) ?? 0) + 1);
  }
  const byStatus: ExtensionStatusCount[] = EXTENSION_STATUSES.map((current) => ({
    status: current,
    count: statusCounts.get(current) ?? 0,
  }));
  const byType: ExtensionTypeCount[] = EXTENSION_TYPES.map((current) => ({
    type: current,
    count: typeCounts.get(current) ?? 0,
  }));

  const extensions: WorkspaceExtensionRow[] = items.slice(0, limit).map((item) => {
    const overview = deriveExtensionOverview(item.extension_id, seeds.extensions, seeds.now);
    return {
      extension_id: overview.extension_id,
      manifest_id: overview.manifest_id,
      name: overview.name,
      version: overview.version,
      publisher: overview.publisher,
      type: overview.type,
      status: overview.status,
      signed: overview.signed,
      verified: overview.verified,
      installed_at: item.installed_at,
      counts: overview.counts,
    };
  });

  return {
    extensions,
    total: items.length,
    by_status: byStatus,
    by_type: byType,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/extensions` request. */
export function workspaceExtensionsBoardQueryParams(
  options: WorkspaceExtensionsBoardOptions = {},
): Record<string, string | number | undefined> {
  return { type: options.type, status: options.status, limit: options.limit };
}

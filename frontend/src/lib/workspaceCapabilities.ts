/**
 * Authoritative workspace capability-board derivation + query helpers (C652
 * follow-up to the backend `GET /workspace/capabilities` board).
 *
 * The backend (`WorkspaceCapabilitiesRepository`) keeps no second index: it pages
 * over the same authoritative capability feed that backs `/capabilities/feed` and
 * composes every row from the canonical `CapabilityOverviewRepository.overview`
 * derivation, so a board row cannot drift from
 * `/capabilities/{operation_id}/overview`. The zero-filled `by_status`/
 * `by_location` breakdowns are taken verbatim from the canonical capability
 * stats derivation (`/capabilities/stats`) for the same optional filters.
 * Every read is fresh on every call.
 *
 * Rows follow the feed's deterministic ascending `operation_id` order. The
 * optional `location`/`status` filters narrow ONLY the breakdowns; the capability
 * list, each row's provider ids/counts and the whole-scope `total` stay
 * unfiltered so they agree with `/capabilities/feed` and the single-capability
 * overview (the same precedent as `org_id` narrowing only `by_role` on the
 * workspace user board). `total` and the breakdowns are never bounded by
 * `limit` — only `capabilities` is a bounded page.
 *
 * The backend models (`WorkspaceCapabilityRow` / `WorkspaceCapabilityBoard`) are
 * published schemas mirrored in `src/types/workspaceCapabilities.ts`; they are
 * declared here (in `lib`, not `types`) with the exact wire field names so this
 * transport stays self-contained and follows the router-local wire-shape
 * precedent used by `lib/exports`. Screens can adopt the canonical mirrored
 * types when they render the board; the shapes are structurally identical.
 */

import { ApiError } from "../api/client";
import { deriveCapabilityFeed } from "./capabilityFeed";
import { deriveCapabilityOverview } from "./capabilityOverview";
import { deriveCapabilityStats } from "./capabilityStats";
import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "./providerStats";
import type {
  CapabilityOverviewCounts,
  OperationCatalog,
  Provider,
  ProviderLocation,
  ProviderLocationCount,
  ProviderStatus,
  ProviderStatusCount,
  Timestamp,
} from "./types";

/** One capability in the workspace board, derived from authoritative stores. */
export interface WorkspaceCapabilityRow {
  operation_id: string;
  in_catalog: boolean;
  catalog_title?: string | null;
  catalog_version?: string | null;
  provider_ids?: string[];
  counts: CapabilityOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-capability snapshots. */
export interface WorkspaceCapabilityBoard {
  capabilities?: WorkspaceCapabilityRow[];
  total: number;
  by_status?: ProviderStatusCount[];
  by_location?: ProviderLocationCount[];
  generated_at: Timestamp;
}

/** Optional filters mirrored from the authoritative `/workspace/capabilities` endpoint. */
export interface WorkspaceCapabilityBoardOptions {
  readonly location?: ProviderLocation;
  readonly status?: ProviderStatus;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceCapabilityBoardSeeds {
  readonly providers: readonly Provider[];
  readonly catalog: OperationCatalog;
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_CAPABILITY_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;

/**
 * Mirror the router's optional enum `location`/`status` and `limit` bounds (ge=1,
 * le=100) so mock and live fail identically with the shared normalized 422
 * envelope.
 */
export function validateWorkspaceCapabilityBoardArgs(
  options: WorkspaceCapabilityBoardOptions = {},
): void {
  if (options.location !== undefined && !PROVIDER_LOCATIONS.includes(options.location)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid provider location.",
      details: [
        { field: "location", message: "location must be one of local, studio, cloud" },
      ],
    });
  }
  if (options.status !== undefined && !PROVIDER_STATUSES.includes(options.status)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid provider status.",
      details: [
        { field: "status", message: "status must be one of available, unavailable, degraded" },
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
      message: "Capability board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: page the unfiltered,
 * unbounded canonical capability feed (ascending `operation_id`), compose each
 * row from the canonical single-capability overview, and take the filtered
 * zero-filled status/location breakdowns verbatim from the canonical capability
 * stats derivation. An empty catalog + provider set yields a zero-filled board
 * with an empty page (never an error).
 */
export function deriveWorkspaceCapabilities(
  seeds: WorkspaceCapabilityBoardSeeds,
  options: WorkspaceCapabilityBoardOptions = {},
): WorkspaceCapabilityBoard {
  const { location, status, limit = DEFAULT_WORKSPACE_CAPABILITY_BOARD_LIMIT } = options;

  // The rows and total are deliberately unfiltered/unbounded: they must agree
  // with /capabilities/feed and /capabilities/{operation_id}/overview.
  const feed = deriveCapabilityFeed(seeds.providers, seeds.catalog, seeds.now, {
    limit: Number.MAX_SAFE_INTEGER,
  });
  // Only the breakdowns honour the optional location/status filters.
  const stats = deriveCapabilityStats(seeds.providers, seeds.catalog, seeds.now, {
    ...(location !== undefined ? { location } : {}),
    ...(status !== undefined ? { status } : {}),
  });

  const capabilities: WorkspaceCapabilityRow[] = (feed.items ?? []).slice(0, limit).map((item) => {
    const overview = deriveCapabilityOverview(
      item.operation_id,
      seeds.providers,
      seeds.catalog,
      seeds.now,
    );
    return {
      operation_id: overview.operation_id,
      in_catalog: overview.in_catalog,
      catalog_title: overview.catalog_title,
      catalog_version: overview.catalog_version,
      provider_ids: (overview.providers ?? []).map((provider) => provider.provider_id),
      counts: overview.counts,
    };
  });

  return {
    capabilities,
    total: feed.total,
    by_status: stats.by_status,
    by_location: stats.by_location,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/capabilities` request. */
export function workspaceCapabilityBoardQueryParams(
  options: WorkspaceCapabilityBoardOptions = {},
): Record<string, string | number | undefined> {
  return { location: options.location, status: options.status, limit: options.limit };
}

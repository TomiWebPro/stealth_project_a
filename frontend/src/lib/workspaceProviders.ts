/**
 * Authoritative workspace provider-board derivation + query helpers (C643
 * follow-up).
 *
 * The backend (`WorkspaceProvidersRepository`) keeps no second index: it pages
 * over the same authoritative provider feed that backs `/providers/feed` and
 * `/providers/stats`, and composes every row from the canonical
 * `ProviderOverviewRepository.overview` derivation, so the board cannot drift
 * from `/providers/{provider_id}/overview`. The zero-filled status/location
 * breakdowns use the same canonical `ProviderStatus`/`ProviderLocation`
 * literals and `ProviderStatusCount`/`ProviderLocationCount` wire shapes as
 * `/providers/stats`. Every read is fresh on every call.
 *
 * The provider registry is static and has no registration timestamp, so rows
 * follow the feed's deterministic ascending `(name, provider_id)` order.
 * Optional `location`/`status` filters narrow the scope; `total` and the
 * zero-filled `by_status`/`by_location` breakdowns describe the whole filtered
 * scope and are never bounded by `limit` — only `providers` is a bounded page.
 *
 * `lib/workspaceProviders` reproduces that composition from the shared mock
 * seeds — reusing the canonical provider-feed and single-provider-overview
 * helpers — so mock mode stays at parity with live `/workspace/providers` and
 * the parity guard can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveProviderFeed } from "./providerFeed";
import { deriveProviderOverview } from "./providerOverview";
import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "./providerStats";
import type {
  OperationCatalog,
  Provider,
  ProviderLocation,
  ProviderLocationCount,
  ProviderStatus,
  ProviderStatusCount,
  WorkspaceProviderBoard,
  WorkspaceProviderRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/providers` endpoint. */
export interface WorkspaceProvidersBoardOptions {
  readonly location?: ProviderLocation;
  readonly status?: ProviderStatus;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceProvidersBoardSeeds {
  readonly providers: readonly Provider[];
  /** Static versioned operation catalog the canonical overview binds against. */
  readonly catalog: OperationCatalog;
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_PROVIDERS_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;

/**
 * Mirror the router's optional enum `location`/`status` and `limit` bounds (ge=1,
 * le=100) so mock and live fail identically with the shared normalized 422
 * envelope.
 */
export function validateWorkspaceProvidersBoardArgs(
  options: WorkspaceProvidersBoardOptions = {},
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
      message: "Provider board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * provider feed over the authoritative store (unbounded here), apply the optional
 * location/status filters, count the whole filtered scope into zero-filled
 * `by_status`/`by_location` buckets, then compose a bounded page where each row
 * reuses the canonical single-provider overview derivation. An empty scope
 * yields a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceProviders(
  seeds: WorkspaceProvidersBoardSeeds,
  options: WorkspaceProvidersBoardOptions = {},
): WorkspaceProviderBoard {
  const { location, status, limit = DEFAULT_WORKSPACE_PROVIDERS_BOARD_LIMIT } = options;

  const feed = deriveProviderFeed(seeds.providers, seeds.now, {
    ...(location !== undefined ? { location } : {}),
    ...(status !== undefined ? { status } : {}),
    limit: Number.MAX_SAFE_INTEGER,
  });
  const items = feed.items ?? [];

  const statusCounts = new Map<string, number>();
  const locationCounts = new Map<string, number>();
  for (const item of items) {
    statusCounts.set(item.status, (statusCounts.get(item.status) ?? 0) + 1);
    locationCounts.set(item.location, (locationCounts.get(item.location) ?? 0) + 1);
  }
  const byStatus: ProviderStatusCount[] = PROVIDER_STATUSES.map((current) => ({
    status: current,
    count: statusCounts.get(current) ?? 0,
  }));
  const byLocation: ProviderLocationCount[] = PROVIDER_LOCATIONS.map((current) => ({
    location: current,
    count: locationCounts.get(current) ?? 0,
  }));

  const providers: WorkspaceProviderRow[] = items.slice(0, limit).map((item) => {
    const overview = deriveProviderOverview(item.provider_id, seeds.providers, seeds.catalog, seeds.now);
    return {
      provider_id: overview.provider_id,
      name: overview.name,
      location: overview.location,
      status: overview.status,
      operation_ids: overview.operation_ids,
      counts: overview.counts,
    };
  });

  return {
    providers,
    total: items.length,
    by_status: byStatus,
    by_location: byLocation,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/providers` request. */
export function workspaceProvidersBoardQueryParams(
  options: WorkspaceProvidersBoardOptions = {},
): Record<string, string | number | undefined> {
  return { location: options.location, status: options.status, limit: options.limit };
}

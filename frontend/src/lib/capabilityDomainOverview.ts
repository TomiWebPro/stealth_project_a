/**
 * Authoritative capability-domain overview derivation + query helpers (C545
 * follow-up).
 *
 * The backend (`CapabilityDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `CapabilityStatsRepository.stats` (now filter-aware) supplies the whole-scope
 * catalog totals and the zero-filled provider health/location breakdowns, while
 * `CapabilityFeedRepository.feed` supplies the bounded deterministic page of
 * capability rows in ascending `operation_id` order. Both read the same
 * versioned `OPERATION_CATALOG` and provider store that `/capabilities`,
 * `/capabilities/stats` and `/capabilities/feed` read, so removing the router
 * leaves no collection behind.
 *
 * `lib/capabilityDomainOverview` reproduces that derivation by reusing
 * `deriveCapabilityStats`/`deriveCapabilityFeed` over the same seeds, so the
 * stats, feed and overview views cannot disagree in mock mode either and the
 * parity guard can drive both transports over identical data. The `location`/
 * `status` filters narrow both source views identically (catalog capabilities
 * remain when no provider matches) and only `capabilities` is bounded by
 * `limit`; counts and breakdowns always describe the whole filtered scope.
 * Filter validation is delegated to `validateCapabilityFeedArgs` so the two
 * views cannot drift; `limit` uses the overview router's tighter 1..50 range.
 */

import { ApiError } from "../api/client";
import { deriveCapabilityFeed, validateCapabilityFeedArgs } from "./capabilityFeed";
import { deriveCapabilityStats } from "./capabilityStats";
import type { CapabilityStatsOptions } from "./capabilityStats";
import type {
  CapabilityDomainOverview,
  OperationCatalog,
  Provider,
  ProviderLocation,
  ProviderStatus,
} from "./types";

/** Optional filters/page bound mirrored from the authoritative `/capabilities/overview` endpoint. */
export interface CapabilityDomainOverviewOptions {
  readonly location?: ProviderLocation;
  readonly status?: ProviderStatus;
  readonly limit?: number;
}

/** How many capabilities the page includes by default (matches the router). */
export const DEFAULT_CAPABILITY_DOMAIN_OVERVIEW_LIMIT = 5;

/** Upper bound on `limit` from the router's `Query(ge=1, le=50)`. */
const MAX_LIMIT = 50;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope. Filter validation is shared with
 * `/capabilities/feed` so the two views cannot drift; `limit` uses the overview
 * router's tighter 1..50 range.
 */
export function validateCapabilityDomainOverviewArgs(
  options: CapabilityDomainOverviewOptions = {},
): void {
  validateCapabilityFeedArgs({ location: options.location, status: options.status });
  const { limit } = options;
  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Capability overview limit must be between 1 and 50.",
      details: [{ field: "limit", message: "limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the capability dashboard snapshot exactly as the backend repository
 * does: whole-scope catalog totals and zero-filled health/location breakdowns
 * come from the stats projection, while only the `capabilities` page comes from
 * the feed projection (bounded by `limit`, defaulting to 5). Both filters narrow
 * the whole snapshot identically; an empty scope yields zero counts, empty
 * breakdowns and an empty page (never an error).
 */
export function deriveCapabilityDomainOverview(
  providers: readonly Provider[],
  catalog: OperationCatalog,
  now: string,
  options: CapabilityDomainOverviewOptions = {},
): CapabilityDomainOverview {
  const filters: CapabilityStatsOptions = {
    location: options.location,
    status: options.status,
  };
  const stats = deriveCapabilityStats(providers, catalog, now, filters);
  const feed = deriveCapabilityFeed(providers, catalog, now, {
    ...filters,
    limit: options.limit ?? DEFAULT_CAPABILITY_DOMAIN_OVERVIEW_LIMIT,
  });

  return {
    counts: {
      total: stats.total,
      in_catalog: stats.in_catalog,
      provider_only: stats.provider_only,
      advertised: stats.advertised,
      unadvertised: stats.unadvertised,
      schema_aligned: stats.schema_aligned,
      schema_drifted: stats.schema_drifted,
    },
    by_status: stats.by_status,
    by_location: stats.by_location,
    // Whole-scope breakdowns above are never bounded by the capabilities page.
    capabilities: feed.items,
    generated_at: now,
  };
}

/** Query-string values for the live `/capabilities/overview` request. */
export function capabilityDomainOverviewQueryParams(
  options: CapabilityDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { location: options.location, status: options.status, limit: options.limit };
}

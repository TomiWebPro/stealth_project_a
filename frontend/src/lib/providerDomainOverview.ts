/**
 * Authoritative provider-domain overview derivation + query helpers (C517
 * follow-up).
 *
 * The backend (`ProviderDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `ProviderStatsRepository.stats` supplies the whole-scope fleet totals and the
 * zero-filled status/location/operation breakdowns, while
 * `ProviderFeedRepository.feed` supplies the bounded deterministic provider page
 * in ascending `(name, provider_id)` order. Both derive from the same authoritative
 * provider store, so removing this router leaves no collection behind.
 *
 * `lib/providerDomainOverview` reproduces that derivation by reusing
 * `deriveProviderStats`/`deriveProviderFeed` over the same seeds, so the stats,
 * feed and overview views cannot disagree in mock mode either and the parity
 * guard can drive both transports over identical data. Only `providers` is bounded
 * by `limit`; counts and breakdowns always describe the whole filtered scope.
 * Router-style 422 validation is mirrored here; the shared filter validation is
 * delegated to `validateProviderStatsArgs` so the two views cannot drift.
 */

import { ApiError } from "../api/client";
import { deriveProviderFeed } from "./providerFeed";
import { deriveProviderStats, validateProviderStatsArgs } from "./providerStats";
import type {
  Provider,
  ProviderDomainOverview,
  ProviderLocation,
  ProviderStatus,
} from "./types";

/** Optional filters/page bound mirrored from the authoritative `/providers/overview` endpoint. */
export interface ProviderDomainOverviewOptions {
  readonly location?: ProviderLocation;
  readonly status?: ProviderStatus;
  readonly limit?: number;
}

export const DEFAULT_PROVIDER_DOMAIN_OVERVIEW_LIMIT = 5;
const MAX_LIMIT = 50;

/**
 * Mirror the router's optional enum filters and bounded `limit` validation so
 * mock and live fail identically with the shared normalized error envelope.
 * Filter validation is shared with `/providers/stats` so the two views agree.
 */
export function validateProviderDomainOverviewArgs(
  options: ProviderDomainOverviewOptions = {},
): void {
  validateProviderStatsArgs(options);
  const { limit } = options;
  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Provider overview limit must be between 1 and 50.",
      details: [{ field: "limit", message: "limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the provider-fleet dashboard snapshot exactly as the backend repository
 * does: whole-scope totals and the zero-filled breakdowns come from the stats
 * projection, while only the `providers` page comes from the feed projection
 * (bounded by `limit`, defaulting to 5). Both filters narrow the whole snapshot
 * identically; an empty scope yields zero counts, zero-filled breakdowns and an
 * empty provider page (never an error).
 */
export function deriveProviderDomainOverview(
  providers: readonly Provider[],
  now: string,
  options: ProviderDomainOverviewOptions = {},
): ProviderDomainOverview {
  const stats = deriveProviderStats(providers, now, options);
  const feed = deriveProviderFeed(providers, now, {
    location: options.location,
    status: options.status,
    limit: options.limit ?? DEFAULT_PROVIDER_DOMAIN_OVERVIEW_LIMIT,
  });

  return {
    counts: {
      total_providers: stats.total,
      available: stats.available,
      degraded: stats.degraded,
      unavailable: stats.unavailable,
      total_capabilities: stats.total_capabilities,
      unique_operations: stats.unique_operations,
    },
    by_status: stats.by_status,
    by_location: stats.by_location,
    by_operation: stats.by_operation,
    // Whole-scope breakdowns above are never bounded by the providers page.
    providers: feed.items,
    generated_at: now,
  };
}

/** Query-string values for the live `/providers/overview` request. */
export function providerDomainOverviewQueryParams(
  options: ProviderDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { location: options.location, status: options.status, limit: options.limit };
}

/**
 * Authoritative operation-domain overview derivation + query helpers (C537
 * follow-up).
 *
 * The backend (`OperationDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `OperationStatsRepository.stats` supplies the whole-scope catalog totals and
 * the deterministic asset-type breakdowns, while `OperationFeedRepository.feed`
 * supplies the bounded deterministic page of operation cards in ascending
 * `(title, operation_id)` order. Both derive fresh from the same versioned
 * `OPERATION_CATALOG` that `POST /jobs` validates against, so removing this
 * router leaves no collection behind.
 *
 * `lib/operationDomainOverview` reproduces that derivation by reusing
 * `deriveOperationStats`/`deriveOperationFeed` over the same catalog seeds, so
 * the stats, feed and overview views cannot disagree in mock mode either and the
 * parity guard can drive both transports over identical data. Only `operations`
 * is bounded by `limit`; counts and breakdowns always describe the whole
 * filtered scope. Router-style 422 validation is mirrored here; filter
 * validation is delegated to `validateOperationFeedArgs` so the two views
 * cannot drift.
 */

import { ApiError } from "../api/client";
import { deriveOperationFeed, validateOperationFeedArgs } from "./operationFeed";
import { deriveOperationStats } from "./operationStats";
import type { OperationDomainOverview, OperationSpec } from "./types";

/** Optional filters/page bound mirrored from the authoritative `/operations/overview` endpoint. */
export interface OperationDomainOverviewOptions {
  readonly streaming?: boolean;
  readonly provider_id?: string;
  readonly limit?: number;
}

/** How many operations the page includes by default (matches the router). */
export const DEFAULT_OPERATION_DOMAIN_OVERVIEW_LIMIT = 5;

/** Upper bound on `limit` from the router's `Query(ge=1, le=50)`. */
const MAX_LIMIT = 50;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope. Filter validation is shared with
 * `/operations/feed` so the two views cannot drift; `limit` uses the overview
 * router's tighter 1..50 range.
 */
export function validateOperationDomainOverviewArgs(
  options: OperationDomainOverviewOptions = {},
): void {
  validateOperationFeedArgs({ streaming: options.streaming, provider_id: options.provider_id });
  const { limit } = options;
  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Operation overview limit must be between 1 and 50.",
      details: [{ field: "limit", message: "limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the operation-catalog dashboard snapshot exactly as the backend
 * repository does: whole-scope totals and deterministic asset-type breakdowns
 * come from the stats projection, while only the `operations` page comes from
 * the feed projection (bounded by `limit`, defaulting to 5). Both filters narrow
 * the whole snapshot identically; an empty scope yields zero counts, empty
 * breakdowns and an empty page (never an error).
 */
export function deriveOperationDomainOverview(
  operations: readonly OperationSpec[],
  now: string,
  options: OperationDomainOverviewOptions = {},
): OperationDomainOverview {
  const stats = deriveOperationStats(operations, now, {
    streaming: options.streaming,
    provider_id: options.provider_id,
  });
  const feed = deriveOperationFeed(operations, now, {
    streaming: options.streaming,
    provider_id: options.provider_id,
    limit: options.limit ?? DEFAULT_OPERATION_DOMAIN_OVERVIEW_LIMIT,
  });

  return {
    counts: {
      total: stats.total,
      streaming: stats.streaming,
      with_provider: stats.with_provider,
      without_provider: stats.without_provider,
      total_settings: stats.total_settings,
      unique_output_types: stats.unique_output_types,
    },
    by_output_type: stats.by_output_type,
    by_input_type: stats.by_input_type,
    // Whole-scope breakdowns above are never bounded by the operations page.
    operations: feed.items,
    generated_at: now,
  };
}

/** Query-string values for the live `/operations/overview` request. */
export function operationDomainOverviewQueryParams(
  options: OperationDomainOverviewOptions = {},
): Record<string, string | number | boolean | undefined> {
  return { streaming: options.streaming, provider_id: options.provider_id, limit: options.limit };
}

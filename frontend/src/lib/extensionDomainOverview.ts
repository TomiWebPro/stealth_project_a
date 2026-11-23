/**
 * Authoritative extension-domain overview derivation + query helpers (C521
 * follow-up).
 *
 * The backend (`ExtensionDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `ExtensionStatsRepository.stats` supplies the whole-scope registry/installation
 * totals and the zero-filled type/status/permission breakdowns, while
 * `ExtensionFeedRepository.feed` supplies the bounded deterministic page of
 * installed extensions in descending `(installed_at, extension_id)` order. Both
 * derive from the same authoritative `EXTENSIONS`/`EXTENSION_REGISTRY` stores, so
 * removing this router leaves no collection behind.
 *
 * `lib/extensionDomainOverview` reproduces that derivation by reusing
 * `deriveExtensionStats`/`deriveExtensionFeed` over the same seeds, so the stats,
 * feed and overview views cannot disagree in mock mode either and the parity
 * guard can drive both transports over identical data. Only `extensions` is
 * bounded by `limit`; counts and breakdowns always describe the whole filtered
 * scope. Router-style 422 validation is mirrored here by delegating to
 * `validateExtensionFeedArgs` so the three views cannot drift.
 */

import { deriveExtensionFeed, validateExtensionFeedArgs } from "./extensionFeed";
import { deriveExtensionStats } from "./extensionStats";
import type {
  Extension,
  ExtensionDomainOverview,
  ExtensionStatus,
  ExtensionType,
} from "./types";

/** Optional filters/page bound mirrored from the authoritative `/extensions/overview` endpoint. */
export interface ExtensionDomainOverviewOptions {
  readonly type?: ExtensionType;
  readonly status?: ExtensionStatus;
  readonly limit?: number;
}

/** How many installed extensions the page includes by default (matches the router). */
export const DEFAULT_EXTENSION_DOMAIN_OVERVIEW_LIMIT = 50;

/**
 * Mirror the router's optional enum filters and bounded `limit` validation so
 * mock and live fail identically with the shared normalized error envelope.
 * Validation is shared with `/extensions/feed` so the two views cannot drift.
 */
export function validateExtensionDomainOverviewArgs(
  options: ExtensionDomainOverviewOptions = {},
): void {
  validateExtensionFeedArgs(options);
}

/**
 * Derive the extension-fleet dashboard snapshot exactly as the backend
 * repository does: whole-scope totals and the zero-filled breakdowns come from
 * the stats projection, while only the `extensions` page comes from the feed
 * projection (bounded by `limit`, defaulting to 50). Both filters narrow the
 * whole snapshot identically; an empty scope yields zero counts, zero-filled
 * breakdowns and an empty extension page (never an error).
 */
export function deriveExtensionDomainOverview(
  extensions: readonly Extension[],
  now: string,
  options: ExtensionDomainOverviewOptions = {},
): ExtensionDomainOverview {
  const stats = deriveExtensionStats(extensions, now, options);
  const feed = deriveExtensionFeed(extensions, now, {
    type: options.type,
    status: options.status,
    limit: options.limit ?? DEFAULT_EXTENSION_DOMAIN_OVERVIEW_LIMIT,
  });

  return {
    counts: {
      total_registered: stats.total_registered,
      total_installed: stats.total_installed,
      enabled: stats.enabled,
      signed: stats.signed,
      verified: stats.verified,
      total_permissions: stats.total_permissions,
      unique_permissions: stats.unique_permissions,
      total_capabilities: stats.total_capabilities,
    },
    by_type: stats.by_type,
    by_status: stats.by_status,
    by_permission: stats.by_permission,
    // Whole-scope breakdowns above are never bounded by the extensions page.
    extensions: feed.items,
    generated_at: now,
  };
}

/** Query-string values for the live `/extensions/overview` request. */
export function extensionDomainOverviewQueryParams(
  options: ExtensionDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { type: options.type, status: options.status, limit: options.limit };
}

/**
 * Authoritative capability-feed derivation + query helpers (C315 follow-up).
 *
 * The backend (`CapabilityFeedRepository`) keeps no second index: it derives a
 * bounded, deterministic feed fresh from the versioned `OPERATION_CATALOG` and the
 * same authoritative provider store that back `/capabilities`,
 * `/capabilities/stats` and `/capabilities/{id}/overview` — so the four views can
 * never drift. A capability is *known* when it is in the catalog OR advertised by
 * at least one provider (the same union rule as `/capabilities/stats`).
 *
 * Optional `location`/`status` filters narrow the provider advertisements that
 * contribute to each row (matching `/capabilities` discovery); catalog
 * capabilities remain in the feed even when no provider matches, in which case
 * `provider_count` is 0. Provider ids and advertised versions are sorted and
 * deduplicated, health counts are per advertisement, and items are ordered
 * ascending by `operation_id` (the catalog has no registration timestamp).
 * `total` counts every capability in scope before the `limit` page is applied.
 *
 * `lib/capabilityFeed` reproduces that derivation over the same seeds so mock
 * mode stays at feature parity with live mode and the parity guard can drive both
 * transports over identical data. Invalid filter values and page bounds use the
 * shared 422 envelope, matching the router's query validation.
 */

import { ApiError } from "../api/client";
import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "./providerStats";
import type {
  CapabilityFeed,
  CapabilityFeedItem,
  OperationCatalog,
  Provider,
  ProviderLocation,
  ProviderStatus,
} from "./types";

/** Optional filters/page bound mirrored from the authoritative `/capabilities/feed` endpoint. */
export interface CapabilityFeedOptions {
  readonly location?: ProviderLocation;
  readonly status?: ProviderStatus;
  readonly limit?: number;
}

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

interface HealthCounts {
  available: number;
  degraded: number;
  unavailable: number;
}

/** Python-compatible lexicographic comparison (matches `sorted()` on str). */
function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Mirror the router's optional enum `location`/`status` and bounded `limit`
 * validation so mock and live fail identically with the shared error envelope.
 */
export function validateCapabilityFeedArgs(options: CapabilityFeedOptions = {}): void {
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
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Feed limit must be between 1 and 200.",
      details: [{ field: "limit", message: "limit must be between 1 and 200" }],
    });
  }
}

/**
 * Derive the feed exactly as the backend repository does: accumulate the
 * catalog/provider-advertisement union, project each capability with sorted and
 * deduplicated provider ids/versions plus per-advertisement health counts, filter
 * by location/status, sort by ascending `operation_id` and apply the `limit` page.
 * `total` counts the whole in-scope feed before paging; an empty scope (including
 * an empty catalog and provider set) yields an empty feed, never an error.
 */
export function deriveCapabilityFeed(
  providers: readonly Provider[],
  catalog: OperationCatalog,
  now: string,
  options: CapabilityFeedOptions = {},
): CapabilityFeed {
  const specs = new Map<string, { title: string; schema_version: string }>();
  for (const operation of catalog.operations ?? []) {
    specs.set(operation.id, { title: operation.title, schema_version: operation.schema_version });
  }

  const providerIds = new Map<string, Set<string>>();
  const versions = new Map<string, Set<string>>();
  const statusCounts = new Map<string, HealthCounts>();

  for (const provider of providers) {
    if (options.location !== undefined && provider.location !== options.location) continue;
    if (options.status !== undefined && provider.status !== options.status) continue;
    for (const capability of provider.capabilities ?? []) {
      const operation = capability.operation_id;

      let ids = providerIds.get(operation);
      if (!ids) {
        ids = new Set<string>();
        providerIds.set(operation, ids);
      }
      ids.add(provider.id);

      let advertised = versions.get(operation);
      if (!advertised) {
        advertised = new Set<string>();
        versions.set(operation, advertised);
      }
      for (const version of capability.schema_versions ?? []) advertised.add(version);

      let counts = statusCounts.get(operation);
      if (!counts) {
        counts = { available: 0, degraded: 0, unavailable: 0 };
        statusCounts.set(operation, counts);
      }
      if (provider.status === "available") counts.available += 1;
      else if (provider.status === "degraded") counts.degraded += 1;
      else if (provider.status === "unavailable") counts.unavailable += 1;
    }
  }

  const known = new Set<string>([...specs.keys(), ...providerIds.keys()]);
  const items: CapabilityFeedItem[] = [];
  for (const operation of known) {
    const spec = specs.get(operation);
    const opProviderIds = [...(providerIds.get(operation) ?? [])].sort(compareStrings);
    const opVersions = [...(versions.get(operation) ?? [])].sort(compareStrings);
    const counts: HealthCounts = statusCounts.get(operation) ?? {
      available: 0,
      degraded: 0,
      unavailable: 0,
    };
    items.push({
      operation_id: operation,
      in_catalog: Boolean(spec),
      catalog_title: spec?.title ?? null,
      catalog_version: spec?.schema_version ?? null,
      provider_ids: opProviderIds,
      provider_count: opProviderIds.length,
      advertised_versions: opVersions,
      available: counts.available,
      degraded: counts.degraded,
      unavailable: counts.unavailable,
      schema_match: Boolean(spec && opVersions.includes(spec.schema_version)),
    });
  }
  items.sort((a, b) => compareStrings(a.operation_id, b.operation_id));

  return {
    items: items.slice(0, options.limit ?? DEFAULT_LIMIT),
    total: items.length,
    generated_at: now,
  };
}

/** Query-string values for the live `/capabilities/feed` request. */
export function capabilityFeedQueryParams(
  options: CapabilityFeedOptions = {},
): Record<string, string | number | undefined> {
  return { location: options.location, status: options.status, limit: options.limit };
}

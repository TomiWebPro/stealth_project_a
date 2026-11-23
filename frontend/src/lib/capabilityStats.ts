/**
 * Authoritative capability-catalog statistics derivation helper (C310 follow-up).
 *
 * The backend (`CapabilityStatsRepository`) derives the whole snapshot fresh from
 * the authoritative provider store and the versioned operation catalog on every
 * call — there is no second index. `lib/capabilityStats` reproduces that
 * derivation exactly so mock mode stays at feature parity with live mode and the
 * parity guard can drive both transports over the same seeds.
 *
 * A capability is known when it is in the catalog OR advertised by at least one
 * provider (the same rule as `/capabilities/{id}/overview`). The emitted counts
 * partition that union. `by_status`/`by_location` count every provider-to-
 * capability advertisement (matching `ProviderStats.total_capabilities`) and are
 * zero-filled over the canonical provider value orders so the wire shape is
 * identical across the in-memory and SQLite stores. Schema alignment compares
 * each advertised schema version against the catalog version of the operation.
 *
 * `/capabilities/stats` takes no query parameters, so there is no options or
 * validation layer here — only the deterministic derivation and a stable
 * transport contract.
 */

import type { CapabilityStats, OperationCatalog, Provider } from "./types";
import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "./providerStats";
import type { ProviderLocation, ProviderStatus } from "./types";

/**
 * Optional provider-advertisement filters, added for `/capabilities/overview`
 * (C545) so the stats and feed repositories narrow the same source views
 * identically. Absent filters keep the unfiltered `/capabilities/stats`
 * behaviour; this is intentionally backward-compatible with existing callers.
 */
export interface CapabilityStatsOptions {
  readonly location?: ProviderLocation;
  readonly status?: ProviderStatus;
}

/**
 * Derive capability-catalog metrics exactly as the backend repository does:
 * zero-filled status/location advertisement breakdowns, a catalog/provider-only
 * partition of the known-capability union and catalog schema-alignment counts.
 * An empty catalog and empty provider set yields zero counts and zero-filled
 * breakdown arrays (never an error). Optional location/status filters narrow
 * only the provider advertisements that contribute; catalog capabilities stay
 * counted when no provider matches.
 */
export function deriveCapabilityStats(
  providers: readonly Provider[],
  catalog: OperationCatalog,
  now: string,
  options: CapabilityStatsOptions = {},
): CapabilityStats {
  const catalogVersions = new Map<string, string>();
  for (const operation of catalog.operations ?? []) {
    catalogVersions.set(operation.id, operation.schema_version);
  }

  // operation id -> every schema version any provider advertises for it.
  const advertisedVersions = new Map<string, Set<string>>();
  const statusCounts = new Map<ProviderStatus, number>();
  const locationCounts = new Map<ProviderLocation, number>();

  for (const provider of providers) {
    if (options.location !== undefined && provider.location !== options.location) continue;
    if (options.status !== undefined && provider.status !== options.status) continue;
    for (const capability of provider.capabilities ?? []) {
      const operation = capability.operation_id;
      let versions = advertisedVersions.get(operation);
      if (!versions) {
        versions = new Set<string>();
        advertisedVersions.set(operation, versions);
      }
      for (const version of capability.schema_versions ?? []) versions.add(version);
      statusCounts.set(provider.status, (statusCounts.get(provider.status) ?? 0) + 1);
      locationCounts.set(provider.location, (locationCounts.get(provider.location) ?? 0) + 1);
    }
  }

  const catalogIds = new Set(catalogVersions.keys());
  const advertisedIds = new Set(advertisedVersions.keys());
  const known = new Set([...catalogIds, ...advertisedIds]);

  let schemaAligned = 0;
  let schemaDrifted = 0;
  for (const [operation, catalogVersion] of catalogVersions) {
    const versions = advertisedVersions.get(operation);
    if (!versions || versions.size === 0) continue; // unadvertised catalog capability
    if (versions.has(catalogVersion)) schemaAligned += 1;
    else schemaDrifted += 1;
  }

  return {
    total: known.size,
    in_catalog: catalogIds.size,
    provider_only: [...advertisedIds].filter((id) => !catalogIds.has(id)).length,
    advertised: advertisedIds.size,
    unadvertised: [...catalogIds].filter((id) => !advertisedIds.has(id)).length,
    schema_aligned: schemaAligned,
    schema_drifted: schemaDrifted,
    by_status: PROVIDER_STATUSES.map((status) => ({
      status,
      count: statusCounts.get(status) ?? 0,
    })),
    by_location: PROVIDER_LOCATIONS.map((location) => ({
      location,
      count: locationCounts.get(location) ?? 0,
    })),
    generated_at: now,
  };
}

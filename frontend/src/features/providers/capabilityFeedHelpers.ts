/**
 * Display models for the authoritative capability feed (C315/C316/C317
 * follow-up). The backend derives a bounded, deterministic feed fresh from the
 * versioned catalog ∪ provider-advertisement union — the same stores
 * `/capabilities`, `/capabilities/stats` and `/capabilities/{id}/overview` read,
 * so the views cannot drift. The mocks transport mirrors that derivation.
 *
 * This module only turns the canonical `CapabilityFeed` payload into render-ready
 * rows, filters and labels so the panel JSX stays free of inline derivation and
 * both transports render identically. Every helper tolerates `undefined` (query
 * not settled / failed) and returns render-safe values.
 */

import type { CapabilityFeedOptions } from "../../lib/capabilityFeed";
import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "../../lib/providerStats";
import type {
  CapabilityFeed,
  CapabilityFeedItem,
  ProviderLocation,
  ProviderStatus,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  providerFeedLocationChipLabel,
  providerFeedStatusChipLabel,
} from "./providerFeedHelpers";
import { humanizeOperationId } from "./providerStatsHelpers";

/** Render-ready row for one capability projected from the catalog/provider union. */
export interface CapabilityFeedRow {
  readonly operationId: string;
  readonly title: string;
  readonly inCatalog: boolean;
  readonly catalogBadge: string;
  readonly catalogTone: BadgeTone;
  readonly version: string;
  readonly advertisedPreview: string;
  readonly providerCount: number;
  readonly providerLabel: string;
  readonly healthLabel: string;
  readonly schemaLabel: string;
  readonly schemaTone: BadgeTone;
  readonly available: number;
  readonly degraded: number;
  readonly unavailable: number;
}

/** Page-size chips offered above the feed. */
export const CAPABILITY_FEED_LIMITS: readonly number[] = [10, 25, 50];

/** Runtime-location chips; `undefined` is the unfiltered "All" chip. */
export const CAPABILITY_FEED_LOCATION_FILTERS: readonly (ProviderLocation | undefined)[] = [
  undefined,
  ...PROVIDER_LOCATIONS,
];

/** Health-status chips; `undefined` is the unfiltered "All" chip. */
export const CAPABILITY_FEED_STATUS_FILTERS: readonly (ProviderStatus | undefined)[] = [
  undefined,
  ...PROVIDER_STATUSES,
];

const NO_VERSION = "—";
const NO_VERSIONS = "No advertised versions";

/** Query options from the active location/status scope and page size. */
export function buildCapabilityFeedOptions(
  location: ProviderLocation | undefined,
  status: ProviderStatus | undefined,
  limit: number,
): CapabilityFeedOptions {
  return {
    ...(location ? { location } : {}),
    ...(status ? { status } : {}),
    limit,
  };
}

/** Human label for a location chip (`undefined` is the unfiltered "All" chip). */
export function capabilityFeedLocationChipLabel(location: ProviderLocation | undefined): string {
  return providerFeedLocationChipLabel(location);
}

/** Human label for a status chip (`undefined` is the unfiltered "All" chip). */
export function capabilityFeedStatusChipLabel(status: ProviderStatus | undefined): string {
  return providerFeedStatusChipLabel(status);
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

/** Short, comma-separated preview of the sorted advertised schema versions. */
export function advertisedVersionsPreview(
  versions: readonly string[] | undefined,
  max = 3,
): string {
  const values = (versions ?? []).filter((value) => typeof value === "string" && value !== "");
  if (values.length === 0) return NO_VERSIONS;
  const shown = values.slice(0, Math.max(1, max)).join(", ");
  return values.length > max ? `${shown} +${values.length - max} more` : shown;
}

/** Compact provider-advertisement count label. */
export function capabilityProviderLabel(providerCount: number): string {
  if (providerCount < 1) return "Unadvertised";
  return `${providerCount} provider${providerCount === 1 ? "" : "s"}`;
}

/** Non-zero per-health advertisement signals in a stable available→unavailable order. */
export function capabilityHealthLabel(item: CapabilityFeedItem): string {
  const signals: readonly [number, string][] = [
    [count(item.available), "available"],
    [count(item.degraded), "degraded"],
    [count(item.unavailable), "unavailable"],
  ];
  const parts = signals.filter(([value]) => value > 0).map(([value, label]) => `${value} ${label}`);
  return parts.length > 0 ? parts.join(" · ") : "No health signals";
}

/** Map a canonical feed payload to render-ready rows, preserving wire order. */
export function capabilityFeedRows(feed: CapabilityFeed | undefined): readonly CapabilityFeedRow[] {
  const items: readonly CapabilityFeedItem[] = feed?.items ?? [];
  return items.map((item) => {
    const inCatalog = Boolean(item.in_catalog);
    const advertised = Boolean(item.schema_match);
    return {
      operationId: item.operation_id,
      title: item.catalog_title?.trim() || humanizeOperationId(item.operation_id),
      inCatalog,
      catalogBadge: inCatalog ? "In catalog" : "Provider-only",
      catalogTone: inCatalog ? "info" : "warning",
      version: item.catalog_version?.trim() || NO_VERSION,
      advertisedPreview: advertisedVersionsPreview(item.advertised_versions),
      providerCount: count(item.provider_count),
      providerLabel: capabilityProviderLabel(count(item.provider_count)),
      healthLabel: capabilityHealthLabel(item),
      schemaLabel: !inCatalog
        ? "No catalog spec"
        : advertised
          ? "Schema match"
          : "Schema drift",
      schemaTone: !inCatalog ? "neutral" : advertised ? "success" : "warning",
      available: count(item.available),
      degraded: count(item.degraded),
      unavailable: count(item.unavailable),
    };
  });
}

/** Header description derived from visible rows and the untruncated total. */
export function capabilityFeedSummary(rows: readonly CapabilityFeedRow[], total?: number): string {
  if (rows.length === 0) return "No capabilities in this feed";
  const value = total ?? rows.length;
  const advertised = rows.filter((row) => row.providerCount > 0).length;
  return `${value} capabilit${value === 1 ? "y" : "ies"} · ${advertised} advertised`;
}

/** Compact relative "generated at" label for the feed footer. */
export function capabilityFeedGeneratedAtLabel(
  feed: CapabilityFeed | undefined,
  now: number = Date.now(),
): string {
  if (!feed?.generated_at) return "";
  return formatRelative(feed.generated_at, now);
}

/** Filter-aware empty-state copy for the feed. */
export function capabilityFeedEmptyDescription(filtered: boolean): string {
  return filtered
    ? "No capabilities match these filters. Try a different location or status, or clear them."
    : "Catalog operations and provider-advertised capabilities will appear here.";
}

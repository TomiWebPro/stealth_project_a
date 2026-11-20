/**
 * Display models for the authoritative single-capability overview (C298/C300/
 * C301 follow-up). Every value rendered by `CapabilityOverviewPanel` is derived
 * here from the raw `CapabilityOverview` snapshot so loading/error/missing/
 * empty/populated states stay consistent across mock and live transports and
 * the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown
 * capability) and return zero-filled, render-safe values. Location/health
 * labels and tones reuse the existing provider helpers so the overview can
 * never drift from the workspace-wide provider views.
 */

import type { CapabilityMatch } from "../../lib/catalog";
import type {
  CapabilityOverview,
  CapabilityOverviewCounts,
  CapabilityProvider,
  ProviderLocation,
  ProviderStatus,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { providerLocationLabel, providerStatusTone } from "./helpers";

export interface CapabilityOverviewIdentity {
  readonly operationIdLabel: string;
  readonly titleLabel: string;
  readonly catalogVersionLabel: string;
  readonly catalogLabel: string;
  readonly catalogTone: BadgeTone;
}

export interface CapabilityOverviewStat {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface CapabilityProviderRow {
  readonly key: string;
  readonly providerId: string;
  readonly nameLabel: string;
  readonly locationLabel: string;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone;
  readonly advertisedLabel: string;
  readonly schemaLabel: string;
  readonly schemaTone: BadgeTone;
  readonly drift: boolean;
}

export interface CapabilityHealthSlice {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
  readonly fraction: number;
  readonly percent: number;
}

export interface CapabilityOverviewCoverage {
  readonly matched: number;
  readonly total: number;
  readonly fraction: number;
  readonly percent: number;
}

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

/** Compact relative label for a timestamp, or "" when absent. */
export function capabilityOverviewRelativeLabel(
  value?: string | null,
  now: number = Date.now(),
): string {
  if (!value) return "";
  return formatRelative(value, now);
}

/** Relative label for when the snapshot was generated (footer), or "". */
export function capabilityOverviewGeneratedAtLabel(
  overview?: CapabilityOverview | null,
  now: number = Date.now(),
): string {
  return capabilityOverviewRelativeLabel(overview?.generated_at, now);
}

/** Human-friendly capability name for a picker option label. */
export function capabilityHumanLabel(operationId?: string | null): string {
  const id = (operationId ?? "").trim();
  if (!id) return "Unknown capability";
  return capitalize(id.replace(/[-_]+/g, " ").trim());
}

/** Picker label for one capability operation id. */
export function capabilityOptionLabel(operationId: string): string {
  return `${capabilityHumanLabel(operationId)} · ${operationId}`;
}

/** Sorted, deduplicated capability operation ids from the authoritative discovery rows. */
export function capabilityPickerOptions(matches: readonly CapabilityMatch[]): string[] {
  return [...new Set(matches.map((match) => match.operation_id).filter((id) => typeof id === "string" && id !== ""))].sort();
}

/** Authoritative count block, zero-filled for missing snapshots. */
export function capabilityOverviewCounts(
  overview?: CapabilityOverview | null,
): CapabilityOverviewCounts {
  const counts = overview?.counts;
  return {
    total_providers: nonNegativeCount(counts?.total_providers),
    available: nonNegativeCount(counts?.available),
    degraded: nonNegativeCount(counts?.degraded),
    unavailable: nonNegativeCount(counts?.unavailable),
    locations: nonNegativeCount(counts?.locations),
    schema_versions: nonNegativeCount(counts?.schema_versions),
  };
}

/** Catalog binding + identity for the snapshot header. */
export function capabilityOverviewIdentity(
  overview?: CapabilityOverview | null,
): CapabilityOverviewIdentity {
  const operationId = overview?.operation_id?.trim() || "";
  const inCatalog = overview?.in_catalog === true;
  return {
    operationIdLabel: operationId || "—",
    titleLabel: overview?.catalog_title?.trim() || capabilityHumanLabel(operationId),
    catalogVersionLabel: overview?.catalog_version?.trim() || "—",
    catalogLabel: inCatalog ? "In catalog" : "Provider-only",
    catalogTone: inCatalog ? "info" : "warning",
  };
}

/** Four headline coverage counters, in a stable display order. */
export function capabilityOverviewStatRows(
  overview?: CapabilityOverview | null,
): CapabilityOverviewStat[] {
  const counts = capabilityOverviewCounts(overview);
  return [
    { key: "providers", label: "Providers", value: String(counts.total_providers), hint: "Advertising this capability" },
    { key: "available", label: "Available", value: String(counts.available), hint: "Healthy providers" },
    { key: "locations", label: "Locations", value: String(counts.locations), hint: "Distinct runtime locations" },
    { key: "versions", label: "Schema versions", value: String(counts.schema_versions), hint: "Distinct advertised versions" },
  ];
}

/** Advertising providers projected into deterministic, render-safe rows. */
export function capabilityOverviewProviderRows(
  overview?: CapabilityOverview | null,
): CapabilityProviderRow[] {
  return [...(overview?.providers ?? [])]
    .sort((a, b) => (a.provider_id || "").localeCompare(b.provider_id || ""))
    .map((provider: CapabilityProvider, index: number) => {
      const providerId = provider.provider_id || "";
      const location: ProviderLocation | undefined = provider.location;
      const status: ProviderStatus | undefined = provider.status;
      const advertised = (provider.schema_versions ?? []).filter(
        (version) => typeof version === "string" && version !== "",
      );
      const drift = !provider.schema_match;
      return {
        key: providerId || `provider-${index}`,
        providerId,
        nameLabel: provider.name?.trim() || providerId || "Unknown provider",
        locationLabel: location ? providerLocationLabel(location) : "Unknown",
        statusLabel: status ? capitalize(status) : "Unknown",
        statusTone: status ? providerStatusTone(status) : "neutral",
        advertisedLabel: advertised.length > 0 ? [...new Set(advertised)].sort().join(", ") : "—",
        schemaLabel: drift ? "Drift" : "Match",
        schemaTone: drift ? "warning" : "success",
        drift,
      };
    });
}

/** Sorted, deduplicated schema versions advertised across all providers. */
export function capabilityOverviewSchemaVersions(overview?: CapabilityOverview | null): string[] {
  const versions = (overview?.providers ?? []).flatMap((provider) => provider.schema_versions ?? []);
  return [...new Set(versions.filter((version) => typeof version === "string" && version !== ""))].sort();
}

/** Available/degraded/unavailable health distribution with shares of the provider total. */
export function capabilityOverviewHealth(
  overview?: CapabilityOverview | null,
): CapabilityHealthSlice[] {
  const counts = capabilityOverviewCounts(overview);
  const total = counts.total_providers || counts.available + counts.degraded + counts.unavailable;
  const slice = (key: string, label: string, count: number, tone: BadgeTone): CapabilityHealthSlice => {
    const fraction = total > 0 ? Math.min(1, Math.max(0, count / total)) : 0;
    return { key, label, count, tone, fraction, percent: Math.round(fraction * 100) };
  };
  return [
    slice("available", "Available", counts.available, "success"),
    slice("degraded", "Degraded", counts.degraded, "warning"),
    slice("unavailable", "Unavailable", counts.unavailable, "danger"),
  ];
}

/** Number of providers whose advertised versions include the catalog version. */
export function capabilityOverviewSchemaMatchCount(overview?: CapabilityOverview | null): number {
  return (overview?.providers ?? []).filter((provider) => provider.schema_match).length;
}

/** Schema-match coverage as a clamped 0..1 fraction and a rounded percent. */
export function capabilityOverviewCoverage(
  overview?: CapabilityOverview | null,
): CapabilityOverviewCoverage {
  const total = (overview?.providers ?? []).length;
  const matched = capabilityOverviewSchemaMatchCount(overview);
  const fraction = total > 0 ? Math.min(1, Math.max(0, matched / total)) : 0;
  return { matched, total, fraction, percent: Math.round(fraction * 100) };
}

/** False only when the snapshot is missing or has no catalog binding or providers. */
export function hasCapabilityOverviewData(overview?: CapabilityOverview | null): boolean {
  if (!overview) return false;
  return overview.in_catalog === true || (overview.providers?.length ?? 0) > 0;
}

/** One-line summary for the panel header/footer. */
export function capabilityOverviewSummaryLabel(overview?: CapabilityOverview | null): string {
  if (!overview) return "";
  const counts = capabilityOverviewCounts(overview);
  const coverage = capabilityOverviewCoverage(overview);
  return `${counts.total_providers} provider${counts.total_providers === 1 ? "" : "s"} · ${coverage.matched}/${coverage.total} schema match${coverage.total === 1 ? "" : "es"}`;
}

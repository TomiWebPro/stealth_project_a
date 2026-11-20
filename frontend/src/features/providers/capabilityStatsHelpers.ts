/**
 * Display models for the authoritative capability-catalog statistics (C310/C312/
 * C313 follow-up). Every value rendered by `CapabilityStatsPanel` is derived here
 * from the raw `CapabilityStats` payload so empty, partial and populated states
 * stay consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. The provider status/location breakdowns
 * reuse the canonical orders and tones from the provider stats helpers so the
 * capability and fleet views cannot disagree.
 *
 * Field semantics (from the mirrored backend contract):
 *   total = in_catalog + provider_only = advertised + unadvertised
 *   in_catalog = schema_aligned + schema_drifted + unadvertised
 */

import type {
  CapabilityStats,
  ProviderLocation,
  ProviderStatus,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { providerLocationLabel, providerStatusTone } from "./helpers";

export interface CapabilityStatsCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface CapabilityStatsBucketRow {
  readonly key: ProviderStatus | ProviderLocation;
  readonly label: string;
  readonly count: number;
  /** Rounded share of all breakdown entries, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
  readonly tone: BadgeTone;
}

export interface CapabilityStatsCoverage {
  readonly matched: number;
  readonly total: number;
  readonly other: number;
  readonly percent: number;
  readonly fraction: number;
  readonly label: string;
}

const STATUS_ORDER: readonly ProviderStatus[] = ["available", "degraded", "unavailable"];
const LOCATION_ORDER: readonly ProviderLocation[] = ["local", "studio", "cloud"];

const LOCATION_TONE: Readonly<Record<ProviderLocation, BadgeTone>> = {
  local: "accent",
  studio: "info",
  cloud: "neutral",
};

function safeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function coverage(matched: number, other: number, label: string): CapabilityStatsCoverage {
  const total = matched + other;
  const fraction = clamp01(total > 0 ? matched / total : 0);
  return {
    matched,
    total,
    other,
    fraction,
    percent: Math.round(fraction * 100),
    label,
  };
}

/** The four headline capability-partition counters, in a stable display order. */
export function capabilityStatsCards(stats?: CapabilityStats): CapabilityStatsCard[] {
  return [
    {
      key: "total",
      label: "Total capabilities",
      value: String(safeCount(stats?.total)),
      hint: "Catalog + provider-only",
    },
    {
      key: "in_catalog",
      label: "In catalog",
      value: String(safeCount(stats?.in_catalog)),
      hint: "Versioned operations",
    },
    {
      key: "provider_only",
      label: "Provider-only",
      value: String(safeCount(stats?.provider_only)),
      hint: "Advertised, not in catalog",
    },
    {
      key: "advertised",
      label: "Advertised",
      value: String(safeCount(stats?.advertised)),
      hint: "By at least one provider",
    },
  ];
}

/**
 * Schema-match coverage across catalog capabilities that a provider advertises
 * (`in_catalog - unadvertised` = `schema_aligned + schema_drifted`). An empty
 * advertised catalog yields a zero-filled, render-safe bar.
 */
export function capabilitySchemaCoverage(stats?: CapabilityStats): CapabilityStatsCoverage {
  return coverage(safeCount(stats?.schema_aligned), safeCount(stats?.schema_drifted), "Schema match");
}

/** Advertisement coverage over all known capabilities (advertised / total). */
export function capabilityAdvertisementCoverage(stats?: CapabilityStats): CapabilityStatsCoverage {
  return coverage(safeCount(stats?.advertised), safeCount(stats?.unadvertised), "Advertised");
}

/** Zero-filled provider-health distribution over capability advertisements. */
export function capabilityStatusRows(stats?: CapabilityStats): CapabilityStatsBucketRow[] {
  const counts = new Map<string, number>();
  for (const entry of stats?.by_status ?? []) {
    if (entry && Number.isFinite(entry.count)) counts.set(entry.status, entry.count);
  }
  const total = STATUS_ORDER.reduce((sum, status) => sum + (counts.get(status) ?? 0), 0);
  return STATUS_ORDER.map((status) => {
    const count = counts.get(status) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      key: status,
      label: status.charAt(0).toUpperCase() + status.slice(1),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: providerStatusTone(status),
    };
  });
}

/** Zero-filled runtime-location distribution over capability advertisements. */
export function capabilityLocationRows(stats?: CapabilityStats): CapabilityStatsBucketRow[] {
  const counts = new Map<string, number>();
  for (const entry of stats?.by_location ?? []) {
    if (entry && Number.isFinite(entry.count)) counts.set(entry.location, entry.count);
  }
  const total = LOCATION_ORDER.reduce((sum, location) => sum + (counts.get(location) ?? 0), 0);
  return LOCATION_ORDER.map((location) => {
    const count = counts.get(location) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      key: location,
      label: providerLocationLabel(location),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: LOCATION_TONE[location] ?? "neutral",
    };
  });
}

/** True when the snapshot describes at least one known capability. */
export function hasCapabilityStatsData(stats?: CapabilityStats): boolean {
  if (!stats) return false;
  return (
    safeCount(stats.total) > 0 ||
    capabilityStatusRows(stats).some((row) => row.count > 0) ||
    capabilityLocationRows(stats).some((row) => row.count > 0)
  );
}

/** Compact relative "generated at" label for the snapshot footer. */
export function capabilityStatsGeneratedAtLabel(
  stats?: CapabilityStats,
  now: number = Date.now(),
): string {
  if (!stats?.generated_at) return "";
  return formatRelative(stats.generated_at, now);
}

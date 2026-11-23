/**
 * Authoritative operation catalog statistics derivation helper (C65 follow-up).
 *
 * The backend (`OperationStatsRepository`) derives the whole snapshot from the
 * authoritative catalog on every call — there is no second index. `lib/operationStats`
 * reproduces that derivation exactly so mock mode stays at feature parity with
 * live mode and the parity guard can drive both transports over the same seeds.
 *
 * The `/operations/stats` endpoint takes no query parameters, so the default
 * derivation counts the whole catalog. Optional `streaming`/`provider_id`
 * filters (added for the operation-domain overview, C537) narrow the same
 * derivation identically to `/operations/feed`; they are backward-compatible so
 * the unfiltered snapshot cannot drift. Runtime validation stays at the feed /
 * overview helpers.
 */

import type { OperationSpec, OperationStats, OperationTypeCount } from "./types";

/** Optional catalog filters shared with the operation feed/overview derivations. */
export interface OperationStatsOptions {
  readonly streaming?: boolean;
  readonly provider_id?: string;
}

/** Python-compatible lexicographic ordering for the deterministic type-count sort. */
function compareNames(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Derive catalog metrics exactly as the backend repository does: zero-filled
 * streaming/provider/setting coverage and asset-type input/output breakdowns
 * sorted by descending count then name for deterministic cross-backend order.
 * An empty catalog yields zero counts and empty breakdown arrays.
 */
export function deriveOperationStats(
  operations: readonly OperationSpec[],
  now: string,
  options: OperationStatsOptions = {},
): OperationStats {
  const scoped = operations.filter((spec) => {
    if (options.streaming !== undefined && (spec.streaming ?? false) !== options.streaming) {
      return false;
    }
    const providers = [...new Set(spec.provider_ids ?? [])].sort();
    return options.provider_id === undefined || providers.includes(options.provider_id);
  });

  const outputCounts = new Map<string, number>();
  const inputCounts = new Map<string, number>();
  let streaming = 0;
  let withProvider = 0;
  let totalSettings = 0;

  for (const spec of scoped) {
    for (const assetType of spec.output?.asset_types ?? []) {
      outputCounts.set(assetType, (outputCounts.get(assetType) ?? 0) + 1);
    }
    for (const assetType of spec.input?.asset_types ?? []) {
      inputCounts.set(assetType, (inputCounts.get(assetType) ?? 0) + 1);
    }
    if (spec.streaming) streaming += 1;
    if (spec.provider_ids && spec.provider_ids.length > 0) withProvider += 1;
    totalSettings += spec.settings?.length ?? 0;
  }

  const toCounts = (counts: Map<string, number>): OperationTypeCount[] =>
    [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || compareNames(a[0], b[0]))
      .map(([asset_type, operations]) => ({ asset_type, operations }));

  return {
    total: scoped.length,
    streaming,
    with_provider: withProvider,
    without_provider: scoped.length - withProvider,
    total_settings: totalSettings,
    unique_output_types: outputCounts.size,
    by_output_type: toCounts(outputCounts),
    by_input_type: toCounts(inputCounts),
    generated_at: now,
  };
}

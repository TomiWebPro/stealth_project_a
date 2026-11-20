/**
 * Authoritative capability-catalog statistics contracts.
 * Mirrors backend/app/schemas/capability_stats.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { ProviderLocationCount, ProviderStatusCount } from "./providerStats";

/** Capability-catalog metrics derived from the authoritative stores. */
export interface CapabilityStats {
  total: number;
  in_catalog: number;
  provider_only: number;
  advertised: number;
  unadvertised: number;
  schema_aligned: number;
  schema_drifted: number;
  by_status?: ProviderStatusCount[];
  by_location?: ProviderLocationCount[];
  generated_at: Timestamp;
}

/**
 * Authoritative workspace capability-board contracts.
 * Mirrors backend/app/schemas/workspace_capabilities.py — do not change one side without the other.
 * location/status narrow only the breakdowns; rows and total stay unfiltered.
 */

import type { CapabilityOverviewCounts } from "./capabilityOverview";
import type { Timestamp } from "./common";
import type { ProviderLocation, ProviderStatus } from "./provider";
import type { ProviderLocationCount, ProviderStatusCount } from "./providerStats";

/** One capability in the workspace board, derived from authoritative stores. */
export interface WorkspaceCapabilityRow {
  operation_id: string;
  in_catalog: boolean;
  catalog_title?: string | null;
  catalog_version?: string | null;
  provider_ids?: string[];
  counts: CapabilityOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-capability snapshots. */
export interface WorkspaceCapabilityBoard {
  capabilities?: WorkspaceCapabilityRow[];
  total: number;
  by_status?: ProviderStatusCount[];
  by_location?: ProviderLocationCount[];
  generated_at: Timestamp;
}

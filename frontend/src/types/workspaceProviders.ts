/**
 * Authoritative workspace provider-board contracts.
 * Mirrors backend/app/schemas/workspace_providers.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { ProviderLocation, ProviderStatus } from "./provider";
import type { ProviderOverviewCounts } from "./providerOverview";
import type { ProviderLocationCount, ProviderStatusCount } from "./providerStats";

/** One provider in the workspace board, derived from authoritative stores. */
export interface WorkspaceProviderRow {
  provider_id: string;
  name: string;
  location: ProviderLocation;
  status: ProviderStatus;
  operation_ids?: string[];
  counts: ProviderOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-provider snapshots. */
export interface WorkspaceProviderBoard {
  providers?: WorkspaceProviderRow[];
  total: number;
  by_status?: ProviderStatusCount[];
  by_location?: ProviderLocationCount[];
  generated_at: Timestamp;
}

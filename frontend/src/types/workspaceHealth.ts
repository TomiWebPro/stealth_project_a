/**
 * Authoritative workspace operational-health contracts.
 * Mirrors backend/app/schemas/workspace_health.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";

/** Provider-fleet availability derived from the authoritative provider store. */
export interface ProviderHealthSummary {
  total: number;
  available: number;
  degraded: number;
  unavailable: number;
}

/** Active/failed job counts derived from the authoritative job store. */
export interface JobHealthSummary {
  total: number;
  queued: number;
  running: number;
  failed: number;
  active: number;
}

/** Storage usage versus the configured quota (live assets only). */
export interface StorageHealthSummary {
  used_bytes: number;
  quota_bytes: number;
  utilization: number;
  over_quota: boolean;
  object_count: number;
}

/** Installed-extension trust flags derived from the authoritative store. */
export interface ExtensionHealthSummary {
  installed: number;
  enabled: number;
  signed: number;
  verified: number;
}

/** Workspace readiness snapshot: sorted canonical issue codes + a blocking gate. */
export interface WorkspaceHealth {
  providers: ProviderHealthSummary;
  jobs: JobHealthSummary;
  storage: StorageHealthSummary;
  extensions: ExtensionHealthSummary;
  issues?: string[];
  ready: boolean;
  generated_at: Timestamp;
}

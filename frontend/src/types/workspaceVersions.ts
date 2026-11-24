/**
 * Authoritative workspace version-board contracts.
 * Mirrors backend/app/schemas/workspace_versions.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { AssetType } from "./asset";
import type { VersionOverviewCounts } from "./versionOverview";
import type { VersionNumberCount } from "./versionStats";

/** One asset version in the workspace board, derived from authoritative stores. */
export interface WorkspaceVersionRow {
  asset_id: Uuid;
  project_id: Uuid;
  project_name: string;
  asset_name: string;
  asset_type: AssetType;
  version: number;
  created_by: Uuid;
  created_at: Timestamp;
  is_latest: boolean;
  counts: VersionOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-version snapshots. */
export interface WorkspaceVersionBoard {
  versions?: WorkspaceVersionRow[];
  total: number;
  by_version?: VersionNumberCount[];
  generated_at: Timestamp;
}

/**
 * Authoritative workspace publish-board contracts.
 * Mirrors backend/app/schemas/workspace_publishes.py — do not change one side without the other.
 */

import type { AssetType } from "./asset";
import type { AssetTypeCount } from "./assetStats";
import type { Timestamp, Uuid } from "./common";
import type { PublishOverviewCounts } from "./publishOverview";

/** One published deliverable in the workspace board, derived from authoritative stores. */
export interface WorkspacePublishRow {
  asset_id: Uuid;
  asset_name: string;
  asset_type: AssetType;
  project_id: Uuid;
  project_name: string;
  version: number;
  size_bytes: number;
  published_at: Timestamp;
  counts: PublishOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-publication snapshots. */
export interface WorkspacePublishBoard {
  publishes?: WorkspacePublishRow[];
  total: number;
  by_type?: AssetTypeCount[];
  generated_at: Timestamp;
}

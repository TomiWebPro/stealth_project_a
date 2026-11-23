/**
 * Authoritative workspace asset-board contracts.
 * Mirrors backend/app/schemas/workspace_assets.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { AssetStatus, AssetType } from "./asset";
import type { AssetOverviewCounts } from "./assetOverview";
import type { AssetStatusCount, AssetTypeCount } from "./assetStats";

/** One live asset in the workspace board, derived from the authoritative stores. */
export interface WorkspaceAssetRow {
  asset_id: Uuid;
  asset_name: string;
  asset_type: AssetType;
  status: AssetStatus;
  version: number;
  project_id: Uuid;
  project_name: string;
  created_at: Timestamp;
  published: boolean;
  counts: AssetOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-asset snapshots. */
export interface WorkspaceAssetBoard {
  assets?: WorkspaceAssetRow[];
  total: number;
  by_type?: AssetTypeCount[];
  by_status?: AssetStatusCount[];
  generated_at: Timestamp;
}

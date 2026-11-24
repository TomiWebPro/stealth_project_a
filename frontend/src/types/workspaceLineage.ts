/**
 * Authoritative workspace lineage-board contracts.
 * Mirrors backend/app/schemas/workspace_lineage.py — do not change one side without the other.
 */

import type { AssetType, RelationshipType } from "./asset";
import type { Timestamp, Uuid } from "./common";
import type { LineageOverviewCounts } from "./lineageOverview";
import type { LineageTypeCount } from "./lineageStats";

/** One typed asset relationship in the workspace board, derived from authoritative stores. */
export interface WorkspaceLineageRow {
  id: Uuid;
  from_asset_id: Uuid;
  to_asset_id: Uuid;
  from_asset_name: string;
  to_asset_name: string;
  from_asset_type: AssetType;
  to_asset_type?: AssetType | null;
  project_id: Uuid;
  project_name: string;
  type: RelationshipType;
  created_at: Timestamp;
  counts: LineageOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-relationship snapshots. */
export interface WorkspaceLineageBoard {
  relationships?: WorkspaceLineageRow[];
  total: number;
  by_type?: LineageTypeCount[];
  generated_at: Timestamp;
}

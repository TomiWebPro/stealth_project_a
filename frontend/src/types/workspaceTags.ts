/**
 * Authoritative workspace tag-board contracts.
 * Mirrors backend/app/schemas/workspace_tags.py — do not change one side without the other.
 * project_id narrows only the breakdown; rows and total stay unfiltered.
 */

import type { Timestamp } from "./common";
import type { TagOverviewCounts } from "./tagOverview";
import type { TagProjectCount } from "./tagStats";

/** One tag in the workspace board, derived from authoritative stores. */
export interface WorkspaceTagRow {
  tag: string;
  asset_count: number;
  project_count: number;
  newest_asset_at: Timestamp;
  counts: TagOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-tag snapshots. */
export interface WorkspaceTagBoard {
  tags?: WorkspaceTagRow[];
  total: number;
  by_project?: TagProjectCount[];
  generated_at: Timestamp;
}

/**
 * Authoritative workspace search-board contracts.
 * Mirrors backend/app/schemas/workspace_search.py — do not change one side without the other.
 * project_id/kind narrow rows and total; by_kind describes the whole project scope.
 */

import type { Timestamp, Uuid } from "./common";
import type { SearchResultKind } from "./search";
import type { SearchKindCount } from "./searchStats";
import type { SearchOverviewCounts } from "./searchOverview";

/** One searchable document in the workspace board, derived authoritatively. */
export interface WorkspaceSearchRow {
  kind: SearchResultKind;
  id: Uuid;
  title: string;
  subtitle?: string | null;
  project_id?: Uuid | null;
  project_name?: string | null;
  updated_at: Timestamp;
  counts: SearchOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-document snapshots. */
export interface WorkspaceSearchBoard {
  documents?: WorkspaceSearchRow[];
  total: number;
  by_kind?: SearchKindCount[];
  generated_at: Timestamp;
}

/**
 * Authoritative single searchable-document overview contracts.
 * Mirrors backend/app/schemas/search_overview.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { SearchResultKind } from "./search";
import type { SearchFeedItem } from "./searchFeed";
import type { SearchKindCount } from "./searchStats";

/** Searchable-document totals for one document's project, plus workspace context. */
export interface SearchOverviewCounts {
  project_documents: number;
  workspace_documents: number;
  by_kind?: SearchKindCount[];
}

/** A single searchable-document snapshot: identity, counts and recent siblings. */
export interface SearchOverview {
  kind: SearchResultKind;
  id: Uuid;
  title: string;
  subtitle?: string | null;
  project_id?: Uuid | null;
  project_name?: string | null;
  updated_at: Timestamp;
  counts: SearchOverviewCounts;
  recent_documents?: SearchFeedItem[];
  generated_at: Timestamp;
}

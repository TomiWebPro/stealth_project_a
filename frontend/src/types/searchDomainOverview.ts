/**
 * Authoritative search-domain overview contracts.
 * Mirrors backend/app/schemas/search_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { SearchFeedItem } from "./searchFeed";
import type { SearchKindCount } from "./searchStats";

/** Whole-scope searchable-document total derived from the authoritative stores. */
export interface SearchDomainOverviewCounts {
  total_documents: number;
}

/** A search-domain dashboard snapshot: stats-shared count/breakdown + a document page. */
export interface SearchDomainOverview {
  counts: SearchDomainOverviewCounts;
  by_kind?: SearchKindCount[];
  recent_documents?: SearchFeedItem[];
  newest_document_at?: Timestamp | null;
  generated_at: Timestamp;
}

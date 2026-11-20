/**
 * Authoritative search-index feed contracts.
 * Mirrors backend/app/schemas/search_feed.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { SearchResultKind } from "./search";

/** One searchable document projected from an authoritative store. */
export interface SearchFeedItem {
  kind: SearchResultKind;
  id: Uuid;
  title: string;
  subtitle?: string | null;
  project_id?: Uuid | null;
  project_name?: string | null;
  updated_at: Timestamp;
}

/** A bounded, newest-first page of searchable documents with a total. */
export interface SearchFeed {
  items?: SearchFeedItem[];
  total: number;
  generated_at: Timestamp;
}

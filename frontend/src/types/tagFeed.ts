/**
 * Authoritative tag feed contracts.
 * Mirrors backend/app/schemas/tag_feed.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";

/** One distinct tag projected from the authoritative asset store. */
export interface TagFeedItem {
  tag: string;
  asset_count: number;
  project_count: number;
  newest_asset_at: Timestamp;
}

/** A bounded, newest-first page of tags with a whole-scope total. */
export interface TagFeed {
  items?: TagFeedItem[];
  total: number;
  generated_at: Timestamp;
}

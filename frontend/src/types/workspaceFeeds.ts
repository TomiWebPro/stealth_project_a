/**
 * Authoritative workspace feed-directory contracts.
 * Mirrors backend/app/schemas/workspace_feeds.py — do not change one side without the other.
 * One request for a zero-filled per-domain feed size and newest active day.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Feed size and recency of one canonical domain. */
export interface WorkspaceFeedEntry {
  domain: WorkspaceDomain;
  total: number;
  newest_day?: string | null;
}

/** Zero-filled per-domain feed directory with whole-scope values. */
export interface WorkspaceFeeds {
  feeds?: WorkspaceFeedEntry[];
  total_items: number;
  latest_day?: string | null;
  generated_at: Timestamp;
}

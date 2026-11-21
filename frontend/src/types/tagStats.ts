/**
 * Authoritative asset tag statistics contracts.
 * Mirrors backend/app/schemas/tag_stats.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";

/** Tag activity for one project. */
export interface TagProjectCount {
  project_id: Uuid;
  tags: number;
  tagged_assets: number;
  assignments: number;
}

/** Tag-index metrics derived from the authoritative asset store. */
export interface TagStats {
  total_tags: number;
  tagged_assets: number;
  total_assignments: number;
  average_tags_per_asset?: number;
  most_used_tag?: string | null;
  most_used_count: number;
  by_project?: TagProjectCount[];
  generated_at: Timestamp;
}

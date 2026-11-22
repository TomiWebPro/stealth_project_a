/**
 * Authoritative project-domain overview contracts.
 * Mirrors backend/app/schemas/project_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { ProjectFeedItem } from "./projectFeed";
import type { ProjectLifecycleCount } from "./projectStats";

/** Whole-scope portfolio totals derived from the authoritative stores. */
export interface ProjectDomainOverviewCounts {
  total: number;
  active: number;
  archived: number;
  total_assets: number;
  total_conversations: number;
  total_jobs: number;
  average_assets_per_project?: number;
  average_jobs_per_project?: number;
}

/** A project-domain dashboard snapshot: stats-shared totals/breakdown + recent projects. */
export interface ProjectDomainOverview {
  counts: ProjectDomainOverviewCounts;
  by_lifecycle?: ProjectLifecycleCount[];
  recent_projects?: ProjectFeedItem[];
  newest_project_at?: Timestamp | null;
  generated_at: Timestamp;
}

/**
 * Authoritative workspace activity-trend directory contracts.
 * Mirrors backend/app/schemas/workspace_trends.py — do not change one side without the other.
 * One request for a zero-filled per-domain recent-vs-prior activity trend.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Activity direction of one canonical domain over the compared windows. */
export type WorkspaceTrend = "inactive" | "new" | "up" | "down" | "flat";

/** Recent-vs-prior activity of one domain, from its own calendar derivation. */
export interface WorkspaceTrendEntry {
  domain: WorkspaceDomain;
  recent_count: number;
  prior_count: number;
  trend: WorkspaceTrend;
  change_percent: number;
}

/** Zero-filled per-domain trend directory with whole-scope values. */
export interface WorkspaceTrends {
  trends?: WorkspaceTrendEntry[];
  total_recent: number;
  total_prior: number;
  trending_up: number;
  generated_at: Timestamp;
}

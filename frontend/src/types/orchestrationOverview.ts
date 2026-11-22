/**
 * Authoritative orchestration-domain overview contracts.
 * Mirrors backend/app/schemas/orchestration_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { OrchestrationFeedItem } from "./orchestrationFeed";
import type { OrchestrationProjectCount, OrchestrationStageCount } from "./orchestrationStats";

/** Whole-scope plan/run/work totals derived from the authoritative stores. */
export interface OrchestrationOverviewCounts {
  plans: number;
  runs: number;
  steps: number;
  jobs_linked: number;
}

/** An orchestration-domain dashboard snapshot: stats-shared totals/breakdowns + recent items. */
export interface OrchestrationOverview {
  counts: OrchestrationOverviewCounts;
  by_stage?: OrchestrationStageCount[];
  by_project?: OrchestrationProjectCount[];
  recent_items?: OrchestrationFeedItem[];
  newest_plan_at?: Timestamp | null;
  newest_run_at?: Timestamp | null;
  generated_at: Timestamp;
}

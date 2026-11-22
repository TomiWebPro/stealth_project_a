/**
 * Authoritative pipeline-domain overview contracts.
 * Mirrors backend/app/schemas/pipeline_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { PipelineFeedItem } from "./pipelineFeed";
import type { PipelineKindStats, PipelineProjectCount } from "./pipelineStats";

/** Whole-scope chain/job/asset totals derived from the authoritative chains. */
export interface PipelineOverviewCounts {
  chains: number;
  jobs: number;
  assets: number;
}

/** A pipeline-domain dashboard snapshot: counts, breakdowns and recent chains. */
export interface PipelineOverview {
  counts: PipelineOverviewCounts;
  by_kind?: PipelineKindStats[];
  by_project?: PipelineProjectCount[];
  recent_chains?: PipelineFeedItem[];
  newest_chain_at?: Timestamp | null;
  generated_at: Timestamp;
}

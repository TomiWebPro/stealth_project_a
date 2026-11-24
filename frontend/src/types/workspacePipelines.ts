/**
 * Authoritative workspace pipeline-board contracts.
 * Mirrors backend/app/schemas/workspace_pipelines.py — do not change one side without the other.
 * project_id narrows rows, total and breakdowns together.
 */

import type { Timestamp, Uuid } from "./common";
import type { ChainOverviewCounts } from "./chainOverview";
import type {
  PipelineKind,
  PipelineKindStats,
  PipelineProjectCount,
} from "./pipelineStats";

/** One pipeline chain in the workspace board, derived authoritatively. */
export interface WorkspacePipelineRow {
  chain_id: Uuid;
  project_id: Uuid;
  project_name: string;
  kind: PipelineKind;
  created_by: Uuid;
  created_at: Timestamp;
  counts: ChainOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-chain snapshots. */
export interface WorkspacePipelineBoard {
  chains?: WorkspacePipelineRow[];
  total: number;
  by_kind?: PipelineKindStats[];
  by_project?: PipelineProjectCount[];
  generated_at: Timestamp;
}

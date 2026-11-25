/**
 * Authoritative workspace orchestration-board contracts.
 * Mirrors backend/app/schemas/workspace_orchestration.py — do not change one side without the other.
 * kind/project_id narrow rows and total; by_stage describes the whole project scope.
 */

import type { Timestamp, Uuid } from "./common";
import type { OrchestrationStage } from "./orchestration";
import type { OrchestrationFeedKind } from "./orchestrationFeed";
import type { OrchestrationStageCount } from "./orchestrationStats";
import type { PlanOverviewCounts } from "./planOverview";
import type { RunOverviewCounts } from "./runOverview";

/** One plan or run in the workspace board, derived authoritatively. */
export interface WorkspaceOrchestrationRow {
  id: Uuid;
  kind: OrchestrationFeedKind;
  plan_id: Uuid;
  run_id?: Uuid | null;
  project_id: Uuid;
  project_name: string;
  goal?: string | null;
  stage?: OrchestrationStage | null;
  created_at: Timestamp;
  plan_counts?: PlanOverviewCounts | null;
  run_counts?: RunOverviewCounts | null;
}

/** A bounded, deterministic page of authoritative per-entry snapshots. */
export interface WorkspaceOrchestrationBoard {
  entries?: WorkspaceOrchestrationRow[];
  total: number;
  by_stage?: OrchestrationStageCount[];
  generated_at: Timestamp;
}

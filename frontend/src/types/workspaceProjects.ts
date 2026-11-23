/**
 * Authoritative workspace project-board contracts.
 * Mirrors backend/app/schemas/workspace_projects.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { ProjectOverviewCounts } from "./projectOverview";
import type { ProjectLifecycle, ProjectLifecycleCount } from "./projectStats";

/** One project in the workspace board, derived from the authoritative stores. */
export interface WorkspaceProjectRow {
  project_id: Uuid;
  project_name: string;
  lifecycle: ProjectLifecycle;
  created_at: Timestamp;
  counts: ProjectOverviewCounts;
  ready: boolean;
  issues?: string[];
}

/** A bounded, newest-first page of authoritative per-project snapshots. */
export interface WorkspaceProjectBoard {
  projects?: WorkspaceProjectRow[];
  total: number;
  by_lifecycle?: ProjectLifecycleCount[];
  generated_at: Timestamp;
}

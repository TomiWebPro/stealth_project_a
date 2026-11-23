/**
 * Authoritative workspace command-center overview contracts.
 * Mirrors backend/app/schemas/workspace_overview.py — do not change one side without the other.
 */

import type { ActivityEvent } from "./activity";
import type { Timestamp, Uuid } from "./common";
import type { WorkspaceHealth } from "./workspaceHealth";

/** Whole-scope entity counts derived from the authoritative stores. */
export interface WorkspaceOverviewCounts {
  projects: number;
  assets: number;
  conversations: number;
  jobs: number;
  comments: number;
  enabled_extensions: number;
}

/** A workspace command-center snapshot from the authoritative stores. */
export interface WorkspaceOverview {
  project_id?: Uuid | null;
  project_name?: string | null;
  counts: WorkspaceOverviewCounts;
  health: WorkspaceHealth;
  recent_activity?: ActivityEvent[];
  generated_at: Timestamp;
}

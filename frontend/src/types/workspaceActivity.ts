/**
 * Authoritative workspace activity-board contracts.
 * Mirrors backend/app/schemas/workspace_activity.py — do not change one side without the other.
 */

import type { ActivityKind, ActivityTone } from "./activity";
import type { ActivityOverviewCounts } from "./activityOverview";
import type { ActivityKindCount } from "./activityStats";
import type { Timestamp, Uuid } from "./common";

/** One activity event in the workspace board, derived from authoritative stores. */
export interface WorkspaceActivityRow {
  id: string;
  kind: ActivityKind;
  project_id: Uuid;
  project_name: string;
  actor_id: Uuid;
  label: string;
  detail: string;
  timestamp: Timestamp;
  tone: ActivityTone;
  counts: ActivityOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-activity-event snapshots. */
export interface WorkspaceActivityBoard {
  activities?: WorkspaceActivityRow[];
  total: number;
  by_kind?: ActivityKindCount[];
  generated_at: Timestamp;
}

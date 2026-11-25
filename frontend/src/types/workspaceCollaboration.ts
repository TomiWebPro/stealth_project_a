/**
 * Authoritative workspace collaboration-board contracts.
 * Mirrors backend/app/schemas/workspace_collaboration.py — do not change one side without the other.
 * project_id/signal narrow rows and total; by_state describes the whole project scope.
 */

import type { Timestamp, Uuid } from "./common";
import type { CollaborationSignal } from "./collaborationFeed";
import type { PresenceStateCount } from "./collaborationStats";
import type { CollaborationOverviewCounts } from "./collaborationOverview";
import type { PresenceState } from "./orchestration";

/** One collaboration signal in the workspace board, derived authoritatively. */
export interface WorkspaceCollaborationRow {
  signal_id: Uuid;
  signal: CollaborationSignal;
  project_id: Uuid;
  project_name: string;
  actor_id: Uuid;
  state?: PresenceState | null;
  body?: string | null;
  asset_id?: Uuid | null;
  occurred_at: Timestamp;
  counts: CollaborationOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-signal snapshots. */
export interface WorkspaceCollaborationBoard {
  signals?: WorkspaceCollaborationRow[];
  total: number;
  by_state?: PresenceStateCount[];
  generated_at: Timestamp;
}

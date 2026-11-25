/**
 * Authoritative workspace timeline-board contracts.
 * Mirrors backend/app/schemas/workspace_timeline.py — do not change one side without the other.
 * kind/project_id narrow rows and total; by_kind describes the whole project scope.
 */

import type { Timestamp, Uuid } from "./common";
import type { TimelineKind, TimelineKindCount, TimelineTone } from "./timeline";
import type { TimelineOverviewCounts } from "./timelineOverview";

/** One cross-domain entry in the workspace timeline board, derived authoritatively. */
export interface WorkspaceTimelineRow {
  kind: TimelineKind;
  entry_id: Uuid;
  project_id?: Uuid | null;
  project_name: string;
  occurred_at: Timestamp;
  label: string;
  detail?: string | null;
  tone?: TimelineTone;
  counts: TimelineOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-entry snapshots. */
export interface WorkspaceTimelineBoard {
  entries?: WorkspaceTimelineRow[];
  total: number;
  by_kind?: TimelineKindCount[];
  generated_at: Timestamp;
}

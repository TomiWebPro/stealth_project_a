/**
 * Authoritative single timeline-entry overview contracts.
 * Mirrors backend/app/schemas/timeline_overview.py — do not change one side without the other.
 */

import type { TimelineEntry, TimelineKind, TimelineKindCount, TimelineTone } from "./timeline";
import type { Timestamp, Uuid } from "./common";

/** Timeline totals for one entry's project, plus workspace context. */
export interface TimelineOverviewCounts {
  project_entries: number;
  project_kinds: number;
  workspace_entries: number;
  by_kind?: TimelineKindCount[];
}

/** A single timeline-entry snapshot: identity, context, counts and siblings. */
export interface TimelineOverview {
  entry_key: string;
  kind: TimelineKind;
  entry_id: Uuid;
  project_id?: Uuid | null;
  project_name: string;
  occurred_at: Timestamp;
  label: string;
  detail?: string | null;
  tone?: TimelineTone;
  counts: TimelineOverviewCounts;
  recent_entries?: TimelineEntry[];
  generated_at: Timestamp;
}

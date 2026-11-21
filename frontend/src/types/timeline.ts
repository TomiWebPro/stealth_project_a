/**
 * Authoritative unified workspace timeline contracts.
 * Mirrors backend/app/schemas/timeline.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";

/** Canonical domain kinds merged into the unified workspace timeline. */
export type TimelineKind =
  | "project"
  | "asset"
  | "job"
  | "conversation"
  | "message"
  | "comment"
  | "upload";

/** Mirrors the UI BadgeTone union so an entry's tone can drive a badge directly. */
export type TimelineTone = "neutral" | "success" | "warning" | "danger" | "info" | "accent";

/** One cross-domain item in the unified workspace timeline. */
export interface TimelineEntry {
  kind: TimelineKind;
  id: Uuid;
  project_id?: Uuid | null;
  occurred_at: Timestamp;
  label: string;
  detail?: string | null;
  tone?: TimelineTone;
}

/** Zero-filled count of timeline entries for one canonical kind. */
export interface TimelineKindCount {
  kind: TimelineKind;
  count: number;
}

/** Newest-first unified timeline plus per-kind counts and a whole-scope total. */
export interface Timeline {
  items?: TimelineEntry[];
  total: number;
  by_kind?: TimelineKindCount[];
  generated_at: Timestamp;
}

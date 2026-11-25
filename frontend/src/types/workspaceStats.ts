/**
 * Authoritative workspace statistics rollup contracts.
 * Mirrors backend/app/schemas/workspace_stats.py — do not change one side without the other.
 * One request for a zero-filled, deterministic headline count per canonical domain.
 */

import type { Timestamp } from "./common";

/** Canonical domain whose headline contributes to the workspace stats rollup. */
export type WorkspaceStatsDomain =
  | "activity"
  | "asset"
  | "collaboration"
  | "comment"
  | "conversation"
  | "event"
  | "extension"
  | "job"
  | "lineage"
  | "membership"
  | "message"
  | "orchestration"
  | "organization"
  | "pipeline"
  | "project"
  | "publish"
  | "retry"
  | "search"
  | "tag"
  | "timeline"
  | "upload"
  | "user"
  | "version";

/** Headline count for one canonical domain. */
export interface WorkspaceStatCount {
  domain: WorkspaceStatsDomain;
  count: number;
}

/** Zero-filled per-domain headline counts plus a whole-scope total. */
export interface WorkspaceStats {
  by_domain?: WorkspaceStatCount[];
  total: number;
  generated_at: Timestamp;
}

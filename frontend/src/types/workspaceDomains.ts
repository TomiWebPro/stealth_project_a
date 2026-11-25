/**
 * Authoritative workspace domain-directory contracts.
 * Mirrors backend/app/schemas/workspace_domains.py — do not change one side without the other.
 * One request for a zero-filled per-domain record count and active-day count.
 */

import type { Timestamp } from "./common";

/** Canonical domain in the workspace directory (shared vocabulary with calendar/stats). */
export type WorkspaceDomain =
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

/** Size and activity of one canonical domain. */
export interface WorkspaceDomainEntry {
  domain: WorkspaceDomain;
  records: number;
  active_days: number;
}

/** Zero-filled per-domain directory with whole-scope totals. */
export interface WorkspaceDomains {
  domains?: WorkspaceDomainEntry[];
  total_domains: number;
  total_records: number;
  total_active_days: number;
  generated_at: Timestamp;
}

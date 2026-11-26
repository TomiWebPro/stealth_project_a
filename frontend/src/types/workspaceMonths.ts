/**
 * Authoritative workspace activity month-profile directory contracts.
 * Mirrors backend/app/schemas/workspace_months.py — do not change one side without the other.
 * One request for a zero-filled per-domain January-first record-count distribution.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** January-first month vocabulary shared by every profile bucket. */
export type WorkspaceMonth =
  | "jan"
  | "feb"
  | "mar"
  | "apr"
  | "may"
  | "jun"
  | "jul"
  | "aug"
  | "sep"
  | "oct"
  | "nov"
  | "dec";

/** Record count for one month within a domain's history window. */
export interface WorkspaceMonthCount {
  month: WorkspaceMonth;
  count: number;
}

/** Month profile of one domain, from its own calendar derivation. */
export interface WorkspaceMonthEntry {
  domain: WorkspaceDomain;
  by_month?: WorkspaceMonthCount[];
  peak_month?: WorkspaceMonth | null;
  active_months: number;
}

/** Zero-filled per-domain month directory with whole-scope values. */
export interface WorkspaceMonths {
  months?: WorkspaceMonthEntry[];
  total_records: number;
  busiest_month?: WorkspaceMonth | null;
  generated_at: Timestamp;
}

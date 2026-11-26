/**
 * Authoritative workspace activity quarter-profile directory contracts.
 * Mirrors backend/app/schemas/workspace_quarters.py — do not change one side without the other.
 * One request for a zero-filled per-domain calendar-quarter record-count distribution.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Calendar-quarter (Q1..Q4, not fiscal) vocabulary shared by every profile bucket. */
export type WorkspaceQuarter = "q1" | "q2" | "q3" | "q4";

/** Record count for one quarter within a domain's history window. */
export interface WorkspaceQuarterCount {
  quarter: WorkspaceQuarter;
  count: number;
}

/** Quarter profile of one domain, from its own calendar derivation. */
export interface WorkspaceQuarterEntry {
  domain: WorkspaceDomain;
  by_quarter?: WorkspaceQuarterCount[];
  peak_quarter?: WorkspaceQuarter | null;
  active_quarters: number;
}

/** Zero-filled per-domain quarter directory with whole-scope values. */
export interface WorkspaceQuarters {
  quarters?: WorkspaceQuarterEntry[];
  total_records: number;
  busiest_quarter?: WorkspaceQuarter | null;
  generated_at: Timestamp;
}

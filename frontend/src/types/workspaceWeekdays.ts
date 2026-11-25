/**
 * Authoritative workspace activity weekday-profile directory contracts.
 * Mirrors backend/app/schemas/workspace_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain Monday-first record-count distribution.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Monday-first weekday vocabulary shared by every profile bucket. */
export type WorkspaceWeekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/** Record count for one weekday within a domain's history window. */
export interface WorkspaceWeekdayCount {
  weekday: WorkspaceWeekday;
  count: number;
}

/** Weekday profile of one domain, from its own calendar derivation. */
export interface WorkspaceWeekdayEntry {
  domain: WorkspaceDomain;
  by_weekday?: WorkspaceWeekdayCount[];
  peak_weekday?: WorkspaceWeekday | null;
  active_days: number;
}

/** Zero-filled per-domain weekday directory with whole-scope values. */
export interface WorkspaceWeekdays {
  weekdays?: WorkspaceWeekdayEntry[];
  total_records: number;
  busiest_weekday?: WorkspaceWeekday | null;
  generated_at: Timestamp;
}

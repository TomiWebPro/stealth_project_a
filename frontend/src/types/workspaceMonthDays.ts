/**
 * Authoritative workspace activity day-of-month profile directory contracts.
 * Mirrors backend/app/schemas/workspace_month_days.py — do not change one side without the other.
 * One request for a zero-filled per-domain day-of-month record-count distribution.
 * `d01`..`d31` are the stable string keys for days 1..31 of the month.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Stable 1..31 day-of-month (d01..d31) vocabulary shared by every profile bucket. */
export type WorkspaceMonthDay =
  | "d01" | "d02" | "d03" | "d04" | "d05" | "d06" | "d07" | "d08" | "d09"
  | "d10" | "d11" | "d12" | "d13" | "d14" | "d15" | "d16" | "d17" | "d18"
  | "d19" | "d20" | "d21" | "d22" | "d23" | "d24" | "d25" | "d26" | "d27"
  | "d28" | "d29" | "d30" | "d31";

/** Record count for one day of the month within a domain's history window. */
export interface WorkspaceMonthDayCount {
  day: WorkspaceMonthDay;
  count: number;
}

/** Day-of-month profile of one domain, from its own calendar derivation. */
export interface WorkspaceMonthDayEntry {
  domain: WorkspaceDomain;
  by_day?: WorkspaceMonthDayCount[];
  peak_day?: WorkspaceMonthDay | null;
  active_days: number;
}

/** Zero-filled per-domain day-of-month directory with whole-scope values. */
export interface WorkspaceMonthDays {
  days?: WorkspaceMonthDayEntry[];
  total_records: number;
  busiest_day?: WorkspaceMonthDay | null;
  generated_at: Timestamp;
}

/**
 * Authoritative workspace activity ISO week-of-year profile directory contracts.
 * Mirrors backend/app/schemas/workspace_weeks.py — do not change one side without the other.
 * One request for a zero-filled per-domain ISO week record-count distribution.
 * `w01`..`w53` are the stable string keys for ISO weeks 1..53.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Stable 1..53 ISO week (w01..w53) vocabulary shared by every profile bucket. */
export type WorkspaceWeek =
  "w01" | "w02" | "w03" | "w04" | "w05" | "w06" | "w07" | "w08" | "w09" |
  "w10" | "w11" | "w12" | "w13" | "w14" | "w15" | "w16" | "w17" | "w18" |
  "w19" | "w20" | "w21" | "w22" | "w23" | "w24" | "w25" | "w26" | "w27" |
  "w28" | "w29" | "w30" | "w31" | "w32" | "w33" | "w34" | "w35" | "w36" |
  "w37" | "w38" | "w39" | "w40" | "w41" | "w42" | "w43" | "w44" | "w45" |
  "w46" | "w47" | "w48" | "w49" | "w50" | "w51" | "w52" | "w53";

/** Record count for one ISO week within a domain's history window. */
export interface WorkspaceWeekCount {
  week: WorkspaceWeek;
  count: number;
}

/** ISO week-of-year profile of one domain, from its own calendar derivation. */
export interface WorkspaceWeekEntry {
  domain: WorkspaceDomain;
  by_week?: WorkspaceWeekCount[];
  peak_week?: WorkspaceWeek | null;
  active_weeks: number;
}

/** Zero-filled per-domain ISO week-of-year directory with whole-scope values. */
export interface WorkspaceWeeks {
  weeks?: WorkspaceWeekEntry[];
  total_records: number;
  busiest_week?: WorkspaceWeek | null;
  generated_at: Timestamp;
}

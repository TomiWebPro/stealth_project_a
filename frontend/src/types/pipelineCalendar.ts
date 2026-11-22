/**
 * Authoritative production-pipeline calendar contracts.
 * Mirrors backend/app/schemas/pipeline_calendar.py — do not change one side without the other.
 */

import type { PipelineKind } from "./pipelineStats";
import type { Timestamp } from "./common";

/** Number of pipeline chains of one canonical kind. */
export interface PipelineCalendarKindCount {
  kind: PipelineKind;
  count: number;
}

/** Chains recorded on one UTC calendar day (YYYY-MM-DD). */
export interface PipelineCalendarDay {
  date: string;
  count: number;
  by_kind?: PipelineCalendarKindCount[];
}

/** Newest-first page of active days plus whole-scope chain totals. */
export interface PipelineCalendar {
  days?: PipelineCalendarDay[];
  total: number;
  total_chains: number;
  by_kind?: PipelineCalendarKindCount[];
  newest_chain_at?: Timestamp | null;
  generated_at: Timestamp;
}

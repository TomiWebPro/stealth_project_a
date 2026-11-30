/**
 * Authoritative workspace activity day-type/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_day_type_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 2×60 (weekday/weekend day type × UTC minute) record-count directory.
 * Cells are emitted weekday-before-weekend, minute-ascending with a lowest-cell-first tie-break,
 * sharing the day-type and minute-of-hour vocabularies with their profile directories.
 * Completes the day-type cross-tab row alongside the day-type × day-part, × hour and × weekday directories.
 * Day types: weekday (Mon-Fri), weekend (Sat-Sun).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { Timestamp } from "./common";

/** Record count for one day-type/UTC-minute cell in the window. */
export interface WorkspaceDayTypeMinuteCount {
  day_type: WorkspaceDayType;
  minute: number;
  count: number;
}

/** Day-type/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceDayTypeMinuteEntry {
  domain: WorkspaceDomain;
  by_day_type_minute?: WorkspaceDayTypeMinuteCount[];
  peak_day_type_minute?: WorkspaceDayTypeMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-type/minute directory with whole-scope values. */
export interface WorkspaceDayTypeMinutes {
  day_type_minutes?: WorkspaceDayTypeMinuteEntry[];
  total_records: number;
  busiest_day_type_minute?: WorkspaceDayTypeMinuteCount | null;
  generated_at: Timestamp;
}

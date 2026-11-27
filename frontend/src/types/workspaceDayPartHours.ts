/**
 * Authoritative workspace activity day-part/hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_day_part_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 4×24 (day part × UTC-hour) heatmap.
 * Cells are emitted night-first, hour-ascending with a lowest-cell-first tie-break,
 * sharing the day-part vocabulary with the day-part profile directory.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { Timestamp } from "./common";

/** Record count for one day-part/UTC-hour cell in the window. */
export interface WorkspaceDayPartHourCount {
  part: WorkspaceDayPart;
  hour: number;
  count: number;
}

/** Day-part/hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceDayPartHourEntry {
  domain: WorkspaceDomain;
  by_day_part_hour?: WorkspaceDayPartHourCount[];
  peak_day_part_hour?: WorkspaceDayPartHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-part/hour directory with whole-scope values. */
export interface WorkspaceDayPartHours {
  day_part_hours?: WorkspaceDayPartHourEntry[];
  total_records: number;
  busiest_day_part_hour?: WorkspaceDayPartHourCount | null;
  generated_at: Timestamp;
}

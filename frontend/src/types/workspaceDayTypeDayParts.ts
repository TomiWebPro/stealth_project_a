/**
 * Authoritative workspace activity day-type/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_day_type_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 2×4 (weekday/weekend × day-part) directory.
 * Cells are emitted weekday-first, night-first with a lowest-cell-first tie-break,
 * sharing the day-type and day-part vocabularies with their profile directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { Timestamp } from "./common";

/** Record count for one day-type/day-part cell in the window. */
export interface WorkspaceDayTypeDayPartCount {
  day_type: WorkspaceDayType;
  part: WorkspaceDayPart;
  count: number;
}

/** Day-type/day-part directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceDayTypeDayPartEntry {
  domain: WorkspaceDomain;
  by_day_type_day_part?: WorkspaceDayTypeDayPartCount[];
  peak_day_type_day_part?: WorkspaceDayTypeDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-type/day-part directory with whole-scope values. */
export interface WorkspaceDayTypeDayParts {
  day_type_day_parts?: WorkspaceDayTypeDayPartEntry[];
  total_records: number;
  busiest_day_type_day_part?: WorkspaceDayTypeDayPartCount | null;
  generated_at: Timestamp;
}

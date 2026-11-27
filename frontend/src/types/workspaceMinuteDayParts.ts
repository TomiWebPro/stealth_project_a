/**
 * Authoritative workspace activity minute/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_minute_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 60×4 (minute 0..59 × 6-hour day-part) record-count directory.
 * Cells are emitted minute-ascending, night-first with a lowest-cell-first tie-break.
 * Minutes are plain integers 0..59 (shared with the minute profile directory);
 * parts use the canonical WorkspaceDayPart vocabulary shared with the day-part
 * profile and the other day-part cross-tab directories.
 */

import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one minute/day-part cell in the window. */
export interface WorkspaceMinuteDayPartCount {
  minute: number;
  part: WorkspaceDayPart;
  count: number;
}

/** Minute/day-part directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMinuteDayPartEntry {
  domain: WorkspaceDomain;
  by_minute_day_part?: WorkspaceMinuteDayPartCount[];
  peak_minute_day_part?: WorkspaceMinuteDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain minute/day-part directory with whole-scope values. */
export interface WorkspaceMinuteDayParts {
  minute_day_parts?: WorkspaceMinuteDayPartEntry[];
  total_records: number;
  busiest_minute_day_part?: WorkspaceMinuteDayPartCount | null;
  generated_at: Timestamp;
}

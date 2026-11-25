/**
 * Authoritative workspace peak-activity directory contracts.
 * Mirrors backend/app/schemas/workspace_peaks.py — do not change one side without the other.
 * One request for a zero-filled per-domain busiest day and its record count.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Busiest day of one canonical domain, from its own calendar derivation. */
export interface WorkspacePeakEntry {
  domain: WorkspaceDomain;
  peak_day?: string | null;
  peak_count: number;
}

/** Zero-filled per-domain peak directory with whole-scope values. */
export interface WorkspacePeaks {
  peaks?: WorkspacePeakEntry[];
  total_peak_records: number;
  busiest_day?: string | null;
  generated_at: Timestamp;
}

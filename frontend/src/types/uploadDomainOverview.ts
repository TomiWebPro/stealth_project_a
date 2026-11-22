/**
 * Authoritative upload-domain overview contracts.
 * Mirrors backend/app/schemas/upload_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { UploadFeedItem } from "./uploadFeed";
import type { UploadProjectCount, UploadStatusCount } from "./uploadStats";

/** Whole-scope upload-ticket totals derived from the authoritative upload store. */
export interface UploadDomainOverviewCounts {
  total_tickets: number;
  pending: number;
  completed: number;
  bytes_uploaded: number;
}

/** An upload-domain dashboard snapshot: stats-shared totals/breakdowns + recent tickets. */
export interface UploadDomainOverview {
  counts: UploadDomainOverviewCounts;
  by_status?: UploadStatusCount[];
  by_project?: UploadProjectCount[];
  recent_uploads?: UploadFeedItem[];
  newest_upload_at?: Timestamp | null;
  generated_at: Timestamp;
}

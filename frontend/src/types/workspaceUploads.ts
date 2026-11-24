/**
 * Authoritative workspace upload-board contracts.
 * Mirrors backend/app/schemas/workspace_uploads.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { UploadOverviewCounts } from "./uploadOverview";
import type { UploadStatus, UploadStatusCount } from "./uploadStats";

/** One upload ticket in the workspace board, derived from authoritative stores. */
export interface WorkspaceUploadRow {
  upload_id: Uuid;
  project_id: Uuid;
  project_name: string;
  filename: string;
  content_type: string;
  status: UploadStatus;
  declared_size: number;
  size_bytes: number;
  bytes_remaining: number;
  progress: number;
  expired: boolean;
  created_at: Timestamp;
  expires_at: Timestamp;
  counts: UploadOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-ticket snapshots. */
export interface WorkspaceUploadBoard {
  uploads?: WorkspaceUploadRow[];
  total: number;
  by_status?: UploadStatusCount[];
  generated_at: Timestamp;
}

/**
 * Authoritative workspace upload-board derivation + query helpers (C603 follow-up).
 *
 * The backend (`WorkspaceUploadsRepository`) keeps no second index: it pages over
 * the authoritative `UPLOADS` store and composes every row from the canonical
 * `UploadOverviewRepository.overview` derivation, so the board cannot drift from
 * `/uploads/{id}/overview`. `total` and the zero-filled `by_status` breakdown
 * describe the whole filtered scope and are never bounded by `limit`; only
 * `uploads` is a bounded newest-first page with a deterministic
 * `(created_at, upload_id)` tie-break. The buckets use the same canonical
 * `UploadStatus` literal and `UploadStatusCount` type as `/uploads/stats`.
 *
 * `lib/workspaceUploads` reproduces that composition from the shared mock seeds
 * — reusing the same single-upload overview helper as `/uploads/{id}/overview` —
 * so mock mode stays at parity with the live `/workspace/uploads` endpoint and
 * the parity guard can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import type { UploadFeedRecord } from "./uploadFeed";
import { deriveUploadOverview } from "./uploadOverview";
import { UPLOAD_STATUSES } from "./uploadStats";
import type {
  Project,
  UploadStatus,
  UploadStatusCount,
  WorkspaceUploadBoard,
  WorkspaceUploadRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/uploads` endpoint. */
export interface WorkspaceUploadBoardOptions {
  readonly status?: UploadStatus;
  readonly projectId?: string;
  readonly limit?: number;
}

export const DEFAULT_WORKSPACE_UPLOAD_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's canonical `status` filter, optional-UUID `project_id` and
 * `limit` bounds (ge=1, le=100) so mock and live fail identically with the shared
 * normalized 422 envelope. An unknown project id is a 404 checked by the fetch
 * layer.
 */
export function validateWorkspaceUploadBoardArgs(
  options: WorkspaceUploadBoardOptions = {},
): void {
  const { status, projectId, limit } = options;
  if (status !== undefined && !UPLOAD_STATUSES.includes(status)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid upload status.",
      details: [{ field: "status", message: "status must be a valid upload status" }],
    });
  }
  if (projectId !== undefined && !UUID_PATTERN.test(projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Upload board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: apply the optional
 * project/status scope, reverse sort by `(created_at, upload_id)`, count the whole
 * filtered scope into zero-filled canonical status buckets, then compose bounded
 * rows from the canonical single-upload overview derivation (without its
 * generated-at). Empty stores yield a zero-filled board with an empty page
 * (never an error).
 */
export function deriveWorkspaceUploadBoard(
  records: readonly UploadFeedRecord[],
  projects: readonly Project[],
  now: string,
  options: WorkspaceUploadBoardOptions = {},
): WorkspaceUploadBoard {
  const { status, projectId, limit = DEFAULT_WORKSPACE_UPLOAD_BOARD_LIMIT } = options;

  const scoped = records
    .filter(
      (record) =>
        (projectId === undefined || record.project_id === projectId) &&
        (status === undefined || record.status === status),
    )
    .sort(
      (a, b) =>
        b.created_at.localeCompare(a.created_at) || b.upload_id.localeCompare(a.upload_id),
    );

  const statusCounts = new Map<UploadStatus, number>();
  for (const current of UPLOAD_STATUSES) statusCounts.set(current, 0);
  for (const record of scoped) {
    statusCounts.set(record.status, (statusCounts.get(record.status) ?? 0) + 1);
  }

  const uploads: WorkspaceUploadRow[] = scoped.slice(0, limit).map((record) => {
    const overview = deriveUploadOverview(record.upload_id, records, projects, now);
    return {
      upload_id: overview.upload_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      filename: overview.filename,
      content_type: overview.content_type,
      status: overview.status,
      declared_size: overview.declared_size,
      size_bytes: overview.size_bytes,
      bytes_remaining: overview.bytes_remaining,
      progress: overview.progress,
      expired: overview.expired,
      created_at: overview.created_at,
      expires_at: overview.expires_at,
      counts: overview.counts,
    };
  });

  const byStatus: UploadStatusCount[] = UPLOAD_STATUSES.map((current) => ({
    status: current,
    count: statusCounts.get(current) ?? 0,
  }));

  return {
    uploads,
    total: scoped.length,
    by_status: byStatus,
    generated_at: now,
  };
}

/** Query-string values for the live `/workspace/uploads` request. */
export function workspaceUploadBoardQueryParams(
  options: WorkspaceUploadBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    status: options.status,
    project_id: options.projectId,
    limit: options.limit,
  };
}

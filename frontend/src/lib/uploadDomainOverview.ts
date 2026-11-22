/**
 * Authoritative upload-domain overview derivation + query helpers (C504
 * follow-up).
 *
 * The backend (`UploadDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `UploadStatsRepository.stats` supplies the whole-scope ticket/byte totals, the
 * zero-filled pending/complete and per-project breakdowns and the newest-ticket
 * recency signal, while `UploadFeedRepository.feed` supplies the bounded
 * newest-first recent tickets (with joined project names). Both read the same
 * authoritative `UPLOADS` collection, so removing this router leaves no
 * collection behind.
 *
 * `lib/uploadDomainOverview` reproduces that derivation by reusing
 * `deriveUploadStats`/`deriveUploadFeed` over the same upload/project seeds, so
 * the stats, feed and overview views cannot disagree in mock mode either and the
 * parity guard can drive both transports over identical data. Only
 * `recent_uploads` is bounded by `recent_limit`; counts, breakdowns and recency
 * always describe the whole filtered scope. An unknown `project_id` is a
 * normalized 404 (checked by the fetch layer). Router-style 422 validation is
 * mirrored by the fetch layer.
 */

import { ApiError } from "../api/client";
import type { UploadFeedRecord } from "./uploadFeed";
import { deriveUploadFeed } from "./uploadFeed";
import { deriveUploadStats } from "./uploadStats";
import type { Project, UploadDomainOverview } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/uploads/overview` endpoint. */
export interface UploadDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_UPLOAD_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 checked by the fetch
 * layer, not here.
 */
export function validateUploadDomainOverviewArgs(
  options: UploadDomainOverviewOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Upload overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the upload-domain dashboard snapshot exactly as the backend repository
 * does: whole-scope totals, the zero-filled pending/complete and per-project
 * breakdowns and recency come from the stats projection, while only the newest-
 * first `recent_uploads` page comes from the feed projection. An empty scope
 * yields zero counts, empty breakdowns, an empty recent list and a `null`
 * recency signal (never an error).
 */
export function deriveUploadDomainOverview(
  uploads: readonly UploadFeedRecord[],
  projects: readonly Project[],
  now: string,
  options: UploadDomainOverviewOptions = {},
): UploadDomainOverview {
  const { recentLimit = DEFAULT_UPLOAD_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveUploadStats(uploads, now, { projectId: options.projectId });
  const feed = deriveUploadFeed(uploads, projects, now, {
    projectId: options.projectId,
    limit: recentLimit,
  });

  return {
    counts: {
      total_tickets: stats.total_tickets,
      pending: stats.pending,
      completed: stats.completed,
      bytes_uploaded: stats.bytes_uploaded,
    },
    by_status: stats.by_status,
    by_project: stats.by_project,
    recent_uploads: feed.items,
    newest_upload_at: stats.newest_upload_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/uploads/overview` request. */
export function uploadDomainOverviewQueryParams(
  options: UploadDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}

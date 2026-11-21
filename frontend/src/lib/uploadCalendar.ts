/**
 * Authoritative upload-ticket calendar derivation + query helpers (C406 follow-up).
 *
 * The backend (`UploadCalendarRepository`) keeps no second index: it reuses the
 * very same ticket projection as `GET /uploads/feed` with an effectively
 * unlimited limit, then buckets each ticket by its own UTC calendar day.
 * `lib/uploadCalendar` reproduces that derivation by building the feed through
 * `lib/uploadFeed`, so the feed, the upload stats and this daily view can never
 * drift in mock mode either and the parity guard can drive both transports over
 * the very same seeds.
 */

import { ApiError } from "../api/client";
import { deriveUploadFeed } from "./uploadFeed";
import type { UploadFeedOptions, UploadFeedRecord } from "./uploadFeed";
import { UPLOAD_STATUSES } from "./uploadStats";
import type { Project, UploadCalendar, UploadCalendarDay, UploadStatus, UploadStatusCount } from "./types";

/** Optional filters mirrored from the authoritative `/uploads/calendar` endpoint. */
export interface UploadCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived ticket
// (mirrors backend `_ALL_TICKETS`).
const ALL_TICKETS = 1_000_000_000;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation
 * so mock and live fail identically with the shared normalized error envelope.
 * An unknown (but well-formed) project is checked against the project seeds by
 * the mock fetch and raises a normalized 404, matching the backend feed guard.
 */
export function validateUploadCalendarArgs(options: UploadCalendarOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Upload calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily upload calendar exactly as the backend repository does:
 * build the newest-first upload feed over the authoritative store (unlimited so
 * the breakdowns cover every ticket), optionally scope it to one project,
 * zero-fill `by_status` over the canonical `UploadStatus` values for the whole
 * scope, group tickets by their own UTC calendar day with a zero-filled
 * per-status breakdown per day, emit only active days ordered newest-first by
 * ISO date, and take the newest ticket by `(created_at, upload_id)`. `total`
 * counts distinct active days and `total_uploads` the tickets, both before the
 * `limit` page; counts and recency are never bounded by the page.
 */
export function deriveUploadCalendar(
  uploads: readonly UploadFeedRecord[],
  projects: readonly Project[],
  now: string,
  options: UploadCalendarOptions = {},
): UploadCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: UploadFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_TICKETS,
  };
  const feed = deriveUploadFeed(uploads, projects, now, feedOptions);
  const items = feed.items ?? [];

  const statusCounts = new Map<UploadStatus, number>();
  for (const status of UPLOAD_STATUSES) statusCounts.set(status, 0);
  for (const item of items) {
    statusCounts.set(item.status, (statusCounts.get(item.status) ?? 0) + 1);
  }
  const byStatus: UploadStatusCount[] = UPLOAD_STATUSES.map((status) => ({
    status,
    count: statusCounts.get(status) ?? 0,
  }));

  const grouped = new Map<string, Map<UploadStatus, number>>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    let dayStatuses = grouped.get(day);
    if (dayStatuses === undefined) {
      dayStatuses = new Map<UploadStatus, number>();
      grouped.set(day, dayStatuses);
    }
    dayStatuses.set(item.status, (dayStatuses.get(item.status) ?? 0) + 1);
  }

  const days: UploadCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayStatuses]) => ({
      date,
      count: [...dayStatuses.values()].reduce((sum, n) => sum + n, 0),
      by_status: UPLOAD_STATUSES.map((status) => ({
        status,
        count: dayStatuses.get(status) ?? 0,
      })),
    }));

  let newest: (typeof items)[number] | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.created_at > newest.created_at ||
      (item.created_at === newest.created_at && item.upload_id > newest.upload_id)
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_uploads: feed.total,
    by_status: byStatus,
    newest_upload_at: newest?.created_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/uploads/calendar` request. */
export function uploadCalendarQueryParams(
  options: UploadCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}

/**
 * Authoritative comment calendar derivation + query helpers (C402 follow-up).
 *
 * The backend (`CommentCalendarRepository`) keeps no second index: it reuses the
 * very same comment projection as `GET /comments/feed` with an effectively
 * unlimited limit, then buckets each comment by its own UTC calendar day.
 * `lib/commentCalendar` reproduces that derivation by building the feed through
 * `lib/commentFeed`, so the feed, the comment stats and this daily view can never
 * drift in mock mode either and the parity guard can drive both transports over
 * the very same seeds.
 */

import { ApiError } from "../api/client";
import { deriveCommentFeed } from "./commentFeed";
import type { CommentFeedOptions } from "./commentFeed";
import { COMMENT_REFERENCES } from "./commentStats";
import type {
  Comment,
  CommentFeedItem,
  CommentReference,
  CommentReferenceCount,
  CommentCalendar,
  CommentCalendarDay,
  Project,
} from "./types";

/** Optional filters mirrored from the authoritative `/comments/calendar` endpoint. */
export interface CommentCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived comment
// (mirrors backend `_ALL_COMMENTS`).
const ALL_COMMENTS = 1_000_000_000;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation
 * so mock and live fail identically with the shared normalized error envelope.
 * An unknown (but well-formed) project is checked against the project seeds by
 * the mock fetch and raises a normalized 404, matching the backend's feed guard.
 */
export function validateCommentCalendarArgs(options: CommentCalendarOptions = {}): void {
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
      message: "Comment calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily comment calendar exactly as the backend repository does:
 * build the newest-first comment feed over the authoritative store (unlimited so
 * the breakdowns cover every comment), optionally scope it to one project,
 * zero-fill `by_reference` over the canonical reference categories for the whole
 * scope, group comments by their own UTC calendar day with a zero-filled
 * per-reference breakdown per day, emit only active days ordered newest-first by
 * ISO date, and take the newest comment by `(created_at, comment_id)`. `total`
 * counts distinct active days and `total_comments` the comments, both before the
 * `limit` page; counts and recency are never bounded by the page.
 */
export function deriveCommentCalendar(
  comments: readonly Comment[],
  projects: readonly Project[],
  now: string,
  options: CommentCalendarOptions = {},
): CommentCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: CommentFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_COMMENTS,
  };
  const feed = deriveCommentFeed(comments, projects, now, feedOptions);
  const items: CommentFeedItem[] = feed.items ?? [];

  const referenceOf = (item: CommentFeedItem): CommentReference =>
    item.asset_id != null ? "asset" : "project";

  const referenceCounts = new Map<CommentReference, number>();
  for (const reference of COMMENT_REFERENCES) referenceCounts.set(reference, 0);
  for (const item of items) {
    const reference = referenceOf(item);
    referenceCounts.set(reference, (referenceCounts.get(reference) ?? 0) + 1);
  }
  const byReference: CommentReferenceCount[] = COMMENT_REFERENCES.map((reference) => ({
    reference,
    count: referenceCounts.get(reference) ?? 0,
  }));

  const grouped = new Map<string, Map<CommentReference, number>>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    let dayReferences = grouped.get(day);
    if (dayReferences === undefined) {
      dayReferences = new Map<CommentReference, number>();
      grouped.set(day, dayReferences);
    }
    const reference = referenceOf(item);
    dayReferences.set(reference, (dayReferences.get(reference) ?? 0) + 1);
  }

  const days: CommentCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayReferences]) => ({
      date,
      count: [...dayReferences.values()].reduce((sum, n) => sum + n, 0),
      by_reference: COMMENT_REFERENCES.map((reference) => ({
        reference,
        count: dayReferences.get(reference) ?? 0,
      })),
    }));

  let newest: CommentFeedItem | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.created_at > newest.created_at ||
      (item.created_at === newest.created_at && item.comment_id > newest.comment_id)
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_comments: feed.total,
    by_reference: byReference,
    newest_comment_at: newest?.created_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/comments/calendar` request. */
export function commentCalendarQueryParams(
  options: CommentCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}

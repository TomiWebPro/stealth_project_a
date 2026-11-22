/**
 * Authoritative comment-domain overview derivation + query helpers (C500
 * follow-up).
 *
 * The backend (`CommentDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `CommentStatsRepository.stats` supplies the whole-scope comment/author/project
 * totals, the zero-filled reference/per-project/per-author breakdowns and the
 * newest-comment recency signal, while `CommentFeedRepository.feed` supplies the
 * bounded newest-first recent comments (with joined project names). Both read the
 * same authoritative `COMMENTS` collection, so removing this router leaves no
 * collection behind.
 *
 * `lib/commentDomainOverview` reproduces that derivation by reusing
 * `deriveCommentStats`/`deriveCommentFeed` over the same comment/project seeds,
 * so the stats, feed and overview views cannot disagree in mock mode either and
 * the parity guard can drive both transports over identical data. Only
 * `recent_comments` is bounded by `recent_limit`; counts, breakdowns and recency
 * always describe the whole filtered scope. An unknown `project_id` is a
 * normalized 404 (checked by the fetch layer). Router-style 422 validation is
 * mirrored by the fetch layer.
 */

import { ApiError } from "../api/client";
import { deriveCommentFeed } from "./commentFeed";
import { deriveCommentStats } from "./commentStats";
import type { Comment, CommentDomainOverview, Project } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/comments/overview` endpoint. */
export interface CommentDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_COMMENT_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 checked by the fetch
 * layer, not here.
 */
export function validateCommentDomainOverviewArgs(
  options: CommentDomainOverviewOptions = {},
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
      message: "Comment overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the comment-domain dashboard snapshot exactly as the backend repository
 * does: whole-scope totals, the zero-filled reference/per-project/per-author
 * breakdowns and recency come from the stats projection, while only the newest-
 * first `recent_comments` page comes from the feed projection. An empty scope
 * yields zero counts, empty breakdowns, an empty recent list and a `null`
 * recency signal (never an error).
 */
export function deriveCommentDomainOverview(
  comments: readonly Comment[],
  projects: readonly Project[],
  now: string,
  options: CommentDomainOverviewOptions = {},
): CommentDomainOverview {
  const { recentLimit = DEFAULT_COMMENT_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveCommentStats(comments, now, { projectId: options.projectId });
  const feed = deriveCommentFeed(comments, projects, now, {
    projectId: options.projectId,
    limit: recentLimit,
  });

  return {
    counts: {
      total_comments: stats.total_comments,
      total_authors: stats.total_authors,
      total_projects: stats.total_projects,
    },
    by_reference: stats.by_reference,
    by_project: stats.by_project,
    by_author: stats.by_author,
    recent_comments: feed.items,
    newest_comment_at: stats.newest_comment_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/comments/overview` request. */
export function commentDomainOverviewQueryParams(
  options: CommentDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}

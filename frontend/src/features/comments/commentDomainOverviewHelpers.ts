/**
 * Display models for the authoritative comment-domain overview (C500/C502/C503
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/comments/stats` and `/comments/feed` endpoints read, so the
 * comment snapshot cannot drift from those views — this module mirrors that by
 * reusing their canonical display helpers (`commentStatsHelpers` and
 * `commentFeedHelpers`). Every value rendered by `CommentDomainOverviewPanel` is
 * derived here so JSX stays free of inline derivation and both transports render
 * identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_comments` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope. The overview is scoped by project (matching
 * `/comments/overview?project_id=`); an unknown project is a normalized 404
 * resolved to `undefined` by the query layer, never a rendered error here.
 */

import type { CommentDomainOverviewOptions } from "../../lib/commentDomainOverview";
import type {
  CommentDomainOverview,
  CommentFeed,
  CommentStats,
} from "../../lib/types";
import {
  commentAuthorRows,
  commentProjectRows,
  commentReferenceRows,
  commentStatsCards,
  commentStatsGeneratedAtLabel,
  hasCommentStatsData,
  type CommentAuthorRow,
  type CommentProjectRow,
  type CommentReferenceRow,
  type CommentStatsCard,
} from "./commentStatsHelpers";
import { commentFeedRows, type CommentFeedRow } from "./commentFeedHelpers";

/** Default bounded page of recent comments (mirrors `lib/commentDomainOverview`). */
export const DEFAULT_COMMENT_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-comment list. */
export const COMMENT_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildCommentDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): CommentDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `CommentStats` view model so the card, reference, project, author and recency
 * helpers can be reused unchanged (and stay consistent with the stats panel).
 */
export function commentDomainOverviewAsStats(
  overview?: CommentDomainOverview | null,
): CommentStats {
  return {
    total_comments: nonNegativeCount(overview?.counts?.total_comments),
    total_authors: nonNegativeCount(overview?.counts?.total_authors),
    total_projects: nonNegativeCount(overview?.counts?.total_projects),
    by_reference: overview?.by_reference ?? [],
    by_project: overview?.by_project ?? [],
    by_author: overview?.by_author ?? [],
    newest_comment_at: overview?.newest_comment_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_comments` page onto the canonical
 * `CommentFeed` view model so the recent rows reuse the feed panel's labels and
 * recency. `total` is the whole-scope comment count, never the page size.
 */
export function commentDomainOverviewAsFeed(
  overview?: CommentDomainOverview | null,
): CommentFeed {
  return {
    items: overview?.recent_comments ?? [],
    total: nonNegativeCount(overview?.counts?.total_comments),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The authoritative comment cards plus the number of recent comments actually
 * present in this bounded page.
 */
export function commentDomainOverviewStatRows(
  overview?: CommentDomainOverview | null,
  now: number = Date.now(),
): CommentStatsCard[] {
  return [
    ...commentStatsCards(commentDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_comments ?? []).length),
      hint: "Comments in this page",
    },
  ];
}

/** Zero-filled asset/project reference distribution, shared with the stats panel. */
export function commentDomainOverviewReferenceRows(
  overview?: CommentDomainOverview | null,
): CommentReferenceRow[] {
  return commentReferenceRows(commentDomainOverviewAsStats(overview));
}

/** Descending per-project comment/author activity, shared with the stats panel. */
export function commentDomainOverviewProjectRows(
  overview?: CommentDomainOverview | null,
  projectNames: Readonly<Record<string, string>> = {},
): CommentProjectRow[] {
  return commentProjectRows(commentDomainOverviewAsStats(overview), projectNames);
}

/** Per-author comment counts in the backend's deterministic order. */
export function commentDomainOverviewAuthorRows(
  overview?: CommentDomainOverview | null,
): CommentAuthorRow[] {
  return commentAuthorRows(commentDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent comments, shared with the feed panel. */
export function commentDomainOverviewRecentRows(
  overview?: CommentDomainOverview | null,
  now: number = Date.now(),
): readonly CommentFeedRow[] {
  return commentFeedRows(commentDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or has no comment activity. */
export function hasCommentDomainOverviewData(
  overview?: CommentDomainOverview | null,
): boolean {
  return hasCommentStatsData(commentDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function commentDomainOverviewGeneratedAtLabel(
  overview?: CommentDomainOverview | null,
  now: number = Date.now(),
): string {
  return commentStatsGeneratedAtLabel(commentDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope comment counters. */
export function commentDomainOverviewSummary(overview?: CommentDomainOverview | null): string {
  const stats = commentDomainOverviewAsStats(overview);
  return `${stats.total_comments} comments · ${stats.total_authors} authors · ${stats.total_projects} projects`;
}

/** Scope-aware empty-state copy for the overview. */
export function commentDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Comments added to this project will appear here with counts, breakdowns and the newest entries."
    : "Collaboration comments will appear here across every project in the workspace with counts, breakdowns and the newest entries.";
}

/** Chip label for a recent-page size. */
export function commentDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}

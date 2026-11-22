/**
 * Authoritative comment-domain overview contracts.
 * Mirrors backend/app/schemas/comment_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { CommentFeedItem } from "./commentFeed";
import type {
  CommentAuthorCount,
  CommentProjectCount,
  CommentReferenceCount,
} from "./commentStats";

/** Whole-scope comment totals derived from the authoritative comment store. */
export interface CommentDomainOverviewCounts {
  total_comments: number;
  total_authors: number;
  total_projects: number;
}

/** A comment-domain dashboard snapshot: stats-shared totals/breakdowns + recent comments. */
export interface CommentDomainOverview {
  counts: CommentDomainOverviewCounts;
  by_reference?: CommentReferenceCount[];
  by_project?: CommentProjectCount[];
  by_author?: CommentAuthorCount[];
  recent_comments?: CommentFeedItem[];
  newest_comment_at?: Timestamp | null;
  generated_at: Timestamp;
}

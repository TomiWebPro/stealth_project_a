/**
 * Authoritative workspace comment-board contracts.
 * Mirrors backend/app/schemas/workspace_comments.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { CommentOverviewCounts } from "./commentOverview";
import type { CommentReference, CommentReferenceCount } from "./commentStats";

/** One comment in the workspace board, derived from the authoritative stores. */
export interface WorkspaceCommentRow {
  comment_id: Uuid;
  project_id: Uuid;
  project_name: string;
  asset_id?: Uuid | null;
  author_id: Uuid;
  body: string;
  created_at: Timestamp;
  reference: CommentReference;
  counts: CommentOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-comment snapshots. */
export interface WorkspaceCommentBoard {
  comments?: WorkspaceCommentRow[];
  total: number;
  by_reference?: CommentReferenceCount[];
  generated_at: Timestamp;
}

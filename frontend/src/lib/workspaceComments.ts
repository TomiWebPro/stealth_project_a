/**
 * Authoritative workspace comment-board derivation + query helpers.
 *
 * The backend (`WorkspaceCommentsRepository`) keeps no second index: it pages
 * over the authoritative `COMMENTS` store and composes every row from the
 * canonical `CommentOverviewRepository.overview` derivation, so the board cannot
 * drift from `/comments/{id}/overview`. `total` and the zero-filled
 * `by_reference` breakdown describe the whole filtered scope and are never
 * bounded by `limit`; only `comments` is a bounded newest-first page with a
 * deterministic `(created_at, id)` tie-break.
 *
 * `lib/workspaceComments` reproduces that composition from the shared mock seeds
 * — reusing the same single-comment overview helper and the canonical
 * `CommentReference` literal as `/comments/stats` — so mock mode stays at parity
 * with the live `/workspace/comments` endpoint and the parity guard can drive
 * both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { COMMENT_REFERENCES } from "./commentStats";
import {
  deriveCommentOverview,
  type CommentOverviewSeeds,
} from "./commentOverview";
import type {
  CommentReference,
  CommentReferenceCount,
  WorkspaceCommentBoard,
  WorkspaceCommentRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/comments` endpoint. */
export interface WorkspaceCommentBoardOptions {
  readonly reference?: CommentReference;
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceCommentBoardSeeds extends CommentOverviewSeeds {}

export const DEFAULT_WORKSPACE_COMMENT_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's literal `reference` filter, optional-UUID `project_id` and
 * `limit` bounds (ge=1, le=100) so mock and live fail identically with the shared
 * normalized 422 envelope. An unknown project id is a 404 checked by the fetch
 * layer.
 */
export function validateWorkspaceCommentBoardArgs(
  options: WorkspaceCommentBoardOptions = {},
): void {
  const { reference, projectId, limit } = options;
  if (reference !== undefined && !COMMENT_REFERENCES.includes(reference)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid comment reference.",
      details: [{ field: "reference", message: "reference must be a valid comment reference" }],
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
      message: "Comment board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: apply the optional
 * project scope, reverse sort by `(created_at, id)`, resolve each comment's
 * reference category from its asset scope, apply the optional reference filter,
 * count the whole filtered scope before the page, then compose bounded rows from
 * the canonical single-comment overview derivation (without its recent page).
 * Empty stores yield a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceCommentBoard(
  seeds: WorkspaceCommentBoardSeeds,
  options: WorkspaceCommentBoardOptions = {},
): WorkspaceCommentBoard {
  const { reference, projectId, limit = DEFAULT_WORKSPACE_COMMENT_BOARD_LIMIT } = options;

  const scoped = seeds.comments
    .filter((comment) => projectId === undefined || comment.project_id === projectId)
    .sort(
      (a, b) =>
        b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
    );

  // A comment's reference bucket is derived from its asset scope; compute it once
  // for every comment in scope so filtering, breakdown and rows agree without
  // re-deriving it per stage.
  const referenceOf = new Map<string, CommentReference>(
    scoped.map((comment) => [comment.id, comment.asset_id != null ? "asset" : "project"]),
  );

  const filtered =
    reference === undefined
      ? scoped
      : scoped.filter((comment) => referenceOf.get(comment.id) === reference);

  const referenceCounts = new Map<CommentReference, number>();
  for (const current of COMMENT_REFERENCES) referenceCounts.set(current, 0);
  for (const comment of filtered) {
    const current = referenceOf.get(comment.id)!;
    referenceCounts.set(current, (referenceCounts.get(current) ?? 0) + 1);
  }

  const comments: WorkspaceCommentRow[] = filtered.slice(0, limit).map((comment) => {
    const overview = deriveCommentOverview(comment.id, seeds, { recentLimit: 0 });
    return {
      comment_id: overview.comment_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      asset_id: overview.asset_id,
      author_id: overview.author_id,
      body: overview.body,
      created_at: overview.created_at,
      reference: overview.reference,
      counts: overview.counts,
    };
  });

  const byReference: CommentReferenceCount[] = COMMENT_REFERENCES.map((current) => ({
    reference: current,
    count: referenceCounts.get(current) ?? 0,
  }));

  return {
    comments,
    total: filtered.length,
    by_reference: byReference,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/comments` request. */
export function workspaceCommentBoardQueryParams(
  options: WorkspaceCommentBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    reference: options.reference,
    project_id: options.projectId,
    limit: options.limit,
  };
}

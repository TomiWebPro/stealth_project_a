/**
 * Display models for the authoritative workspace comment board (C599 backend /
 * C601 mocks / C602 CI follow-up). Every value rendered by
 * `WorkspaceCommentBoardPanel` is derived here from the raw
 * `WorkspaceCommentBoard` payload so loading/error/missing/empty/populated states
 * stay consistent across mock and live transports and the JSX stays free of
 * inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Reference labels, tones and the zero-filled
 * breakdown order are reused from the canonical comment-stats helper and the
 * `COMMENT_REFERENCES` literal behind `/workspace/comments`, while row badges
 * reuse the canonical single-comment overview view model — so this view cannot
 * drift from `/comments/feed`, `/comments/{id}/overview` or `/comments/stats`.
 */

import { COMMENT_REFERENCES } from "../../lib/commentStats";
import type { WorkspaceCommentBoardOptions } from "../../lib/workspaceComments";
import { DEFAULT_WORKSPACE_COMMENT_BOARD_LIMIT } from "../../lib/workspaceComments";
import type {
  CommentOverviewCounts,
  CommentReference,
  WorkspaceCommentBoard,
  WorkspaceCommentRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { commentBodyPreview, shortIdLabel } from "./commentFeedHelpers";
import {
  commentOverviewReferenceLabel,
  commentOverviewReferenceTone,
} from "./commentOverviewHelpers";
import {
  COMMENT_REFERENCE_LABELS,
  COMMENT_REFERENCE_TONES,
} from "./commentStatsHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_COMMENT_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Reference chips offered above the board; `undefined` means "all references". */
export const WORKSPACE_COMMENT_BOARD_REFERENCE_FILTERS: readonly (CommentReference | undefined)[] = [
  undefined,
  ...COMMENT_REFERENCES,
];

/** Hook query options from the active reference filter, project scope and page size. */
export function buildWorkspaceCommentBoardOptions(
  reference?: CommentReference,
  projectId?: string,
  limit: number = DEFAULT_WORKSPACE_COMMENT_BOARD_LIMIT,
): WorkspaceCommentBoardOptions {
  return {
    ...(reference ? { reference } : {}),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined | null): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  if (/[^aeiou]y$/.test(noun)) return `${value} ${noun.slice(0, -1)}ies`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/** Friendly label for a filter chip (`undefined` is the unfiltered "All" chip). */
export function workspaceCommentBoardReferenceChipLabel(
  reference: CommentReference | undefined,
): string {
  return reference ? COMMENT_REFERENCE_LABELS[reference] ?? reference : "All";
}

/**
 * Compact per-comment count line derived from the canonical single-comment
 * overview counts. All four buckets are shown (they are never bounded by the
 * page) and missing payloads render as an entirely zero-filled line.
 */
export function workspaceCommentBoardCountsLabel(row?: WorkspaceCommentRow): string {
  const counts: CommentOverviewCounts | undefined = row?.counts;
  return [
    plural(count(counts?.project_comments), "project comment"),
    plural(count(counts?.project_authors), "author"),
    plural(count(counts?.project_assets), "asset"),
    plural(count(counts?.thread_comments), "thread reply"),
  ].join(" · ");
}

/** Render-ready row for one comment on the board. */
export interface WorkspaceCommentBoardRowModel {
  readonly id: string;
  readonly commentId: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly assetId: string | null;
  readonly hasAsset: boolean;
  readonly assetLabel: string;
  readonly authorLabel: string;
  readonly referenceLabel: string;
  readonly referenceTone: BadgeTone;
  readonly body: string;
  readonly bodyPreview: string;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspaceCommentBoardRows(
  board?: WorkspaceCommentBoard,
  now: number = Date.now(),
): readonly WorkspaceCommentBoardRowModel[] {
  const comments: readonly WorkspaceCommentRow[] = board?.comments ?? [];
  return comments.map((row) => {
    const assetId = row.asset_id ?? null;
    return {
      id: row.comment_id,
      commentId: row.comment_id,
      projectId: row.project_id,
      projectName: row.project_name?.trim() || "Unknown project",
      assetId,
      hasAsset: Boolean(assetId),
      assetLabel: assetId ? shortIdLabel(assetId, "Asset") : "",
      authorLabel: shortIdLabel(row.author_id, "Author"),
      referenceLabel: commentOverviewReferenceLabel(row.reference),
      referenceTone: commentOverviewReferenceTone(row.reference),
      body: row.body,
      bodyPreview: commentBodyPreview(row.body),
      countsLabel: workspaceCommentBoardCountsLabel(row),
      timestamp: row.created_at,
      relativeTime: formatRelative(row.created_at, now),
    };
  });
}

export interface WorkspaceCommentBoardBreakdownChip {
  readonly key: CommentReference;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled reference-category breakdown describing the whole filtered scope. */
export function workspaceCommentBoardReferenceBreakdown(
  board?: WorkspaceCommentBoard,
): readonly WorkspaceCommentBoardBreakdownChip[] {
  const buckets = board?.by_reference ?? [];
  return COMMENT_REFERENCES.map((reference) => ({
    key: reference,
    label: COMMENT_REFERENCE_LABELS[reference] ?? reference,
    count: count(buckets.find((bucket) => bucket?.reference === reference)?.count),
    tone: COMMENT_REFERENCE_TONES[reference] ?? "neutral",
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceCommentBoardSummary(
  rows: readonly WorkspaceCommentBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No comments";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "comment")} in scope · latest in ${rows[0]?.projectName ?? "—"}`;
}

/** True when the snapshot carries any comment (the whole-scope count is authoritative). */
export function hasWorkspaceCommentBoardData(board?: WorkspaceCommentBoard): boolean {
  return count(board?.total) > 0 || (board?.comments?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceCommentBoardEmptyDescription(
  referenceFiltered: boolean,
  projectScoped: boolean,
): string {
  if (referenceFiltered) {
    return "No comments match this reference filter. Try a different reference or clear it.";
  }
  return projectScoped
    ? "Comments added to this project will appear here."
    : "Collaboration comments will appear here as teammates post updates.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceCommentBoardGeneratedAtLabel(
  board?: WorkspaceCommentBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

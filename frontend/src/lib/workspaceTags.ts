/**
 * Authoritative workspace tag-board derivation + query helpers (C696 follow-up
 * to the backend `GET /workspace/tags` board).
 *
 * The backend (`WorkspaceTagsRepository`) keeps no second index: it pages over
 * the same authoritative tag feed that backs `/tags/feed` and composes every
 * row from the canonical `TagOverviewRepository.overview` derivation, so a board
 * row cannot drift from `/tags/{tag}/overview`. The zero-filled `by_project`
 * breakdown is taken verbatim from the canonical tag-stats derivation
 * (`/tags/stats`) for the same optional `project_id` scope. Every read is fresh
 * on every call.
 *
 * Rows follow the feed's deterministic descending-recency order with a
 * case-insensitive tag tie-break. The optional `project_id` narrows ONLY the
 * `by_project` breakdown; the tag list, each row's counts and the whole-scope
 * `total` stay unfiltered so they agree with `/tags/feed` and the single-tag
 * overview (the same precedent as `location`/`status` on the capability board).
 * `total` and the breakdown are never bounded by `limit` — only `tags` is a
 * bounded page. An unknown project uses the shared 404 envelope and a malformed
 * id or out-of-range `limit` uses the shared 422 envelope on both transports.
 */

import { ApiError } from "../api/client";
import { deriveTagFeed } from "./tagFeed";
import { deriveTagOverview } from "./tagOverview";
import { deriveTagStats } from "./tagStats";
import type { Asset, Project, WorkspaceTagBoard, WorkspaceTagRow } from "./types";

/** Optional scope + page bound mirrored from the authoritative `/workspace/tags` endpoint. */
export interface WorkspaceTagBoardOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceTagBoardSeeds {
  readonly assets: readonly Asset[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_WORKSPACE_TAG_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;

/**
 * Mirror the router's optional-UUID `project_id` and `limit` bounds (ge=1,
 * le=100) so mock and live fail identically with the shared normalized 422
 * envelope. An unknown-but-valid project is a 404 raised by the canonical
 * tag-stats derivation inside {@link deriveWorkspaceTags}.
 */
export function validateWorkspaceTagBoardArgs(options: WorkspaceTagBoardOptions = {}): void {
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
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Tag board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: page the unfiltered,
 * unbounded canonical tag feed, compose each row from the canonical single-tag
 * overview, and take the (optionally project-scoped) zero-filled `by_project`
 * breakdown verbatim from the canonical tag-stats derivation. An empty asset
 * set yields a zero-filled board with an empty page (never an error); an unknown
 * project scope is a 404 matching `/tags/stats`.
 */
export function deriveWorkspaceTags(
  seeds: WorkspaceTagBoardSeeds,
  options: WorkspaceTagBoardOptions = {},
): WorkspaceTagBoard {
  const { projectId, limit = DEFAULT_WORKSPACE_TAG_BOARD_LIMIT } = options;

  // Rows and total are deliberately unfiltered/unbounded: they must agree with
  // /tags/feed and /tags/{tag}/overview. Only the breakdown honours the scope.
  const feed = deriveTagFeed(seeds, { limit: Number.MAX_SAFE_INTEGER });
  const stats = deriveTagStats(seeds, { ...(projectId !== undefined ? { projectId } : {}) });

  const tags: WorkspaceTagRow[] = (feed.items ?? []).slice(0, limit).map((item) => {
    const overview = deriveTagOverview(item.tag, seeds);
    return {
      tag: item.tag,
      asset_count: item.asset_count,
      project_count: item.project_count,
      newest_asset_at: item.newest_asset_at,
      counts: overview.counts,
    };
  });

  return {
    tags,
    total: feed.total,
    by_project: stats.by_project,
    generated_at: seeds.now,
  };
}

/** Canonical mirrored wire types, re-exported for the transports and screens. */
export type { WorkspaceTagBoard, WorkspaceTagRow } from "./types";

/** Query-string values for the live `/workspace/tags` request. */
export function workspaceTagBoardQueryParams(
  options: WorkspaceTagBoardOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}

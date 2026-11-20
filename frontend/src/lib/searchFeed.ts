/**
 * Authoritative search-index feed derivation + query helpers (C302 follow-up).
 *
 * The backend (`SearchFeedRepository`) keeps no second index: it derives a
 * newest-first, workspace-wide feed fresh from the same authoritative
 * project/asset/conversation stores `/search` ranks and `/search/stats`
 * aggregates — so the feed can never drift from either view. Soft-deleted assets
 * are excluded exactly as those endpoints do, project display names are joined
 * from the authoritative project store with a stable "Unknown project" fallback,
 * and ordering is by descending `(updated_at, kind, id)` for a deterministic
 * wire shape across both storage adapters. `total` counts the whole filtered
 * feed before the `limit` page.
 *
 * `lib/searchFeed` reproduces that derivation over the same seeds so mock mode
 * stays at feature parity with live mode and the parity guard can drive both
 * transports over identical data. Invalid filter values and page bounds use the
 * shared 422 envelope, matching the router's query validation, and an unknown
 * `project_id` is normalized to a 404 by the fetch.
 */

import { ApiError } from "../api/client";
import type {
  Asset,
  Conversation,
  Project,
  SearchFeed,
  SearchFeedItem,
  SearchResultKind,
} from "./types";

/** Optional scope/filters/page bound mirrored from the authoritative `/search/feed` endpoint. */
export interface SearchFeedOptions {
  readonly projectId?: string;
  readonly kind?: SearchResultKind;
  readonly limit?: number;
}

/** Canonical search kinds in their documented order, matching `get_args(SearchResultKind)`. */
export const SEARCH_FEED_KINDS: readonly SearchResultKind[] = ["project", "asset", "conversation"];

const KIND_ORDER: Record<SearchResultKind, number> = {
  project: 0,
  asset: 1,
  conversation: 2,
};

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const UNKNOWN_PROJECT_NAME = "Unknown project";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id`, optional enum `kind` and
 * bounded `limit` validation so mock and live fail identically with the shared
 * error envelope. An unknown (but well-formed) project is checked against the
 * project seeds by the mock fetch and raises a normalized 404, matching
 * `projects.get_or_raise` on the backend.
 */
export function validateSearchFeedArgs(options: SearchFeedOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.kind !== undefined && !SEARCH_FEED_KINDS.includes(options.kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid search result kind.",
      details: [{ field: "kind", message: "kind must be one of project, asset, conversation" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Feed limit must be between 1 and 200.",
      details: [{ field: "limit", message: "limit must be between 1 and 200" }],
    });
  }
}

interface RankedRow {
  readonly updatedAt: string;
  readonly kindOrder: number;
  readonly id: string;
  readonly item: SearchFeedItem;
}

/**
 * Python-compatible descending `(updated_at, kind, id)` comparison. The backend
 * sorts ascending on that tuple then reverses, so ties break on descending kind
 * order and then descending id — reproduced exactly here.
 */
function compareNewest(a: RankedRow, b: RankedRow): number {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? -1 : 1;
  if (a.kindOrder !== b.kindOrder) return a.kindOrder > b.kindOrder ? -1 : 1;
  if (a.id !== b.id) return a.id > b.id ? -1 : 1;
  return 0;
}

/**
 * Derive the feed exactly as the backend repository does: a scoped project is
 * itself the only project document, assets exclude soft deletions, all three
 * document kinds are narrowed to the same scope, `kind` filters each slice, and
 * each is projected with its joined project name. Rows are ordered newest-first
 * with deterministic ties, the `limit` page is applied last, and `total` counts
 * the whole filtered feed before paging. An empty scope yields an empty feed
 * (never an error).
 */
export function deriveSearchFeed(
  projects: readonly Project[],
  assets: readonly Asset[],
  conversations: readonly Conversation[],
  now: string,
  options: SearchFeedOptions = {},
): SearchFeed {
  const { limit = DEFAULT_LIMIT, kind } = options;
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const scopedProjects = options.projectId
    ? projects.filter((project) => project.id === options.projectId)
    : projects;
  const rows: RankedRow[] = [];

  if (kind === undefined || kind === "project") {
    for (const project of scopedProjects) {
      rows.push({
        updatedAt: project.updated_at,
        kindOrder: KIND_ORDER.project,
        id: project.id,
        item: {
          kind: "project",
          id: project.id,
          title: project.name,
          subtitle: project.description ?? null,
          project_id: project.id,
          project_name: project.name,
          updated_at: project.updated_at,
        },
      });
    }
  }

  if (kind === undefined || kind === "asset") {
    for (const asset of assets) {
      if (asset.status === "deleted") continue;
      if (options.projectId && asset.project_id !== options.projectId) continue;
      rows.push({
        updatedAt: asset.updated_at,
        kindOrder: KIND_ORDER.asset,
        id: asset.id,
        item: {
          kind: "asset",
          id: asset.id,
          title: asset.name,
          subtitle: asset.type,
          project_id: asset.project_id,
          project_name: projectNames.get(asset.project_id) ?? UNKNOWN_PROJECT_NAME,
          updated_at: asset.updated_at,
        },
      });
    }
  }

  if (kind === undefined || kind === "conversation") {
    for (const conversation of conversations) {
      if (options.projectId && conversation.project_id !== options.projectId) continue;
      rows.push({
        updatedAt: conversation.updated_at,
        kindOrder: KIND_ORDER.conversation,
        id: conversation.id,
        item: {
          kind: "conversation",
          id: conversation.id,
          title: conversation.title,
          subtitle: null,
          project_id: conversation.project_id,
          project_name: projectNames.get(conversation.project_id) ?? UNKNOWN_PROJECT_NAME,
          updated_at: conversation.updated_at,
        },
      });
    }
  }

  rows.sort(compareNewest);
  const items = rows.map((row) => row.item);
  return { items: items.slice(0, limit), total: items.length, generated_at: now };
}

/** Query-string values for the live `/search/feed` request. */
export function searchFeedQueryParams(
  options: SearchFeedOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, kind: options.kind, limit: options.limit };
}

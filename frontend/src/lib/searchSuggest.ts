/**
 * Authoritative cross-domain search autocomplete derivation + query helpers
 * (C353 follow-up).
 *
 * The backend (`SearchSuggestRepository`) keeps no second index: it derives
 * compact suggestions fresh from the same authoritative project/asset/
 * conversation stores `/search` ranks, reusing its `_score`/`_KIND_ORDER`
 * verbatim so a suggestion always expands into the same full result and the two
 * rankings cannot drift. Soft-deleted assets are excluded exactly as `/search`
 * does, ordering is deterministic `(-score, kind order, insertion order)`, and
 * `total` counts every match in scope before the bounded `limit` page.
 *
 * `lib/searchSuggest` reproduces that derivation over the same seeds so mock
 * mode stays at feature parity with live mode and the parity guard can drive
 * both transports over identical data. Router-style 422 validation keeps the
 * error states identical, and a blank query yields an empty page (never an
 * error) matching the repository's direct-call behaviour.
 */

import { ApiError } from "../api/client";
import type {
  Asset,
  Conversation,
  Project,
  SearchResultKind,
  SearchSuggestItem,
  SearchSuggestResponse,
} from "./types";

/** Optional filters mirrored from the authoritative `/search/suggest` endpoint. */
export interface SearchSuggestOptions {
  readonly kind?: SearchResultKind;
  readonly limit?: number;
}

const KIND_ORDER: Record<SearchResultKind, number> = {
  project: 0,
  asset: 1,
  conversation: 2,
};

const VALID_KINDS: readonly SearchResultKind[] = ["project", "asset", "conversation"];
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

/** Case-insensitive substring score in `(0, 1]`; `0` means no match (prefix ≈ 1). */
function score(text: string | null | undefined, needle: string): number {
  if (!text) return 0;
  const haystack = text.toLowerCase();
  const index = haystack.indexOf(needle);
  if (index < 0) return 0;
  return round4(1 - index / (haystack.length + 1));
}

/**
 * Mirror the router's 422 validation so mock and live fail identically: blank
 * or over-long `q`, an unknown `kind`, and an out-of-range `limit` are rejected
 * with the same normalized error. Whitespace-only queries are *not* rejected
 * (they pass FastAPI's `min_length=1`); they simply return no suggestions.
 */
export function validateSearchSuggestArgs(
  query: string,
  options: SearchSuggestOptions = {},
): void {
  if (query.length < 1 || query.length > 200) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Search query must be between 1 and 200 characters.",
    });
  }
  if (options.kind !== undefined && !VALID_KINDS.includes(options.kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid search result kind.",
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Suggestion limit must be between 1 and 50.",
    });
  }
}

interface RankedRow {
  readonly negScore: number;
  readonly kindOrder: number;
  readonly sequence: number;
  readonly item: SearchSuggestItem;
}

/**
 * Derive ranked suggestions exactly as the backend repository does, using the
 * same scoring (asset tags count at 75% of a name match), soft-delete exclusion,
 * kind/insertion tie-breaks and round-four scores as the full `/search` ranking.
 * Deleted assets are skipped *before* the sequence counter advances so
 * tie-breaks stay identical to the full search result list.
 */
export function deriveSearchSuggest(
  query: string,
  projects: readonly Project[],
  assets: readonly Asset[],
  conversations: readonly Conversation[],
  options: SearchSuggestOptions = {},
): SearchSuggestResponse {
  const needle = query.trim().toLowerCase();
  const limit = options.limit ?? DEFAULT_LIMIT;
  const kind = options.kind;
  if (!needle) return { query, suggestions: [], total: 0 };

  const ranked: RankedRow[] = [];
  let sequence = 0;

  if (kind === undefined || kind === "project") {
    for (const project of projects) {
      const value = score(project.name, needle);
      if (value) {
        ranked.push({
          negScore: -value,
          kindOrder: KIND_ORDER.project,
          sequence,
          item: {
            kind: "project",
            id: project.id,
            label: project.name,
            sublabel: project.description ?? null,
            score: value,
          },
        });
      }
      sequence += 1;
    }
  }

  if (kind === undefined || kind === "asset") {
    for (const asset of assets) {
      if (asset.status === "deleted") continue;
      const nameScore = score(asset.name, needle);
      const tagScore = score((asset.tags ?? []).join(" "), needle) * 0.75;
      const value = round4(Math.max(nameScore, tagScore));
      if (value) {
        ranked.push({
          negScore: -value,
          kindOrder: KIND_ORDER.asset,
          sequence,
          item: {
            kind: "asset",
            id: asset.id,
            label: asset.name,
            sublabel: asset.type,
            score: value,
          },
        });
      }
      sequence += 1;
    }
  }

  if (kind === undefined || kind === "conversation") {
    const owners = new Map(projects.map((project) => [project.id, project]));
    for (const conversation of conversations) {
      const value = score(conversation.title, needle);
      if (value) {
        ranked.push({
          negScore: -value,
          kindOrder: KIND_ORDER.conversation,
          sequence,
          item: {
            kind: "conversation",
            id: conversation.id,
            label: conversation.title,
            sublabel: owners.get(conversation.project_id)?.name ?? null,
            score: value,
          },
        });
      }
      sequence += 1;
    }
  }

  ranked.sort(
    (a, b) => a.negScore - b.negScore || a.kindOrder - b.kindOrder || a.sequence - b.sequence,
  );
  return {
    query,
    suggestions: ranked.slice(0, limit).map((row) => row.item),
    total: ranked.length,
  };
}

/** Query-string values for the live `/search/suggest` request. */
export function searchSuggestQueryParams(
  query: string,
  options: SearchSuggestOptions = {},
): Record<string, string | number | undefined> {
  return { q: query, kind: options.kind, limit: options.limit };
}

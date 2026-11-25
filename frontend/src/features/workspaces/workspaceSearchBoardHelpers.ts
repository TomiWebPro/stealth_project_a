/**
 * Display models for the authoritative workspace search board (C675 backend /
 * C677 mocks / C678 CI follow-up). Every value rendered by
 * `WorkspaceSearchBoardPanel` is derived here from the raw `WorkspaceSearchBoard`
 * payload so loading/error/missing/empty/populated states stay consistent across
 * mock and live transports and the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Row kind labels/tones and deep links reuse
 * the canonical search-feed helpers, each row's whole-scope counts reuse the
 * single-document-overview derivation and the zero-filled `by_kind` breakdown
 * reuses the canonical search-stats projection, so this board cannot drift from
 * `/search/feed`, `/search/{kind}/{id}/overview` or `/search/stats`.
 */

import { formatRelative } from "../home/format";
import {
  SEARCH_FEED_KIND_FILTERS,
  searchFeedNavigation,
  type SearchFeedNavigation,
} from "../search/searchFeedHelpers";
import {
  searchOverviewProjectDocuments,
  searchOverviewWorkspaceDocuments,
} from "../search/searchOverviewHelpers";
import {
  searchKindLabel,
  searchKindRows,
  searchKindTone,
  type SearchKindRow,
} from "../search/searchStatsHelpers";
import {
  DEFAULT_WORKSPACE_SEARCH_BOARD_LIMIT,
  type WorkspaceSearchBoardOptions,
} from "../../lib/workspaceSearch";
import type {
  Project,
  SearchOverview,
  SearchOverviewCounts,
  SearchResultKind,
  SearchStats,
  WorkspaceSearchBoard,
  WorkspaceSearchRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_SEARCH_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Kind filter chips, prefixed by an "all kinds" sentinel; reuses the canonical feed list. */
export const WORKSPACE_SEARCH_BOARD_KIND_FILTERS = SEARCH_FEED_KIND_FILTERS;

/** Hook query options from the active project/kind scopes and page size. */
export function buildWorkspaceSearchBoardOptions(
  projectId: string | undefined,
  kind: SearchResultKind | "all",
  limit: number = DEFAULT_WORKSPACE_SEARCH_BOARD_LIMIT,
): WorkspaceSearchBoardOptions {
  const trimmed = projectId?.trim();
  return {
    ...(trimmed ? { projectId: trimmed } : {}),
    ...(kind === "all" ? {} : { kind }),
    limit,
  };
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

function plural(value: number, singular: string): string {
  return `${value} ${value === 1 ? singular : `${singular}s`}`;
}

const UNKNOWN_PROJECT = "Unknown project";
const NO_SUBTITLE = "—";

/** Whole-scope project chips; `projectId: undefined` is the unscoped "All" chip. */
export interface WorkspaceSearchBoardScopeChip {
  readonly key: string;
  readonly label: string;
  readonly projectId: string | undefined;
}

/** Build the project-scope chips from the authoritative project list, deduplicated by id. */
export function workspaceSearchBoardScopeChips(
  projects: readonly Project[] | undefined,
): readonly WorkspaceSearchBoardScopeChip[] {
  const chips: WorkspaceSearchBoardScopeChip[] = [
    { key: "all", label: "All projects", projectId: undefined },
  ];
  const seen = new Set<string>();
  for (const project of projects ?? []) {
    if (!project || typeof project.id !== "string" || !project.id) continue;
    if (seen.has(project.id)) continue;
    seen.add(project.id);
    const name = typeof project.name === "string" ? project.name.trim() : "";
    chips.push({
      key: project.id,
      label: name || project.id,
      projectId: project.id,
    });
  }
  return chips;
}

/**
 * Wrap a row's overview-shared count block into the canonical `SearchOverview`
 * shape so the single-document-overview zero-fill can format it. Only the counts
 * are read; identity fields are placeholders and never rendered.
 */
function countsAsOverview(counts?: SearchOverviewCounts | null): SearchOverview {
  return {
    kind: "project",
    id: "",
    title: "",
    updated_at: "",
    counts: counts ?? { project_documents: 0, workspace_documents: 0 },
    generated_at: "",
  };
}

/**
 * Compact overview-shared count line for one board row. Reuses the canonical
 * single-document-overview zero-fill so the project/workspace document counts
 * agree with `/search/{kind}/{id}/overview` (only formatting is local).
 */
export function workspaceSearchBoardCountsLabel(
  counts?: SearchOverviewCounts | null,
): string {
  const overview = countsAsOverview(counts);
  return `${plural(searchOverviewProjectDocuments(overview), "project document")} · ${plural(
    searchOverviewWorkspaceDocuments(overview),
    "workspace document",
  )}`;
}

/** Human label for a canonical document kind (reuses the search-stats view). */
export function workspaceSearchBoardKindLabel(kind: SearchResultKind): string {
  return searchKindLabel(kind);
}

/** Badge tone for a canonical document kind (reuses the search-stats view). */
export function workspaceSearchBoardKindTone(kind: SearchResultKind): BadgeTone {
  return searchKindTone(kind);
}

/** Render-ready row for one searchable document in the workspace board. */
export interface WorkspaceSearchBoardRowModel {
  /** Stable React key (`kind:id`), unique even if two kinds share an entity id. */
  readonly key: string;
  readonly entityId: string;
  readonly kind: SearchResultKind;
  readonly kindLabel: string;
  readonly kindTone: BadgeTone;
  readonly title: string;
  readonly subtitle: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly updatedAt: string;
  readonly relativeTime: string;
  readonly countsLabel: string;
}

/**
 * Map the canonical board page into render-ready rows, preserving wire order.
 * Malformed ids are skipped and duplicate `kind:id` pairs collapse so React
 * keys stay stable; missing identity fields get render-safe fallbacks. Kind
 * labels/tones reuse the feed/stats views and the activity counts reuse the
 * single-document-overview derivation.
 */
export function workspaceSearchBoardRows(
  board?: WorkspaceSearchBoard,
  now: number = Date.now(),
): readonly WorkspaceSearchBoardRowModel[] {
  const documents: readonly WorkspaceSearchRow[] = board?.documents ?? [];
  const seen = new Set<string>();
  const rows: WorkspaceSearchBoardRowModel[] = [];
  for (const row of documents) {
    if (!row || typeof row.id !== "string" || !row.id) continue;
    const kind = row.kind;
    if (kind !== "project" && kind !== "asset" && kind !== "conversation") continue;
    const key = `${kind}:${row.id}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const updatedAt = typeof row.updated_at === "string" ? row.updated_at : "";
    rows.push({
      key,
      entityId: row.id,
      kind,
      kindLabel: workspaceSearchBoardKindLabel(kind),
      kindTone: workspaceSearchBoardKindTone(kind),
      title: typeof row.title === "string" ? row.title : "",
      subtitle: typeof row.subtitle === "string" ? row.subtitle.trim() || NO_SUBTITLE : NO_SUBTITLE,
      projectId: typeof row.project_id === "string" ? row.project_id : "",
      projectName:
        typeof row.project_name === "string" && row.project_name.trim()
          ? row.project_name.trim()
          : UNKNOWN_PROJECT,
      updatedAt,
      relativeTime: formatRelative(updatedAt, now),
      countsLabel: workspaceSearchBoardCountsLabel(row.counts),
    });
  }
  return rows;
}

/**
 * Project the board's whole-scope metadata onto the canonical `SearchStats`
 * view so the zero-filled kind breakdown can be reused unchanged (and stay
 * consistent with the search-stats panel). `total` and `by_kind` always describe
 * the whole filtered scope, never the bounded `documents` page.
 */
export function workspaceSearchBoardAsStats(board?: WorkspaceSearchBoard): SearchStats {
  return {
    total_documents: count(board?.total),
    by_kind: board?.by_kind ?? [],
    newest_document_at: null,
    generated_at: board?.generated_at ?? "",
  };
}

/** One chip in the zero-filled whole-scope document-kind breakdown. */
export interface WorkspaceSearchBoardBreakdownChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled project/asset/conversation breakdown from the whole scope. */
export function workspaceSearchBoardKindBreakdown(
  board?: WorkspaceSearchBoard,
): readonly WorkspaceSearchBoardBreakdownChip[] {
  const rows: readonly SearchKindRow[] = searchKindRows(workspaceSearchBoardAsStats(board));
  return rows.map((row) => ({
    key: row.kind,
    label: row.label,
    count: count(row.count),
    tone: row.tone,
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceSearchBoardSummary(
  rows: readonly WorkspaceSearchBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No documents";
  const scope = count(total ?? rows.length);
  const newest = rows[0];
  return `${plural(scope, "document")} in scope · newest: ${newest?.title ?? "—"}`;
}

/** True when the snapshot carries any document (the whole-scope total is authoritative). */
export function hasWorkspaceSearchBoardData(board?: WorkspaceSearchBoard): boolean {
  return count(board?.total) > 0 || (board?.documents?.length ?? 0) > 0;
}

/** Scope-aware empty-state copy for the board. */
export function workspaceSearchBoardEmptyDescription(
  projectScoped: boolean,
  kind: SearchResultKind | "all",
): string {
  const subject =
    kind === "all" ? "projects, assets and conversations" : `${searchKindLabel(kind)} documents`;
  return projectScoped
    ? `No ${subject} in this project will appear here until they are indexed.`
    : `No ${subject} will appear here until they are indexed.`;
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceSearchBoardGeneratedAtLabel(
  board?: WorkspaceSearchBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

/**
 * Deep-link target for choosing a row. Reuses the canonical search-feed
 * navigation rules (assets scope the browser to the owning project first).
 */
export function workspaceSearchBoardNavigation(
  row: WorkspaceSearchBoardRowModel,
): SearchFeedNavigation {
  return searchFeedNavigation(row);
}

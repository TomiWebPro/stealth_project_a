/**
 * Display models for the authoritative workspace tag board (C696 mocks / C697
 * CI follow-up of the backend `GET /workspace/tags` board). Every value rendered
 * by `WorkspaceTagBoardPanel` is derived here from the raw `WorkspaceTagBoard`
 * payload so loading/error/missing/empty/populated states stay consistent across
 * mock and live transports and the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Each row's overview-shared counts mirror the
 * canonical single-tag-overview counters and the zero-filled `by_project`
 * breakdown mirrors the canonical tag-stats ordering, so this view cannot drift
 * from `/tags/feed`, `/tags/{tag}/overview` or `/tags/stats`. The optional
 * project scope narrows ONLY the breakdown (rows, counts and total stay
 * unfiltered), matching the endpoint contract.
 */

import type { WorkspaceTagBoardOptions } from "../../lib/workspaceTags";
import { DEFAULT_WORKSPACE_TAG_BOARD_LIMIT } from "../../lib/workspaceTags";
import type {
  Project,
  TagOverviewCounts,
  WorkspaceTagBoard,
  WorkspaceTagRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { tagStatsProjectLabel } from "../tags/tagStatsHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_TAG_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/**
 * Hook query options from the active project scope and page size. The scope is
 * deliberately forwarded even though it only narrows the breakdown: the backend
 * still validates it and returns a 404 for an unknown project.
 */
export function buildWorkspaceTagBoardOptions(
  projectId: string | undefined,
  limit: number = DEFAULT_WORKSPACE_TAG_BOARD_LIMIT,
): WorkspaceTagBoardOptions {
  const trimmed = projectId?.trim();
  return {
    ...(trimmed ? { projectId: trimmed } : {}),
    limit,
  };
}

function count(value: number | undefined): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

function plural(value: number, singular: string): string {
  return `${value} ${value === 1 ? singular : `${singular}s`}`;
}

/** Hash-prefixed label for a tag token, render-safe for a missing tag. */
export function workspaceTagBoardTagLabel(tag?: string | null): string {
  const trimmed = typeof tag === "string" ? tag.trim() : "";
  return trimmed ? `#${trimmed}` : "#—";
}

/** Compact overview-shared count line for one board row (canonical tag counters). */
export function workspaceTagBoardCountsLabel(counts?: TagOverviewCounts | null): string {
  return [
    plural(count(counts?.tagged_assets), "tagged asset"),
    plural(count(counts?.tagged_projects), "project"),
    `${plural(count(counts?.scope_assets), "asset")} in scope`,
  ].join(" · ");
}

/** Render-ready row for one tag in the workspace board. */
export interface WorkspaceTagBoardRowModel {
  /** Stable, case-insensitive React key (tags are deduplicated case-insensitively). */
  readonly key: string;
  readonly tag: string;
  readonly tagLabel: string;
  readonly tone: BadgeTone;
  readonly assetCountLabel: string;
  readonly projectCountLabel: string;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/**
 * Map the canonical board page into render-ready rows, preserving wire order.
 * Blank/malformed tags are skipped and case-insensitive duplicates collapse so
 * React keys stay stable; missing identity fields get render-safe fallbacks.
 */
export function workspaceTagBoardRows(
  board?: WorkspaceTagBoard,
  now: number = Date.now(),
): readonly WorkspaceTagBoardRowModel[] {
  const tags: readonly WorkspaceTagRow[] = board?.tags ?? [];
  const seen = new Set<string>();
  const rows: WorkspaceTagBoardRowModel[] = [];
  for (const row of tags) {
    if (!row || typeof row.tag !== "string" || !row.tag.trim()) continue;
    const tag = row.tag.trim();
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const timestamp = typeof row.newest_asset_at === "string" ? row.newest_asset_at : "";
    rows.push({
      key,
      tag,
      tagLabel: workspaceTagBoardTagLabel(tag),
      tone: "info",
      assetCountLabel: plural(count(row.asset_count), "asset"),
      projectCountLabel: plural(count(row.project_count), "project"),
      countsLabel: workspaceTagBoardCountsLabel(row.counts),
      timestamp,
      relativeTime: formatRelative(timestamp, now),
    });
  }
  return rows;
}

/** One chip in the zero-filled per-project tag-activity breakdown. */
export interface WorkspaceTagBoardBreakdownChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/**
 * Per-project tag activity, deterministically sorted by descending assignment
 * count then project id — matching the authoritative tag-stats ordering — with
 * friendly short project labels reused from the tag-stats view.
 */
export function workspaceTagBoardProjectBreakdown(
  board?: WorkspaceTagBoard,
): readonly WorkspaceTagBoardBreakdownChip[] {
  return (board?.by_project ?? [])
    .filter(
      (entry) =>
        Boolean(entry) &&
        typeof entry.project_id === "string" &&
        Number.isFinite(entry.assignments),
    )
    .slice()
    .sort((a, b) => b.assignments - a.assignments || a.project_id.localeCompare(b.project_id))
    .map((entry) => ({
      key: entry.project_id,
      label: tagStatsProjectLabel(entry.project_id),
      count: count(entry.assignments),
      tone: "neutral" as BadgeTone,
    }));
}

/** Whole-scope project chips; `projectId: undefined` is the unscoped "All" chip. */
export interface WorkspaceTagBoardScopeChip {
  readonly key: string;
  readonly label: string;
  readonly projectId: string | undefined;
}

/** Build the project-scope chips from the authoritative project list, deduplicated by id. */
export function workspaceTagBoardScopeChips(
  projects: readonly Project[] | undefined,
): readonly WorkspaceTagBoardScopeChip[] {
  const chips: WorkspaceTagBoardScopeChip[] = [
    { key: "all", label: "All projects", projectId: undefined },
  ];
  const seen = new Set<string>();
  for (const project of projects ?? []) {
    if (!project || typeof project.id !== "string" || !project.id) continue;
    if (seen.has(project.id)) continue;
    seen.add(project.id);
    const name = typeof project.name === "string" ? project.name.trim() : "";
    chips.push({ key: project.id, label: name || project.id, projectId: project.id });
  }
  return chips;
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceTagBoardSummary(
  rows: readonly WorkspaceTagBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No tags";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "tag")} in scope · newest: ${rows[0]?.tagLabel ?? "—"}`;
}

/** True when the snapshot carries any tag (the whole-scope total is authoritative). */
export function hasWorkspaceTagBoardData(board?: WorkspaceTagBoard): boolean {
  return count(board?.total) > 0 || (board?.tags?.length ?? 0) > 0;
}

/** Scope-aware empty-state copy for the board. */
export function workspaceTagBoardEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "No tag in this project has indexed assets yet. Tags appear as assets are generated or imported."
    : "No tags have indexed assets yet. Tags appear as assets are generated or imported across the workspace.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceTagBoardGeneratedAtLabel(
  board?: WorkspaceTagBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

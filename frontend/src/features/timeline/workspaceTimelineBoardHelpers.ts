/**
 * Display models for the authoritative workspace timeline board (C683 backend /
 * C685 mocks follow-up). Every value rendered by `WorkspaceTimelineBoardPanel`
 * is derived here from the raw `WorkspaceTimelineBoard` payload so loading/error/
 * missing/empty/populated states stay consistent across mock and live transports
 * and the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Row identity, labels, tones, recency and deep
 * links come from the canonical timeline feed helpers, the zero-filled `by_kind`
 * breakdown from the timeline-stats helper and the per-row project counts from
 * the single-entry overview — so this view cannot drift from `/timeline`,
 * `/timeline/stats` or `/timeline/{entry_key}/overview`, the sources the board
 * itself reuses on the backend.
 */

import type {
  Timeline,
  TimelineEntry,
  TimelineKind,
  TimelineStats,
  WorkspaceTimelineBoard,
  WorkspaceTimelineRow,
} from "../../lib/types";
import {
  DEFAULT_WORKSPACE_TIMELINE_BOARD_LIMIT,
  type WorkspaceTimelineBoardOptions,
} from "../../lib/workspaceTimeline";
import type { BadgeTone } from "../../ui/Badge";
import {
  TIMELINE_KIND_FILTERS,
  TIMELINE_LIMITS,
  timelineEmptyDescription,
  timelineGeneratedAtLabel,
  timelineNavigation,
  timelineRows,
  type TimelineNavigation,
  type TimelineRow,
} from "./timelineHelpers";
import {
  isTimelineKindCount,
  TIMELINE_KIND_TONES,
  timelineKindStatRows,
  type TimelineKindStatRow,
} from "./timelineStatsHelpers";

/** Kind chips shown above the board; "all" leaves the query unfiltered. Reuses the feed's canonical chips. */
export const WORKSPACE_TIMELINE_BOARD_KIND_FILTERS = TIMELINE_KIND_FILTERS;

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_TIMELINE_BOARD_LIMITS = TIMELINE_LIMITS;

/** Default page size, matching the endpoint default. */
export const WORKSPACE_TIMELINE_BOARD_DEFAULT_LIMIT = DEFAULT_WORKSPACE_TIMELINE_BOARD_LIMIT;

/** Hook query options from the active kind filter, project scope and page size. */
export function buildWorkspaceTimelineBoardOptions(
  kind: TimelineKind | "all",
  projectId?: string,
  limit: number = WORKSPACE_TIMELINE_BOARD_DEFAULT_LIMIT,
): WorkspaceTimelineBoardOptions {
  return {
    ...(kind === "all" ? {} : { kind }),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined | null): number {
  return Number.isFinite(value) ? Math.max(0, Math.trunc(value as number)) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  const word = /(?:s|sh|ch|x)$/.test(noun)
    ? `${noun}es`
    : /[^aeiou]y$/.test(noun)
      ? `${noun.slice(0, -1)}ies`
      : `${noun}s`;
  return `${value} ${word}`;
}

/**
 * Compact whole-project count line derived from the canonical single-entry
 * overview counts. Project/workspace entries and the project's active kinds are
 * shown (never bounded by the page) and a missing row renders as a zero-filled
 * line.
 */
export function workspaceTimelineBoardCountsLabel(row?: WorkspaceTimelineRow): string {
  return [
    plural(count(row?.counts?.project_entries), "entry") + " in project",
    plural(count(row?.counts?.project_kinds), "kind") + " active",
    plural(count(row?.counts?.workspace_entries), "entry") + " workspace",
  ].join(" · ");
}

/** Render-ready row for one cross-domain entry on the board. */
export interface WorkspaceTimelineBoardRowModel extends TimelineRow {
  readonly entryId: string;
  readonly kindTone: BadgeTone;
  readonly projectName: string;
  readonly hasDetail: boolean;
  readonly countsLabel: string;
  readonly navigation: TimelineNavigation;
}

/** Project a board page onto the canonical feed shape its helpers expect. */
function boardTimelineFeed(board?: WorkspaceTimelineBoard): Timeline | undefined {
  if (!board) return undefined;
  const items: TimelineEntry[] = (board.entries ?? []).map((row) => ({
    id: row.entry_id,
    kind: row.kind,
    ...(row.project_id ? { project_id: row.project_id } : {}),
    occurred_at: row.occurred_at,
    label: row.label,
    detail: row.detail ?? null,
    tone: row.tone ?? undefined,
  }));
  return {
    items,
    total: board.total,
    by_kind: board.by_kind ?? [],
    generated_at: board.generated_at,
  };
}

/**
 * Map the canonical board page to render-ready rows, preserving the wire's
 * newest-first `(occurred_at, kind, id)` order. Row identity, labels, semantic
 * tones, recency and deep links are delegated to the canonical feed helpers so
 * the board cannot drift; joined project names and whole-project overview
 * counts are read from each row.
 */
export function workspaceTimelineBoardRows(
  board?: WorkspaceTimelineBoard,
  now: number = Date.now(),
): readonly WorkspaceTimelineBoardRowModel[] {
  const entries: readonly WorkspaceTimelineRow[] = board?.entries ?? [];
  return timelineRows(boardTimelineFeed(board), now).map((row, index) => {
    const entry = entries[index];
    return {
      ...row,
      entryId: row.entityId,
      kindTone: TIMELINE_KIND_TONES[row.kind] ?? "neutral",
      projectName: entry?.project_name?.trim() || "Unknown project",
      hasDetail: Boolean(entry?.detail?.trim()),
      countsLabel: workspaceTimelineBoardCountsLabel(entry),
      navigation: timelineNavigation(row),
    };
  });
}

/**
 * Zero-filled per-kind breakdown for the whole project scope, delegating to the
 * canonical timeline-stats projection so labels, tones, ordering and shares
 * cannot drift from `/timeline/stats`.
 */
export function workspaceTimelineBoardKindBreakdown(
  board?: WorkspaceTimelineBoard,
): readonly TimelineKindStatRow[] {
  const stats: TimelineStats = {
    total_entries: count(board?.total),
    total_projects: 0,
    by_kind: (board?.by_kind ?? []).filter(
      (entry): entry is NonNullable<typeof entry> => isTimelineKindCount(entry) && entry.count >= 0,
    ),
    by_project: [],
    newest_entry_at: board?.entries?.[0]?.occurred_at ?? null,
    generated_at: board?.generated_at ?? "",
  };
  return timelineKindStatRows(stats);
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceTimelineBoardSummary(
  rows: readonly WorkspaceTimelineBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No timeline entries";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "entry")} in scope · latest in ${rows[0]?.projectName ?? "—"}`;
}

/** True when the snapshot carries any entry (the whole-scope count is authoritative). */
export function hasWorkspaceTimelineBoardData(board?: WorkspaceTimelineBoard): boolean {
  return count(board?.total) > 0 || (board?.entries?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy, reusing the canonical feed wording. */
export function workspaceTimelineBoardEmptyDescription(
  kind: TimelineKind | undefined,
  projectScoped: boolean,
): string {
  return timelineEmptyDescription(projectScoped, kind ?? "all");
}

/** Compact relative "generated at" label for the board footer, or "". */
export function workspaceTimelineBoardGeneratedAtLabel(
  board?: WorkspaceTimelineBoard,
  now: number = Date.now(),
): string {
  return timelineGeneratedAtLabel(boardTimelineFeed(board), now);
}

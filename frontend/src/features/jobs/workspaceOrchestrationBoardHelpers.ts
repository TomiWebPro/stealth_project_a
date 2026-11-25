/**
 * Display models for the authoritative workspace orchestration board (C686
 * backend / C688 mocks follow-up). Every value rendered by
 * `WorkspaceOrchestrationBoardPanel` is derived here from the raw
 * `WorkspaceOrchestrationBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Row identity, labels, semantic tones and
 * recency come from the canonical orchestration-feed helpers, the zero-filled
 * `by_stage` breakdown from the orchestration-stats helper and each row's
 * whole-entry count block from its plan/run single-entry overview — the same
 * sources the board itself reuses on the backend, so this view cannot drift from
 * `/orchestration/feed`, `/orchestration/stats` or the plan/run overviews.
 */

import type {
  OrchestrationFeed,
  OrchestrationFeedItem,
  OrchestrationFeedKind,
  OrchestrationStats,
  WorkspaceOrchestrationBoard,
  WorkspaceOrchestrationRow,
} from "../../lib/types";
import {
  DEFAULT_WORKSPACE_ORCHESTRATION_BOARD_LIMIT,
  type WorkspaceOrchestrationBoardOptions,
} from "../../lib/workspaceOrchestration";
import {
  ORCHESTRATION_FEED_KIND_FILTERS,
  ORCHESTRATION_FEED_LIMITS,
  orchestrationFeedEmptyDescription,
  orchestrationFeedGeneratedAtLabel,
  orchestrationFeedKindChipLabel,
  orchestrationFeedRows,
  orchestrationFeedSummary,
  type OrchestrationFeedRow,
} from "./orchestrationFeedHelpers";
import { orchestrationStageRows, type OrchestrationStageRow } from "./orchestrationStatsHelpers";

/** Kind chips shown above the board; `undefined` leaves the query unfiltered. Reuses the feed's canonical chips. */
export const WORKSPACE_ORCHESTRATION_BOARD_KIND_FILTERS = ORCHESTRATION_FEED_KIND_FILTERS;

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_ORCHESTRATION_BOARD_LIMITS = ORCHESTRATION_FEED_LIMITS;

/** Default page size, matching the endpoint default. */
export const WORKSPACE_ORCHESTRATION_BOARD_DEFAULT_LIMIT = DEFAULT_WORKSPACE_ORCHESTRATION_BOARD_LIMIT;

/** Hook query options from the active kind filter, project scope and page size. */
export function buildWorkspaceOrchestrationBoardOptions(
  kind: OrchestrationFeedKind | undefined,
  projectId: string | undefined,
  limit: number = WORKSPACE_ORCHESTRATION_BOARD_DEFAULT_LIMIT,
): WorkspaceOrchestrationBoardOptions {
  return {
    ...(kind ? { kind } : {}),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.trunc(value));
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
 * Compact whole-entry count line derived from the canonical single-entry
 * overview counts: a plan shows steps/runs/jobs, a run shows linked/resolved
 * jobs and plan steps. A missing row renders as a zero-filled line.
 */
export function workspaceOrchestrationBoardCountsLabel(row?: WorkspaceOrchestrationRow): string {
  if (row?.kind === "run") {
    const counts = row.run_counts;
    return [
      `${plural(count(counts?.jobs_linked), "job")} linked`,
      `${plural(count(counts?.jobs_resolved), "job")} resolved`,
      plural(count(counts?.plan_steps), "plan step"),
    ].join(" · ");
  }
  const counts = row?.plan_counts;
  return [
    plural(count(counts?.steps), "step"),
    plural(count(counts?.runs), "run"),
    `${plural(count(counts?.jobs_linked), "job")} linked`,
  ].join(" · ");
}

/** Render-ready row for one plan/run on the board, extending the canonical feed row. */
export interface WorkspaceOrchestrationBoardRowModel extends OrchestrationFeedRow {
  readonly entryId: string;
  /** Whole-entry overview count block (the board carries richer counts than the feed). */
  readonly boardCountsLabel: string;
}

/** Project a board page onto the canonical feed shape its helpers expect. */
function boardFeed(board?: WorkspaceOrchestrationBoard): OrchestrationFeed | undefined {
  if (!board) return undefined;
  const items: OrchestrationFeedItem[] = (board.entries ?? []).map((row) => ({
    id: row.id,
    kind: row.kind,
    plan_id: row.plan_id,
    ...(row.run_id ? { run_id: row.run_id } : {}),
    project_id: row.project_id,
    project_name: row.project_name,
    goal: row.goal ?? null,
    stage: row.stage ?? null,
    step_count: count(row.kind === "plan" ? row.plan_counts?.steps : row.run_counts?.plan_steps),
    job_count: count(row.kind === "plan" ? row.plan_counts?.jobs_linked : row.run_counts?.jobs_linked),
    created_at: row.created_at,
  }));
  return { items, total: board.total, generated_at: board.generated_at };
}

/**
 * Map the canonical board page to render-ready rows, preserving the wire's
 * newest-first `(created_at, kind, id)` order. Identity, labels, tones and
 * recency are delegated to the canonical feed helpers so the board cannot
 * drift; joined project names and whole-entry overview counts are read from
 * each row.
 */
export function workspaceOrchestrationBoardRows(
  board?: WorkspaceOrchestrationBoard,
  now: number = Date.now(),
): readonly WorkspaceOrchestrationBoardRowModel[] {
  const entries: readonly WorkspaceOrchestrationRow[] = board?.entries ?? [];
  return orchestrationFeedRows(boardFeed(board), now).map((row, index) => ({
    ...row,
    entryId: row.id,
    boardCountsLabel: workspaceOrchestrationBoardCountsLabel(entries[index]),
  }));
}

/**
 * Zero-filled plan/resolve/submit/await/collect/done breakdown for the whole
 * project scope, delegating to the canonical orchestration-stats projection so
 * labels, tones, ordering and shares cannot drift from `/orchestration/stats`.
 */
export function workspaceOrchestrationBoardStageBreakdown(
  board?: WorkspaceOrchestrationBoard,
): readonly OrchestrationStageRow[] {
  const stats: OrchestrationStats = {
    total_plans: 0,
    total_runs: count(board?.total),
    total_steps: 0,
    total_jobs_linked: 0,
    by_stage: (board?.by_stage ?? []).filter(
      (entry): entry is NonNullable<typeof entry> => Boolean(entry) && entry.count >= 0,
    ),
    generated_at: board?.generated_at ?? "",
  };
  return orchestrationStageRows(stats);
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceOrchestrationBoardSummary(
  rows: readonly WorkspaceOrchestrationBoardRowModel[],
  total?: number,
): string {
  return orchestrationFeedSummary(rows, total);
}

/** True when the snapshot carries any plan/run (the whole-scope count is authoritative). */
export function hasWorkspaceOrchestrationBoardData(board?: WorkspaceOrchestrationBoard): boolean {
  return count(board?.total) > 0 || (board?.entries?.length ?? 0) > 0;
}

/** Human label for a kind chip (`undefined` is the unfiltered "All" chip). */
export function workspaceOrchestrationBoardKindChipLabel(kind: OrchestrationFeedKind | undefined): string {
  return orchestrationFeedKindChipLabel(kind);
}

/** Scope- and filter-aware empty-state copy, reusing the canonical feed wording. */
export function workspaceOrchestrationBoardEmptyDescription(
  kind: OrchestrationFeedKind | undefined,
  projectScoped: boolean,
): string {
  const description = orchestrationFeedEmptyDescription(projectScoped || kind !== undefined);
  const scope = projectScoped ? "in this project" : "across the workspace";
  return `${description} Scope: ${scope}.`;
}

/** Compact relative "generated at" label for the board footer, or "". */
export function workspaceOrchestrationBoardGeneratedAtLabel(
  board?: WorkspaceOrchestrationBoard,
  now: number = Date.now(),
): string {
  return orchestrationFeedGeneratedAtLabel(boardFeed(board), now);
}

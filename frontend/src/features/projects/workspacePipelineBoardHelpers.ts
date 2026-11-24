/**
 * Display models for the authoritative workspace pipeline board (C667 backend /
 * C669 mocks / C670 CI follow-up). Every value rendered by
 * `WorkspacePipelineBoardPanel` is derived here from the raw
 * `WorkspacePipelineBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Row identity/kind/count labels reuse the
 * canonical chain-overview, pipeline-feed and pipeline-stats helpers, so this
 * board cannot drift from `/pipelines/{chain_id}/overview`, `/pipelines/feed`
 * or `/pipelines/stats`.
 */

import {
  DEFAULT_WORKSPACE_PIPELINES_BOARD_LIMIT,
  type WorkspacePipelinesBoardOptions,
} from "../../lib/workspacePipelines";
import type { ChainOverview, PipelineStats, WorkspacePipelineBoard } from "../../lib/types";
import {
  chainOverviewCounts,
  chainOverviewIdentity,
  type ChainOverviewIdentity,
} from "./chainOverviewHelpers";
import { pipelineFeedCountsLabel, shortPipelineChainId } from "./pipelineFeedHelpers";
import {
  pipelineKindRows,
  pipelineProjectRows,
  pipelineStatsGeneratedAtLabel,
  type PipelineKindRow,
  type PipelineProjectRow,
} from "./pipelineStatsHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_PIPELINE_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Hook query options from the active project scope and page size. */
export function buildWorkspacePipelineBoardOptions(
  projectId: string | undefined,
  limit: number = DEFAULT_WORKSPACE_PIPELINES_BOARD_LIMIT,
): WorkspacePipelinesBoardOptions {
  const trimmed = projectId?.trim();
  return {
    ...(trimmed ? { projectId: trimmed } : {}),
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

/** Render-ready row for one pipeline chain in the workspace board. */
export interface WorkspacePipelineBoardRowModel extends ChainOverviewIdentity {
  readonly id: string;
  readonly chainIdLabel: string;
  readonly projectIdLabel: string;
  readonly countsLabel: string;
  readonly jobs: number;
  readonly assets: number;
  readonly timestamp: string;
}

/**
 * Map the canonical board page into render-ready rows, preserving wire order.
 * Malformed ids are skipped and duplicate ids collapse so React keys stay stable.
 * Reuses the single-chain-overview identity/counts derivation so each row agrees
 * with `/pipelines/{chain_id}/overview`.
 */
export function workspacePipelineBoardRows(
  board?: WorkspacePipelineBoard,
  now: number = Date.now(),
): readonly WorkspacePipelineBoardRowModel[] {
  const chains = board?.chains ?? [];
  const seen = new Set<string>();
  const rows: WorkspacePipelineBoardRowModel[] = [];
  for (const row of chains) {
    if (
      !row ||
      typeof row.chain_id !== "string" ||
      row.chain_id === "" ||
      seen.has(row.chain_id)
    ) {
      continue;
    }
    seen.add(row.chain_id);
    const overviewLike: ChainOverview = {
      chain_id: row.chain_id,
      project_id: row.project_id ?? "",
      project_name: row.project_name ?? "",
      kind: row.kind,
      created_by: row.created_by ?? "",
      created_at: row.created_at ?? "",
      counts: row.counts ?? { jobs: 0, assets: 0 },
      recent_jobs: [],
      recent_assets: [],
      generated_at: board?.generated_at ?? "",
    };
    const identity = chainOverviewIdentity(overviewLike, now);
    const counts = chainOverviewCounts(overviewLike);
    rows.push({
      ...identity,
      id: row.chain_id,
      chainIdLabel: identity.chainIdLabel,
      projectIdLabel: shortPipelineChainId(overviewLike.project_id),
      countsLabel: pipelineFeedCountsLabel(counts.jobs, counts.assets),
      jobs: counts.jobs,
      assets: counts.assets,
      timestamp: overviewLike.created_at,
    });
  }
  return rows;
}

/**
 * Project the board's whole-scope metadata onto the canonical `PipelineStats`
 * view model so the per-kind/per-project breakdowns and recency label can be
 * reused unchanged (and stay consistent with the stats panel). `total` and the
 * breakdowns describe the whole filtered scope, never the bounded `chains` page.
 */
export function workspacePipelineBoardAsStats(board?: WorkspacePipelineBoard): PipelineStats {
  return {
    total_chains: count(board?.total),
    total_jobs: 0,
    total_assets: 0,
    by_kind: board?.by_kind ?? [],
    by_project: board?.by_project ?? [],
    newest_chain_at: null,
    generated_at: board?.generated_at ?? "",
  };
}

/** Zero-filled training/shot/splat kind breakdown, shared with the stats panel. */
export function workspacePipelineBoardKindRows(
  board?: WorkspacePipelineBoard,
): PipelineKindRow[] {
  return pipelineKindRows(workspacePipelineBoardAsStats(board));
}

/** Per-project chain counts from the whole-scope board breakdown. */
export function workspacePipelineBoardProjectRows(
  board?: WorkspacePipelineBoard,
  limit: number = 5,
): PipelineProjectRow[] {
  return pipelineProjectRows(workspacePipelineBoardAsStats(board), limit);
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspacePipelineBoardSummary(
  rows: readonly WorkspacePipelineBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No pipeline chains on the board";
  const scope = count(total ?? rows.length);
  const latest = rows[0];
  return `${plural(scope, "chain")} in scope · latest: ${latest?.kindLabel ?? "—"} in ${
    latest?.projectName ?? "—"
  }`;
}

/** True when the snapshot carries any chain (the whole-scope total is authoritative). */
export function hasWorkspacePipelineBoardData(board?: WorkspacePipelineBoard): boolean {
  return count(board?.total) > 0 || (board?.chains?.length ?? 0) > 0;
}

/** Scope-aware empty-state copy for the board. */
export function workspacePipelineBoardEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Training, shot and splat chains in this project will appear here as they are created."
    : "Training, shot and splat chains will appear here as they are created across the workspace.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspacePipelineBoardGeneratedAtLabel(
  board?: WorkspacePipelineBoard,
  now: number = Date.now(),
): string {
  return pipelineStatsGeneratedAtLabel(workspacePipelineBoardAsStats(board), now);
}

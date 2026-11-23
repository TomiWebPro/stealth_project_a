/**
 * Display models for the authoritative workspace project board (C585/C587
 * follow-up). Every value rendered by `WorkspaceProjectBoardPanel` is derived
 * here from the raw `WorkspaceProjectBoard` payload so empty, partial, filtered
 * and populated states stay consistent across mock and live transports and the
 * JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Lifecycle labels/tones are reused from the
 * canonical project-feed helpers and the page sizes mirror the endpoint's
 * `limit` validation (1..100), so this view cannot drift from the Projects
 * screens or the `/workspace/projects` contract.
 */

import type { WorkspaceProjectBoardOptions } from "../../lib/workspaceProjects";
import { DEFAULT_BOARD_LIMIT } from "../../lib/workspaceProjects";
import { PROJECT_LIFECYCLES } from "../../lib/projectStats";
import type {
  ProjectLifecycle,
  WorkspaceProjectBoard,
  WorkspaceProjectRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  projectFeedLifecycleLabel,
  projectFeedLifecycleTone,
} from "../projects/projectFeedHelpers";

export {
  projectFeedLifecycleLabel as workspaceProjectBoardLifecycleLabel,
  projectFeedLifecycleTone as workspaceProjectBoardLifecycleTone,
} from "../projects/projectFeedHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_PROJECT_BOARD_LIMITS: readonly number[] = [10, 25, 50];

/** Lifecycle chips offered above the board; `undefined` means "all lifecycles". */
export const WORKSPACE_PROJECT_BOARD_STATUS_FILTERS: readonly (ProjectLifecycle | undefined)[] = [
  undefined,
  ...PROJECT_LIFECYCLES,
];

/** Hook query options from the active lifecycle filter and page size. */
export function buildWorkspaceProjectBoardOptions(
  status?: ProjectLifecycle,
  limit: number = DEFAULT_BOARD_LIMIT,
): WorkspaceProjectBoardOptions {
  return {
    ...(status ? { status } : {}),
    limit,
  };
}

function count(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/** Friendly label for a lifecycle chip (`undefined` is the unfiltered "All" chip). */
export function workspaceProjectBoardStatusChipLabel(
  status: ProjectLifecycle | undefined,
): string {
  return status ? projectFeedLifecycleLabel(status) : "All";
}

export interface WorkspaceProjectBoardReadiness {
  readonly label: string;
  readonly tone: BadgeTone;
  readonly issuesLabel: string;
}

/**
 * Readiness badge derived from the row's canonical project-scoped health
 * signal. Issues are snake_case backend codes, humanized for display.
 */
export function workspaceProjectBoardReadiness(
  row?: WorkspaceProjectRow,
): WorkspaceProjectBoardReadiness {
  if (!row) return { label: "Unknown", tone: "neutral", issuesLabel: "" };
  if (row.ready) return { label: "Ready", tone: "success", issuesLabel: "All checks passed" };
  const issues = row.issues ?? [];
  return {
    label: "Attention",
    tone: "warning",
    issuesLabel: issues.length > 0
      ? issues.map((issue) => issue.split("_").join(" ")).join(" · ")
      : "Health checks flagged issues for this project",
  };
}

/** Compact cross-domain count line for one board row. */
export function workspaceProjectBoardCountsLabel(row?: WorkspaceProjectRow): string {
  const counts = row?.counts;
  return [
    plural(count(counts?.assets), "asset"),
    plural(count(counts?.jobs), "job"),
    plural(count(counts?.comments), "comment"),
    plural(count(counts?.collaborators), "collaborator"),
  ].join(" · ");
}

/** Secondary cross-domain line (conversations, publishes and versions). */
export function workspaceProjectBoardDetailLabel(row?: WorkspaceProjectRow): string {
  const counts = row?.counts;
  return [
    plural(count(counts?.conversations), "conversation"),
    plural(count(counts?.publishes), "publish"),
    plural(count(counts?.versions), "version"),
  ].join(" · ");
}

export interface WorkspaceProjectBoardRowModel {
  readonly id: string;
  readonly projectId: string;
  readonly name: string;
  readonly lifecycle: ProjectLifecycle;
  readonly lifecycleLabel: string;
  readonly lifecycleTone: BadgeTone;
  readonly readiness: WorkspaceProjectBoardReadiness;
  readonly countsLabel: string;
  readonly detailLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspaceProjectBoardRows(
  board?: WorkspaceProjectBoard,
  now: number = Date.now(),
): readonly WorkspaceProjectBoardRowModel[] {
  const projects: readonly WorkspaceProjectRow[] = board?.projects ?? [];
  return projects.map((row) => ({
    id: row.project_id,
    projectId: row.project_id,
    name: row.project_name?.trim() || "Unnamed project",
    lifecycle: row.lifecycle,
    lifecycleLabel: projectFeedLifecycleLabel(row.lifecycle),
    lifecycleTone: projectFeedLifecycleTone(row.lifecycle),
    readiness: workspaceProjectBoardReadiness(row),
    countsLabel: workspaceProjectBoardCountsLabel(row),
    detailLabel: workspaceProjectBoardDetailLabel(row),
    timestamp: row.created_at,
    relativeTime: formatRelative(row.created_at, now),
  }));
}

export interface WorkspaceProjectBoardLifecycleChip {
  readonly key: ProjectLifecycle;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled lifecycle breakdown describing the whole filtered scope. */
export function workspaceProjectBoardLifecycleBreakdown(
  board?: WorkspaceProjectBoard,
): readonly WorkspaceProjectBoardLifecycleChip[] {
  const buckets = board?.by_lifecycle ?? [];
  return PROJECT_LIFECYCLES.map((lifecycle) => ({
    key: lifecycle,
    label: projectFeedLifecycleLabel(lifecycle),
    count: count(buckets.find((bucket) => bucket.lifecycle === lifecycle)?.count),
    tone: projectFeedLifecycleTone(lifecycle),
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceProjectBoardSummary(
  rows: readonly WorkspaceProjectBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No projects";
  const scope = count(total ?? rows.length);
  const ready = rows.filter((row) => row.readiness.label === "Ready").length;
  return `${plural(scope, "project")} in scope · ${ready}/${rows.length} ready · latest: ${rows[0]?.name ?? "—"}`;
}

/** True when the snapshot carries any project (the whole-scope count is authoritative). */
export function hasWorkspaceProjectBoardData(board?: WorkspaceProjectBoard): boolean {
  return count(board?.total) > 0 || (board?.projects?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceProjectBoardEmptyDescription(
  statusFiltered: boolean,
): string {
  return statusFiltered
    ? "No projects match this lifecycle filter. Try a different lifecycle or clear it."
    : "Projects will appear here as they are created in the studio.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceProjectBoardGeneratedAtLabel(
  board?: WorkspaceProjectBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

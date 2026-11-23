/**
 * Authoritative workspace project-board derivation + query helpers (C585
 * follow-up).
 *
 * The backend (`WorkspaceProjectsRepository`) keeps no second index: it pages
 * over the authoritative project store and composes every row from the canonical
 * `ProjectOverviewRepository.overview` (lifecycle + counts) and
 * `WorkspaceHealthRepository.health(project_id=...)` (readiness) derivations, so
 * the board cannot drift from the single-project endpoints. `total` and the
 * zero-filled lifecycle breakdown describe the whole filtered scope and are
 * never bounded by `limit`; only `projects` is a bounded newest-first page with
 * a deterministic `(created_at, id)` tie-break.
 *
 * `lib/workspaceProjects` reproduces that composition from the shared mock
 * seeds — reusing the same project-overview and workspace-health helpers — so
 * mock mode stays at parity with the live `/workspace/projects` endpoint and the
 * parity guard can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveProjectOverview } from "./projectOverview";
import { PROJECT_LIFECYCLES } from "./projectStats";
import { deriveWorkspaceHealth } from "./workspaceHealth";
import type { AssetVersionRecord } from "./versionStats";
import type {
  Asset,
  Comment,
  Conversation,
  Extension,
  Job,
  Presence,
  Project,
  ProjectLifecycle,
  Provider,
  WorkspaceProjectBoard,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/projects` endpoint. */
export interface WorkspaceProjectBoardOptions {
  readonly status?: ProjectLifecycle;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceProjectBoardSeeds {
  readonly projects: readonly Project[];
  readonly assets: readonly Asset[];
  readonly assetVersions: readonly AssetVersionRecord[];
  readonly conversations: readonly Conversation[];
  readonly jobs: readonly Job[];
  readonly comments: readonly Comment[];
  readonly presence: readonly Presence[];
  readonly providers: readonly Provider[];
  readonly extensions: readonly Extension[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
  /** Configured storage quota in bytes; defaults to the backend value. */
  readonly quotaBytes?: number;
}

export const DEFAULT_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;

/**
 * Mirror the router's `status` literal and `limit` bounds (ge=1, le=100) so
 * mock and live fail identically with the shared normalized 422 envelope.
 */
export function validateWorkspaceProjectBoardArgs(
  options: WorkspaceProjectBoardOptions = {},
): void {
  const { status, limit } = options;
  if (status !== undefined && !PROJECT_LIFECYCLES.includes(status)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project lifecycle status.",
      details: [{ field: "status", message: "status must be one of active, archived" }],
    });
  }
  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Project board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

function lifecycleOf(project: Project): ProjectLifecycle {
  return project.archived ? "archived" : "active";
}

/**
 * Derive the board exactly as the backend repository does: filter and reverse
 * sort by `(created_at, id)`, count the whole filtered scope before the page,
 * then compose bounded rows from the canonical overview/health derivations.
 * Empty stores yield a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceProjectBoard(
  seeds: WorkspaceProjectBoardSeeds,
  options: WorkspaceProjectBoardOptions = {},
): WorkspaceProjectBoard {
  const { status, limit = DEFAULT_BOARD_LIMIT } = options;
  const scoped = (status === undefined
    ? [...seeds.projects]
    : seeds.projects.filter((project) => lifecycleOf(project) === status)
  ).sort(
    (a, b) =>
      b.created_at.localeCompare(a.created_at) || String(b.id).localeCompare(String(a.id)),
  );

  const counts: Record<ProjectLifecycle, number> = { active: 0, archived: 0 };
  for (const project of scoped) counts[lifecycleOf(project)] += 1;

  const projects = scoped.slice(0, limit).map((project) => {
    const overview = deriveProjectOverview(project.id, {
      projects: seeds.projects,
      assets: seeds.assets,
      assetVersions: seeds.assetVersions,
      conversations: seeds.conversations,
      jobs: seeds.jobs,
      comments: seeds.comments,
      presence: seeds.presence,
      now: seeds.now,
    });
    const health = deriveWorkspaceHealth(
      {
        providers: seeds.providers,
        jobs: seeds.jobs,
        assets: seeds.assets,
        extensions: seeds.extensions,
        projects: seeds.projects,
        now: seeds.now,
        quotaBytes: seeds.quotaBytes,
      },
      { projectId: project.id },
    );
    return {
      project_id: project.id,
      project_name: project.name,
      lifecycle: overview.lifecycle,
      created_at: project.created_at,
      counts: overview.counts,
      ready: health.ready,
      issues: health.issues,
    };
  });

  return {
    projects,
    total: scoped.length,
    by_lifecycle: PROJECT_LIFECYCLES.map((lifecycle) => ({
      lifecycle,
      count: counts[lifecycle] ?? 0,
    })),
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/projects` request. */
export function workspaceProjectBoardQueryParams(
  options: WorkspaceProjectBoardOptions = {},
): Record<string, string | number | undefined> {
  return { status: options.status, limit: options.limit };
}

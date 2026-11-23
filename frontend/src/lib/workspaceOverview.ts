/**
 * Authoritative workspace command-center overview derivation + query helpers
 * (C581 follow-up).
 *
 * The backend (`WorkspaceOverviewRepository`) keeps no second index: the
 * readiness block and the bounded activity page are produced by the same
 * derivations `/workspace/health` and `/activity` read, and the counts come
 * from the authoritative stores. `lib/workspaceOverview` reproduces that
 * composition from the shared mock seeds so mock mode stays byte-for-byte at
 * parity with the live `/workspace/overview` endpoint and the parity guard can
 * drive both transports over the same fixtures.
 *
 * Counts and health always describe the whole requested scope and are never
 * bounded by `recent_limit`; only `recent_activity` is a bounded, newest-first
 * page. Extension trust stays workspace-wide (matching `/workspace/health`),
 * soft-deleted assets are excluded from the live-asset count, and an unknown
 * project surfaces the shared normalized 404 envelope.
 */

import { ApiError } from "../api/client";
import { deriveActivityFeed } from "./activity";
import { deriveWorkspaceHealth } from "./workspaceHealth";
import type { WorkspaceHealthSeeds } from "./workspaceHealth";
import type {
  Asset,
  Comment,
  Conversation,
  Extension,
  Job,
  Project,
  Provider,
  WorkspaceOverview,
} from "./types";

/** Optional scope mirrored from the authoritative `/workspace/overview` endpoint. */
export interface WorkspaceOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceOverviewSeeds {
  readonly projects: readonly Project[];
  readonly assets: readonly Asset[];
  readonly conversations: readonly Conversation[];
  readonly jobs: readonly Job[];
  readonly comments: readonly Comment[];
  readonly providers: readonly Provider[];
  readonly extensions: readonly Extension[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` validation and `recent_limit`
 * bounds (ge=1, le=50) so mock and live fail identically with the shared
 * normalized 422 envelope.
 */
export function validateWorkspaceOverviewArgs(options: WorkspaceOverviewOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (
    options.recentLimit !== undefined &&
    (!Number.isInteger(options.recentLimit) ||
      options.recentLimit < 1 ||
      options.recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Workspace overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Compose the snapshot exactly as the backend repository does: resolve the
 * optional project (404 when unknown), reuse the canonical health and activity
 * derivations, then count each authoritative collection with the same rules as
 * its standalone endpoint. Counts are computed before any page is applied.
 */
export function deriveWorkspaceOverview(
  seeds: WorkspaceOverviewSeeds,
  options: WorkspaceOverviewOptions = {},
): WorkspaceOverview {
  const { projectId, recentLimit = DEFAULT_RECENT_LIMIT } = options;
  const project = projectId === undefined
    ? undefined
    : seeds.projects.find((candidate) => candidate.id === projectId);

  if (projectId !== undefined && project === undefined) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${projectId}' not found.`,
    });
  }

  const scoped = <T extends { project_id: string }>(records: readonly T[]): readonly T[] =>
    projectId === undefined ? records : records.filter((record) => record.project_id === projectId);

  const liveAssets = seeds.assets.filter((asset) => (asset.status ?? "ready") !== "deleted");
  const healthSeeds: WorkspaceHealthSeeds = {
    providers: seeds.providers,
    jobs: seeds.jobs,
    assets: seeds.assets,
    extensions: seeds.extensions,
    projects: seeds.projects,
    now: seeds.now,
  };

  return {
    project_id: projectId ?? null,
    project_name: project?.name ?? null,
    counts: {
      projects: projectId === undefined ? seeds.projects.length : 1,
      assets: scoped(liveAssets).length,
      conversations: scoped(seeds.conversations).length,
      jobs: scoped(seeds.jobs).length,
      comments: scoped(seeds.comments).length,
      // Extension trust is workspace-wide, matching `/workspace/health`.
      enabled_extensions: seeds.extensions.filter((extension) => extension.status === "enabled")
        .length,
    },
    health: deriveWorkspaceHealth(healthSeeds, { projectId }),
    // The canonical activity feed includes every asset (deleted ones included),
    // matching `/activity`; only the event page is bounded here.
    recent_activity: deriveActivityFeed(seeds.assets, seeds.jobs, seeds.comments, {
      ...(projectId !== undefined ? { projectId } : {}),
      limit: recentLimit,
    }).events,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/overview` request. */
export function workspaceOverviewQueryParams(
  options: WorkspaceOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}

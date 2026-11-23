/**
 * Authoritative workspace operational-health derivation + query helpers (C577
 * follow-up).
 *
 * The backend (`WorkspaceHealthRepository`) keeps no second index: every signal
 * is derived fresh from the same authoritative collections `/dashboard`,
 * `/providers/stats`, `/jobs/stats` and `/extensions/stats` read. Soft-deleted
 * assets are excluded from storage usage so the snapshot agrees with `/assets`
 * and `/assets/stats`. `lib/workspaceHealth` reproduces that derivation from
 * the shared mock seeds so mock mode stays byte-for-byte at parity with the
 * live `/workspace/health` endpoint and the parity guard can drive both
 * transports over the same fixtures.
 *
 * Only jobs and storage narrow to an optional `project_id`; the provider fleet
 * and extension trust stay workspace-wide. `issues` is a sorted list of
 * canonical codes and `ready` is false only for a blocking condition (no
 * available provider or storage over quota); failed jobs are advisory.
 */

import { ApiError } from "../api/client";
import type {
  Asset,
  Extension,
  Job,
  Project,
  Provider,
  WorkspaceHealth,
} from "./types";

/** Default authoritative storage quota (matches the backend's `STUDIO_STORAGE_QUOTA_BYTES`). */
export const DEFAULT_STORAGE_QUOTA_BYTES = 10 * 1024 * 1024 * 1024;

/** Optional project scope mirrored from the authoritative `/workspace/health` endpoint. */
export interface WorkspaceHealthOptions {
  readonly projectId?: string;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceHealthSeeds {
  readonly providers: readonly Provider[];
  readonly jobs: readonly Job[];
  readonly assets: readonly Asset[];
  readonly extensions: readonly Extension[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
  /** Configured storage quota in bytes; defaults to the backend value. */
  readonly quotaBytes?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` validation so mock and live
 * fail identically with the shared normalized 422 envelope. An unknown (but
 * well-formed) project is checked against the project seeds by the derivation
 * and raises a normalized 404, matching the repository's `get_or_raise`.
 */
export function validateWorkspaceHealthArgs(options: WorkspaceHealthOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
}

/** Round to four decimals, matching the backend's `round(used / quota, 4)`. */
function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

/**
 * Derive the workspace readiness snapshot exactly as the backend repository
 * does: provider/job/extension summaries over the authoritative stores, live-
 * asset storage versus quota, a sorted canonical `issues` list and a `ready`
 * gate where only `no_available_provider` and `storage_over_quota` are blocking.
 * An unknown `project_id` surfaces a normalized 404. Counts/recency are never
 * bounded and the result is deterministic across transport adapters.
 */
export function deriveWorkspaceHealth(
  seeds: WorkspaceHealthSeeds,
  options: WorkspaceHealthOptions = {},
): WorkspaceHealth {
  const { projectId } = options;

  if (projectId !== undefined && !seeds.projects.some((project) => project.id === projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${projectId}' not found.`,
    });
  }

  const providers = seeds.providers;
  const jobs = projectId === undefined
    ? seeds.jobs
    : seeds.jobs.filter((job) => job.project_id === projectId);
  const assets = seeds.assets.filter(
    (asset) =>
      (asset.status ?? "ready") !== "deleted" &&
      (projectId === undefined || asset.project_id === projectId),
  );
  const extensions = seeds.extensions;

  const provider_health = {
    total: providers.length,
    available: providers.filter((provider) => provider.status === "available").length,
    degraded: providers.filter((provider) => provider.status === "degraded").length,
    unavailable: providers.filter((provider) => provider.status === "unavailable").length,
  };

  const queued = jobs.filter((job) => job.status === "queued").length;
  const running = jobs.filter((job) => job.status === "running").length;
  const failed = jobs.filter((job) => job.status === "failed").length;
  const job_health = {
    total: jobs.length,
    queued,
    running,
    failed,
    active: queued + running,
  };

  const used_bytes = assets.reduce((sum, asset) => sum + (asset.storage?.size_bytes ?? 0), 0);
  const quota_bytes = seeds.quotaBytes ?? DEFAULT_STORAGE_QUOTA_BYTES;
  const storage_health = {
    used_bytes,
    quota_bytes,
    utilization: quota_bytes > 0 ? round4(used_bytes / quota_bytes) : 0.0,
    over_quota: quota_bytes > 0 && used_bytes > quota_bytes,
    object_count: assets.length,
  };

  const extension_health = {
    installed: extensions.length,
    enabled: extensions.filter((extension) => extension.status === "enabled").length,
    signed: extensions.filter((extension) => extension.signed === true).length,
    verified: extensions.filter((extension) => extension.verified === true).length,
  };

  const issues: string[] = [];
  if (provider_health.available === 0) issues.push("no_available_provider");
  if (storage_health.over_quota) issues.push("storage_over_quota");
  if (job_health.failed > 0) issues.push("failed_jobs_present");
  issues.sort();

  const blocking = new Set(["no_available_provider", "storage_over_quota"]);
  return {
    providers: provider_health,
    jobs: job_health,
    storage: storage_health,
    extensions: extension_health,
    issues,
    ready: !issues.some((issue) => blocking.has(issue)),
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/health` request. */
export function workspaceHealthQueryParams(
  options: WorkspaceHealthOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId };
}

/**
 * Authoritative production-pipeline calendar derivation + query helpers (C446
 * follow-up).
 *
 * The backend (`PipelineCalendarRepository`) keeps no second index: it reuses the
 * very same chain projection as `GET /pipelines/feed` with an effectively
 * unlimited limit, then buckets each chain by the UTC calendar day of its
 * `created_at`. `lib/pipelineCalendar` reproduces that derivation by building
 * the feed through `lib/pipelineFeed`, so the feed, the chain stats snapshot and
 * this daily view can never drift in mock mode either and the parity guard can
 * drive both transports over the very same seeds.
 *
 * Each day carries a zero-filled per-kind breakdown over the canonical
 * `PipelineKind` order (training/shot/splat). Only days that actually contain
 * chains are emitted, ordered newest-first by ISO date for a deterministic
 * cross-adapter page; `total` (active days), `total_chains` and `by_kind`
 * describe the whole filtered scope before the `limit` page. Optional
 * `project_id`/`kind` scopes narrow the same derivation, including the feed's
 * unknown-project 404 behaviour.
 */

import { ApiError } from "../api/client";
import { derivePipelineFeed } from "./pipelineFeed";
import type { PipelineFeedOptions } from "./pipelineFeed";
import { PIPELINE_KINDS } from "./pipelineStats";
import type { PipelineChainRecord } from "./pipelineStats";
import type {
  PipelineCalendar,
  PipelineCalendarDay,
  PipelineCalendarKindCount,
  PipelineKind,
  Project,
} from "./types";

export type { PipelineCalendar, PipelineCalendarDay };

/** Optional scope + filter + page bound mirrored from `/pipelines/calendar`. */
export interface PipelineCalendarOptions {
  readonly projectId?: string;
  readonly kind?: PipelineKind;
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived chain
// (mirrors backend `_ALL_CHAINS`).
const ALL_CHAINS = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id`, optional enum `kind` and
 * bounded `limit` validation so mock and live fail identically with the shared
 * normalized error envelope. An unknown (but well-formed) project is checked
 * against the project seeds by the mock fetch, matching `projects.get_or_raise`
 * on the backend.
 */
export function validatePipelineCalendarArgs(options: PipelineCalendarOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.kind !== undefined && !PIPELINE_KINDS.includes(options.kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid pipeline kind.",
      details: [{ field: "kind", message: "kind must be one of training, shot, splat" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Pipeline calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily pipeline calendar exactly as the backend repository does:
 * build the newest-first chain feed over the authoritative stores (unlimited so
 * the breakdowns cover every chain), optionally scope it by project/kind,
 * zero-fill `by_kind` over the canonical kind order for the whole scope, group
 * chains by their own UTC `created_at` day with a zero-filled per-day kind
 * breakdown, emit only active days ordered newest-first by ISO date, and take
 * the newest chain's `created_at` as the recency signal. `total` counts distinct
 * active days and `total_chains` the chains, both before the `limit` page.
 */
export function derivePipelineCalendar(
  chains: readonly PipelineChainRecord[],
  projects: readonly Project[],
  now: string,
  options: PipelineCalendarOptions = {},
): PipelineCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: PipelineFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    ...(options.kind ? { kind: options.kind } : {}),
    limit: ALL_CHAINS,
  };
  const feed = derivePipelineFeed(chains, projects, now, feedOptions);
  const items = feed.items ?? [];

  const overallKinds = new Map<PipelineKind, number>();
  for (const kind of PIPELINE_KINDS) overallKinds.set(kind, 0);
  for (const item of items) {
    overallKinds.set(item.kind, (overallKinds.get(item.kind) ?? 0) + 1);
  }
  const byKind: PipelineCalendarKindCount[] = PIPELINE_KINDS.map((kind) => ({
    kind,
    count: overallKinds.get(kind) ?? 0,
  }));

  // Group chains by the UTC day of their creation time (ISO dates sort
  // chronologically).
  const grouped = new Map<string, PipelineKind[]>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    const kinds = grouped.get(day);
    if (kinds === undefined) grouped.set(day, [item.kind]);
    else kinds.push(item.kind);
  }

  const days: PipelineCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, kinds]) => {
      const dayKinds = new Map<PipelineKind, number>();
      for (const kind of PIPELINE_KINDS) dayKinds.set(kind, 0);
      for (const kind of kinds) dayKinds.set(kind, (dayKinds.get(kind) ?? 0) + 1);
      return {
        date,
        count: kinds.length,
        by_kind: PIPELINE_KINDS.map((kind) => ({ kind, count: dayKinds.get(kind) ?? 0 })),
      };
    });

  // The feed orders items newest-first by (created_at, chain_id), which is the
  // same maximum the backend takes over (created_at, str(chain_id)).
  const newestAt = items[0]?.created_at ?? null;

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_chains: feed.total,
    by_kind: byKind,
    newest_chain_at: newestAt,
    generated_at: now,
  };
}

/** Query-string values for the live `/pipelines/calendar` request. */
export function pipelineCalendarQueryParams(
  options: PipelineCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, kind: options.kind, limit: options.limit };
}

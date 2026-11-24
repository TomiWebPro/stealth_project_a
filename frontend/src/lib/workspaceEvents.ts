/**
 * Authoritative workspace event-board derivation + query helpers (C611 follow-up).
 *
 * The backend (`WorkspaceEventsRepository`) keeps no second index: it pages over
 * the authoritative `JOB_EVENTS` store and composes every row from the canonical
 * `EventOverviewRepository.overview` derivation, so the board cannot drift from
 * `/jobs/{job_id}/events/{seq}/overview`. An event has no project/operation
 * identity of its own, so each is joined to its parent job from the authoritative
 * `JOBS` store; orphan events (missing parent job) are skipped, matching
 * `/events/feed`. Project display names are joined from the authoritative project
 * store with a stable fallback. Ordering is by descending `(timestamp, job_id,
 * seq)` so the wire shape is byte-for-byte identical across storage adapters.
 *
 * `total` and the zero-filled `by_type` breakdown describe the whole filtered
 * scope and are never bounded by `limit`; only `events` is a bounded page. The
 * buckets use the same canonical `JobEventType` literal and `EventTypeCount` type
 * as `/events/stats`.
 *
 * `lib/workspaceEvents` reproduces that composition from the shared mock seeds
 * — reusing the single-event overview helper as `/jobs/{id}/events/{seq}/overview`
 * — so mock mode stays at parity with live `/workspace/events` and the parity
 * guard can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveEventOverview } from "./eventOverview";
import { JOB_EVENT_TYPES } from "./eventStats";
import type {
  EventTypeCount,
  Job,
  JobEvent,
  JobEventType,
  Project,
  WorkspaceEventBoard,
  WorkspaceEventRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/events` endpoint. */
export interface WorkspaceEventBoardOptions {
  readonly type?: JobEventType;
  readonly projectId?: string;
  readonly limit?: number;
}

export const DEFAULT_WORKSPACE_EVENT_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's canonical `type` filter, optional-UUID `project_id` and
 * `limit` bounds (ge=1, le=100) so mock and live fail identically with the shared
 * normalized 422 envelope. An unknown project id is a 404 checked by the fetch
 * layer.
 */
export function validateWorkspaceEventBoardArgs(options: WorkspaceEventBoardOptions = {}): void {
  const { type, projectId, limit } = options;
  if (type !== undefined && !JOB_EVENT_TYPES.includes(type)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid event type.",
      details: [
        {
          field: "type",
          message: "type must be one of status, progress, intermediate, result, error, log",
        },
      ],
    });
  }
  if (projectId !== undefined && !UUID_PATTERN.test(projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > MAX_BOARD_LIMIT)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Event board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: join each event to
 * its parent job for operation/project identity (skipping orphans), optionally
 * scope to one project and/or event type, count the whole filtered scope into
 * zero-filled canonical event-type buckets, then compose a bounded newest-first
 * page from the canonical single-event overview derivation (with an empty recent
 * sibling page, since that is not part of a board row). Empty stores yield a
 * zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceEvents(
  events: readonly JobEvent[],
  jobs: readonly Job[],
  projects: readonly Project[],
  now: string,
  options: WorkspaceEventBoardOptions = {},
): WorkspaceEventBoard {
  const { type, projectId, limit = DEFAULT_WORKSPACE_EVENT_BOARD_LIMIT } = options;

  const jobMeta = new Map<string, { operationId: string; projectId: string }>();
  for (const job of jobs) {
    if (!job.id || !job.project_id) continue;
    jobMeta.set(job.id, { operationId: job.operation_id, projectId: job.project_id });
  }

  const candidates: JobEvent[] = [];
  for (const event of events) {
    const meta = jobMeta.get(event.job_id);
    if (meta === undefined) continue;
    if (projectId !== undefined && meta.projectId !== projectId) continue;
    if (type !== undefined && event.type !== type) continue;
    candidates.push(event);
  }

  candidates.sort(
    (a, b) =>
      b.timestamp.localeCompare(a.timestamp) ||
      b.job_id.localeCompare(a.job_id) ||
      b.seq - a.seq,
  );

  const typeCounts = new Map<string, number>();
  for (const current of JOB_EVENT_TYPES) typeCounts.set(current, 0);
  for (const event of candidates) {
    typeCounts.set(event.type, (typeCounts.get(event.type) ?? 0) + 1);
  }

  const boardEvents: WorkspaceEventRow[] = candidates.slice(0, limit).map((event) => {
    const overview = deriveEventOverview(
      event.job_id,
      event.seq,
      { events, jobs, projects, now },
      { recentLimit: 0 },
    );
    return {
      job_id: overview.job_id,
      seq: overview.seq,
      type: overview.type,
      operation_id: overview.operation_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      status: overview.status ?? null,
      progress: overview.progress ?? null,
      message: overview.message ?? null,
      asset_id: overview.asset_id ?? null,
      error: overview.error ?? null,
      timestamp: overview.timestamp,
      counts: overview.counts,
    };
  });

  const byType: EventTypeCount[] = JOB_EVENT_TYPES.map((current) => ({
    type: current,
    count: typeCounts.get(current) ?? 0,
  }));

  return {
    events: boardEvents,
    total: candidates.length,
    by_type: byType,
    generated_at: now,
  };
}

/** Query-string values for the live `/workspace/events` request. */
export function workspaceEventBoardQueryParams(
  options: WorkspaceEventBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    type: options.type,
    project_id: options.projectId,
    limit: options.limit,
  };
}

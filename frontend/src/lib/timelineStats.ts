/**
 * Authoritative unified timeline statistics derivation + query helpers (C369
 * follow-up).
 *
 * The backend (`TimelineStatsRepository`) keeps no second index: it reuses the
 * very same cross-domain derivation as the unified timeline feed with an
 * effectively unlimited limit, then aggregates those entries into a snapshot.
 * `lib/timelineStats` reproduces that derivation by building the feed through
 * `lib/timeline`, so the feed and the snapshot can never drift in mock mode
 * either and the parity guard can drive both transports over the same seeds.
 */

import { ApiError } from "../api/client";
import { deriveTimeline, type TimelineSeeds } from "./timeline";
import type { TimelineEntry, TimelineStats } from "./types";

/** Optional scope mirrored from the authoritative `/timeline/stats` endpoint. */
export interface TimelineStatsOptions {
  readonly projectId?: string;
}

/** The feed caps its HTTP page at 100; the repository asks for every entry. */
export const ALL_TIMELINE_ENTRIES = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` validation so mock and live
 * fail identically with the shared normalized error envelope. An unknown (but
 * well-formed) project is checked against the project seeds by the mock fetch
 * and raises a normalized 404, matching the backend's project guard.
 */
export function validateTimelineStatsArgs(options: TimelineStatsOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
}

/**
 * Derive timeline metrics exactly as the backend repository does: build the
 * newest-first feed over the authoritative stores (unlimited so totals and
 * breakdowns cover every entry), reuse the feed's zero-filled `by_kind`
 * buckets, count entries per project sorted by descending count then project
 * id, take the newest entry by `(occurred_at, id)` and leave counts/recency
 * unbounded. An empty scope yields zero counts, zero-filled kind buckets, an
 * empty `by_project` and `newest_entry_at: null` (never an error).
 */
export function deriveTimelineStats(
  seeds: TimelineSeeds,
  options: TimelineStatsOptions = {},
): TimelineStats {
  const feed = deriveTimeline(seeds, {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_TIMELINE_ENTRIES,
  });
  const entries: TimelineEntry[] = feed.items ?? [];

  const entriesByProject = new Map<string, number>();
  for (const entry of entries) {
    if (entry.project_id == null) continue;
    entriesByProject.set(entry.project_id, (entriesByProject.get(entry.project_id) ?? 0) + 1);
  }
  const byProject = [...entriesByProject.entries()]
    .map(([projectId, count]) => ({ project_id: projectId, entries: count }))
    .sort((a, b) => b.entries - a.entries || a.project_id.localeCompare(b.project_id));

  let newest: TimelineEntry | undefined;
  for (const entry of entries) {
    if (
      newest === undefined ||
      entry.occurred_at > newest.occurred_at ||
      (entry.occurred_at === newest.occurred_at && entry.id > newest.id)
    ) {
      newest = entry;
    }
  }

  return {
    total_entries: feed.total,
    total_projects: entriesByProject.size,
    by_kind: feed.by_kind ?? [],
    by_project: byProject,
    newest_entry_at: newest?.occurred_at ?? null,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/timeline/stats` request. */
export function timelineStatsQueryParams(
  options: TimelineStatsOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId };
}

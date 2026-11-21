/**
 * Authoritative single timeline-entry overview derivation + query helpers (C374
 * follow-up).
 *
 * The backend (`TimelineOverviewRepository`) keeps no second index: it reuses the
 * very same cross-domain derivation as the unified timeline feed with an
 * effectively unlimited limit, then projects one entry (addressed by a stable
 * `<kind>:<uuid>` composite key) with its joined project context and a bounded
 * newest-first page of siblings from the same project. `lib/timelineOverview`
 * reproduces that derivation by building the feed through `lib/timeline`, so the
 * feed, the snapshot and the single-entry view can never drift in mock mode
 * either and the parity guard can drive both transports over the same seeds.
 */

import { ApiError } from "../api/client";
import { deriveTimeline, type TimelineSeeds } from "./timeline";
import type { TimelineEntry, TimelineKind, TimelineOverview } from "./types";

/** Optional page bound mirrored from the authoritative `/timeline/{key}/overview` endpoint. */
export interface TimelineOverviewOptions {
  readonly recentLimit?: number;
}

/** The feed caps its HTTP page at 100; the repository asks for every entry. */
export const ALL_TIMELINE_ENTRIES = 1_000_000_000;
export const DEFAULT_TIMELINE_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;
export const UNKNOWN_TIMELINE_PROJECT_NAME = "Unknown project";

/** Canonical domain kinds in the backend's `get_args(TimelineKind)` order. */
const VALID_KINDS: readonly TimelineKind[] = [
  "project",
  "asset",
  "job",
  "conversation",
  "message",
  "comment",
  "upload",
];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Build the stable composite key the authoritative endpoint addresses entries by. */
export function buildTimelineEntryKey(kind: TimelineKind, id: string): string {
  return `${kind}:${id}`;
}

/** Split a composite key into its kind prefix and raw entity id. */
function parseTimelineEntryKey(entryKey: string): { kind: string; id: string } | undefined {
  const separator = entryKey.indexOf(":");
  if (separator <= 0) return undefined;
  return { kind: entryKey.slice(0, separator), id: entryKey.slice(separator + 1) };
}

/**
 * Mirror the router/repository validation so mock and live fail identically:
 * a key must be `<known-kind>:<uuid>` and `recent_limit` must be in 1..50. A
 * well-formed key with no live entry is a 404 resolved to `undefined` by both
 * fetch layers, so validation happens before that check here too.
 */
export function validateTimelineOverviewArgs(
  entryKey: string,
  options: TimelineOverviewOptions = {},
): void {
  const parsed = parseTimelineEntryKey(entryKey);
  if (parsed === undefined || !VALID_KINDS.includes(parsed.kind as TimelineKind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: `Malformed timeline entry key '${entryKey}'.`,
      details: [{ field: "entry_key", message: "Expected '<kind>:<uuid>' with a known kind" }],
    });
  }
  if (!UUID_PATTERN.test(parsed.id)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: `Malformed timeline entry key '${entryKey}'.`,
      details: [{ field: "entry_key", message: "Expected a UUID after the kind prefix" }],
    });
  }
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Timeline overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive a single-entry snapshot exactly as the backend repository does. The
 * target is found in the unlimited feed by `(kind, id)`; a well-formed key with
 * no live entry throws the shared 404 envelope (the fetch layers normalize it
 * to `undefined`). Project totals and the zero-filled `by_kind` breakdown reuse
 * the canonical feed derivation, counts stay unbounded, and the sibling page is
 * the newest-first `(occurred_at, kind, id)` slice of the same project.
 */
export function deriveTimelineOverview(
  entryKey: string,
  seeds: TimelineSeeds,
  options: TimelineOverviewOptions = {},
): TimelineOverview {
  const parsed = parseTimelineEntryKey(entryKey);
  const kind = parsed?.kind as TimelineKind;
  const entityId = parsed?.id ?? "";
  const feed = deriveTimeline(seeds, { limit: ALL_TIMELINE_ENTRIES });
  const entries: TimelineEntry[] = feed.items ?? [];
  const entry = entries.find((candidate) => candidate.id === entityId && candidate.kind === kind);
  if (entry === undefined) {
    throw new ApiError({
      status: 404,
      code: "timeline_entry_not_found",
      message: `Timeline entry '${entryKey}' was not found.`,
    });
  }

  const { recentLimit = DEFAULT_TIMELINE_OVERVIEW_RECENT_LIMIT } = options;
  const projectEntries = entries.filter((candidate) => candidate.project_id === entry.project_id);
  const kindCounts = new Map<TimelineKind, number>();
  for (const candidate of projectEntries) {
    kindCounts.set(candidate.kind, (kindCounts.get(candidate.kind) ?? 0) + 1);
  }
  const byKind = VALID_KINDS.map((entryKind) => ({
    kind: entryKind,
    count: kindCounts.get(entryKind) ?? 0,
  }));

  const siblings = [...projectEntries].sort(
    (a, b) =>
      b.occurred_at.localeCompare(a.occurred_at) ||
      b.kind.localeCompare(a.kind) ||
      b.id.localeCompare(a.id),
  );
  const projectName =
    seeds.projects.find((candidate) => candidate.id === entry.project_id)?.name ??
    UNKNOWN_TIMELINE_PROJECT_NAME;

  return {
    entry_key: entryKey,
    kind: entry.kind,
    entry_id: entry.id,
    project_id: entry.project_id ?? null,
    project_name: projectName,
    occurred_at: entry.occurred_at,
    label: entry.label,
    detail: entry.detail ?? null,
    tone: entry.tone,
    counts: {
      project_entries: projectEntries.length,
      project_kinds: kindCounts.size,
      workspace_entries: feed.total,
      by_kind: byKind,
    },
    recent_entries: siblings.slice(0, recentLimit),
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/timeline/{key}/overview` request. */
export function timelineOverviewQueryParams(
  options: TimelineOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { recent_limit: options.recentLimit };
}

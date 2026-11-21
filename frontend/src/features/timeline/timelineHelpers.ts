/**
 * Display models for the authoritative unified workspace timeline (C365/C367/
 * C368 follow-up).
 *
 * The backend derives the newest-first cross-domain stream fresh from the same
 * authoritative stores the individual feeds read — there is no second index.
 * `useTimeline` is the only data source; this module turns its canonical payload
 * into render-ready rows, filters, labels and deep links so the panel JSX stays
 * free of inline derivation and both transports render identically. Every helper
 * tolerates `undefined` (query not settled / failed) and returns render-safe
 * values.
 */

import type { TimelineOptions } from "../../lib/timeline";
import type { Timeline, TimelineEntry, TimelineKind, TimelineTone } from "../../lib/types";
import type { RouteId, RouteLocation } from "../../navigation/routes";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";

/** One rendered row in the unified timeline. */
export interface TimelineRow {
  /** Stable React key (`kind:id`), unique even when two kinds share an entity id. */
  readonly key: string;
  readonly entityId: string;
  readonly kind: TimelineKind;
  readonly kindLabel: string;
  /** Semantic tone supplied by the backend (succeeded job, failed asset, ...). */
  readonly tone: BadgeTone;
  readonly projectId: string;
  readonly label: string;
  readonly detail: string;
  readonly occurredAt: string;
  readonly relativeTime: string;
}

/** `TimelineTone` intentionally mirrors `BadgeTone` one-to-one. */
const BADGE_TONES: Readonly<Record<TimelineTone, BadgeTone>> = {
  neutral: "neutral",
  accent: "accent",
  success: "success",
  warning: "warning",
  danger: "danger",
  info: "info",
};

/** Human label for every canonical timeline kind, in backend enum order. */
export const TIMELINE_KIND_LABELS: Readonly<Record<TimelineKind, string>> = {
  project: "Project",
  asset: "Asset",
  job: "Job",
  conversation: "Conversation",
  message: "Message",
  comment: "Comment",
  upload: "Upload",
};

export interface TimelineKindFilter {
  readonly value: TimelineKind | "all";
  readonly label: string;
}

/** Kind chips shown above the stream; "all" leaves the query unfiltered. */
export const TIMELINE_KIND_FILTERS: readonly TimelineKindFilter[] = [
  { value: "all", label: "All" },
  { value: "project", label: "Projects" },
  { value: "asset", label: "Assets" },
  { value: "job", label: "Jobs" },
  { value: "conversation", label: "Conversations" },
  { value: "message", label: "Messages" },
  { value: "comment", label: "Comments" },
  { value: "upload", label: "Uploads" },
];

/** Page-size chips offered above the stream. */
export const TIMELINE_LIMITS: readonly number[] = [10, 25, 50];

const NO_DETAIL = "—";
const UNKNOWN_KIND = "Event";

/** Hook query options derived from the scope, kind filter and page size. */
export function buildTimelineOptions(
  projectId: string | undefined,
  kind: TimelineKind | "all",
  limit: number,
): TimelineOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(kind === "all" ? {} : { kind }),
    limit,
  };
}

/** Map the canonical (already newest-first) payload to render-ready rows. */
export function timelineRows(
  feed: Timeline | undefined,
  now: number = Date.now(),
): readonly TimelineRow[] {
  const items: readonly TimelineEntry[] = feed?.items ?? [];
  return items.map((entry) => ({
    key: `${entry.kind}:${entry.id}`,
    entityId: entry.id,
    kind: entry.kind,
    kindLabel: TIMELINE_KIND_LABELS[entry.kind] ?? UNKNOWN_KIND,
    tone: entry.tone ? (BADGE_TONES[entry.tone] ?? "neutral") : "neutral",
    projectId: entry.project_id ?? "",
    label: entry.label?.trim() || UNKNOWN_KIND,
    detail: entry.detail?.trim() || NO_DETAIL,
    occurredAt: entry.occurred_at,
    relativeTime: formatRelative(entry.occurred_at, now),
  }));
}

/** Header description derived from visible rows and the untruncated total. */
export function timelineSummary(rows: readonly TimelineRow[], total?: number): string {
  if (rows.length === 0) return "No timeline entries";
  const count = total ?? rows.length;
  return `${count} entr${count === 1 ? "y" : "ies"} · latest: ${rows[0]?.label ?? "—"}`;
}

/** One zero-filled per-kind count rendered as a compact breakdown chip. */
export interface TimelineKindBreakdown {
  readonly kind: TimelineKind;
  readonly label: string;
  readonly count: number;
}

/** Preserve the backend's zero-filled canonical order so the view cannot drift. */
export function timelineKindBreakdown(
  feed: Timeline | undefined,
): readonly TimelineKindBreakdown[] {
  return (feed?.by_kind ?? []).map((entry) => ({
    kind: entry.kind,
    label: TIMELINE_KIND_LABELS[entry.kind] ?? UNKNOWN_KIND,
    count: entry.count,
  }));
}

/** Compact relative "generated at" label for the stream footer. */
export function timelineGeneratedAtLabel(
  feed: Timeline | undefined,
  now: number = Date.now(),
): string {
  if (!feed?.generated_at) return "";
  return formatRelative(feed.generated_at, now);
}

/** Scope- and filter-aware empty-state copy. */
export function timelineEmptyDescription(
  projectScoped: boolean,
  kind: TimelineKind | "all",
): string {
  const subject =
    kind === "all"
      ? "projects, assets, jobs, conversations, messages, comments and uploads"
      : `${TIMELINE_KIND_LABELS[kind].toLowerCase()} entries`;
  return projectScoped
    ? `No ${subject} in this project will appear here as work happens.`
    : `No ${subject} across the workspace will appear here as work happens.`;
}

/** Where choosing a row takes the user (deep link via the UI store). */
export interface TimelineNavigation {
  readonly route: RouteId;
  readonly params?: Omit<RouteLocation, "route">;
  /** Assets scope the browser to the owning project before opening detail. */
  readonly assetsProjectId?: string;
}

/** Entity kinds without a dedicated detail route resolve to their project. */
function projectDetailOr(fallback: RouteId, projectId: string): TimelineNavigation {
  return projectId
    ? { route: "projects", params: { projectId } }
    : { route: fallback };
}

/**
 * Map a timeline row to the route + deep-link params that open its entity.
 * Project/asset/conversation have dedicated deep links; the remaining kinds
 * open their owning project (where the matching detail panels live) or the
 * closest workspace screen when no project is attached.
 */
export function timelineNavigation(row: TimelineRow): TimelineNavigation {
  switch (row.kind) {
    case "project":
      return { route: "projects", params: { projectId: row.entityId } };
    case "asset":
      return {
        route: "assets",
        params: { assetId: row.entityId },
        assetsProjectId: row.projectId || undefined,
      };
    case "conversation":
      return { route: "chat", params: { conversationId: row.entityId } };
    case "job":
      return projectDetailOr("jobs", row.projectId);
    case "message":
      return projectDetailOr("chat", row.projectId);
    case "comment":
      return projectDetailOr("projects", row.projectId);
    case "upload":
      return projectDetailOr("home", row.projectId);
  }
}

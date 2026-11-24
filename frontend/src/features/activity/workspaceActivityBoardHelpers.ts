/**
 * Display models for the authoritative workspace activity board (C622 backend /
 * C624 mocks / C625 CI follow-up). Every value rendered by
 * `WorkspaceActivityBoardPanel` is derived here from the raw
 * `WorkspaceActivityBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Activity kind labels/tones/severity and
 * recency come from the canonical activity helpers, and the zero-filled kind
 * breakdown mirrors `ACTIVITY_STAT_KINDS` behind `/workspace/activity` — so this
 * view cannot drift from `/activity/stats` or the canonical
 * `/activity/{event_id}/overview` each board row reuses.
 */

import { ACTIVITY_STAT_KINDS } from "../../lib/activityStats";
import type { WorkspaceActivityBoardOptions } from "../../lib/workspaceActivity";
import type {
  ActivityKind,
  WorkspaceActivityBoard,
  WorkspaceActivityRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { ACTIVITY_KIND_FILTERS, ACTIVITY_KIND_LABELS } from "./activityHelpers";
import { ACTIVITY_KIND_TONES } from "./activityStatsHelpers";
import {
  activityOverviewKindLabel,
  activityOverviewKindTone,
  activityOverviewRelativeLabel,
  activityOverviewTone,
} from "./activityOverviewHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_ACTIVITY_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Default page size, matching the endpoint default. */
export const WORKSPACE_ACTIVITY_BOARD_DEFAULT_LIMIT = 20;

/** Kind chips shown above the board; "all" leaves the query unfiltered. Reuses the feed's canonical chips. */
export const WORKSPACE_ACTIVITY_BOARD_KIND_FILTERS = ACTIVITY_KIND_FILTERS;

/** Hook query options from the active kind filter, project scope and page size. */
export function buildWorkspaceActivityBoardOptions(
  kind: ActivityKind | "all",
  projectId?: string,
  limit: number = WORKSPACE_ACTIVITY_BOARD_DEFAULT_LIMIT,
): WorkspaceActivityBoardOptions {
  return {
    ...(kind === "all" ? {} : { kind }),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined | null): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/**
 * Compact whole-project count line derived from the canonical single-event
 * overview counts. Both buckets are shown (they are never bounded by the page)
 * and a missing row renders as an entirely zero-filled line.
 */
export function workspaceActivityBoardCountsLabel(row?: WorkspaceActivityRow): string {
  return [
    plural(count(row?.counts?.total_events), "event"),
    plural(count(row?.counts?.total_participants), "participant"),
  ].join(" · ");
}

/** Render-ready row for one activity event on the board. */
export interface WorkspaceActivityBoardRowModel {
  readonly id: string;
  readonly kind: ActivityKind;
  readonly kindLabel: string;
  readonly kindTone: BadgeTone;
  readonly tone: BadgeTone;
  readonly label: string;
  readonly detail: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly actorLabel: string;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving newest-first wire order. */
export function workspaceActivityBoardRows(
  board?: WorkspaceActivityBoard,
  now: number = Date.now(),
): readonly WorkspaceActivityBoardRowModel[] {
  const activities: readonly WorkspaceActivityRow[] = board?.activities ?? [];
  return activities.map((row) => ({
    id: row.id,
    kind: row.kind,
    kindLabel: activityOverviewKindLabel(row.kind),
    kindTone: activityOverviewKindTone(row.kind),
    tone: activityOverviewTone(row.tone),
    label: row.label?.trim() || "Activity event",
    detail: row.detail?.trim() || "",
    projectId: row.project_id,
    projectName: row.project_name?.trim() || "Unknown project",
    actorLabel: row.actor_id,
    countsLabel: workspaceActivityBoardCountsLabel(row),
    timestamp: row.timestamp,
    relativeTime: activityOverviewRelativeLabel(row.timestamp, now),
  }));
}

export interface WorkspaceActivityBoardBreakdownChip {
  readonly key: ActivityKind;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled, canonically ordered asset/publish/job/comment breakdown for the whole filtered scope. */
export function workspaceActivityBoardKindBreakdown(
  board?: WorkspaceActivityBoard,
): readonly WorkspaceActivityBoardBreakdownChip[] {
  const buckets = board?.by_kind ?? [];
  return ACTIVITY_STAT_KINDS.map((kind) => ({
    key: kind,
    label: ACTIVITY_KIND_LABELS[kind] ?? "Event",
    count: count(buckets.find((bucket) => Boolean(bucket) && bucket.kind === kind)?.count),
    tone: ACTIVITY_KIND_TONES[kind] ?? "neutral",
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceActivityBoardSummary(
  rows: readonly WorkspaceActivityBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No workspace activity";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "event")} in scope · latest: ${rows[0]?.label ?? "—"}`;
}

/** True when the snapshot carries any event (the whole-scope count is authoritative). */
export function hasWorkspaceActivityBoardData(board?: WorkspaceActivityBoard): boolean {
  return count(board?.total) > 0 || (board?.activities?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceActivityBoardEmptyDescription(
  kind: ActivityKind | "all",
  projectScoped: boolean,
): string {
  if (kind !== "all") {
    return `No ${ACTIVITY_KIND_LABELS[kind]?.toLowerCase() ?? ""} events match this filter. Try a different kind or clear it.`;
  }
  return projectScoped
    ? "Activity events in this project will appear here."
    : "Asset, publish, job and comment events will appear here as the studio works.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceActivityBoardGeneratedAtLabel(
  board?: WorkspaceActivityBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

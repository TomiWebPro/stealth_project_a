/**
 * Display models for the authoritative workspace collaboration board (C680
 * backend / C681 mocks / C682 CI follow-up). Every value rendered by
 * `WorkspaceCollaborationBoardPanel` is derived here from the raw
 * `WorkspaceCollaborationBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Signal/state labels and tones and the comment
 * body preview come from the canonical collaboration feed helpers, and the
 * zero-filled state breakdown mirrors `PRESENCE_STATES` behind
 * `/workspace/collaboration` — so this view cannot drift from the canonical
 * `/collaboration/feed`, `/collaboration/stats` or single-signal overview each
 * board row reuses.
 */

import { buildCollaborationSignalKey } from "../../lib/collaborationOverview";
import type {
  CollaborationSignal,
  WorkspaceCollaborationBoard,
  WorkspaceCollaborationRow,
} from "../../lib/types";
import type { WorkspaceCollaborationBoardOptions } from "../../lib/workspaceCollaboration";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  collaborationBodyPreview,
  collaborationSignalLabel,
  collaborationSignalTone,
  COLLABORATION_FEED_SIGNAL_FILTERS,
  presenceStateLabel,
  presenceStateTone,
  shortCollaborationId,
} from "./collaborationFeedHelpers";
import { collaborationStateRows, type CollaborationStateRow } from "./collaborationStatsHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_COLLABORATION_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Default page size, matching the endpoint default. */
export const WORKSPACE_COLLABORATION_BOARD_DEFAULT_LIMIT = 20;

/** Signal chips shown above the board; `undefined` leaves the query unfiltered. Reuses the feed's canonical chips. */
export const WORKSPACE_COLLABORATION_BOARD_SIGNAL_FILTERS = COLLABORATION_FEED_SIGNAL_FILTERS;

/** Hook query options from the active signal filter, project scope and page size. */
export function buildWorkspaceCollaborationBoardOptions(
  signal: CollaborationSignal | undefined,
  projectId?: string,
  limit: number = WORKSPACE_COLLABORATION_BOARD_DEFAULT_LIMIT,
): WorkspaceCollaborationBoardOptions {
  return {
    ...(signal ? { signal } : {}),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined | null): number {
  return Number.isFinite(value) ? Math.max(0, Math.trunc(value as number)) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/**
 * Compact whole-project count line derived from the canonical single-signal
 * overview counts. Project/workspace signals and participants are all shown
 * (never bounded by the page) and a missing row renders as a zero-filled line.
 */
export function workspaceCollaborationBoardCountsLabel(
  row?: WorkspaceCollaborationRow,
): string {
  return [
    plural(count(row?.counts?.project_signals), "signal") + " in project",
    plural(count(row?.counts?.project_participants), "participant"),
    plural(count(row?.counts?.workspace_signals), "signal") + " workspace",
  ].join(" · ");
}

/** Render-ready row for one collaboration signal on the board. */
export interface WorkspaceCollaborationBoardRowModel {
  readonly id: string;
  readonly signalId: string;
  readonly signal: CollaborationSignal;
  readonly signalLabel: string;
  readonly signalTone: BadgeTone;
  readonly projectId: string;
  readonly projectName: string;
  readonly actorLabel: string;
  readonly hasState: boolean;
  readonly stateLabel: string;
  readonly stateTone: BadgeTone;
  readonly detail: string;
  readonly hasDetail: boolean;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/**
 * Map the canonical board page to render-ready rows, preserving the wire's
 * newest-first `(occurred_at, signal_id, signal, project_id)` order and using
 * the same stable composite key as the single-signal overview.
 */
export function workspaceCollaborationBoardRows(
  board?: WorkspaceCollaborationBoard,
  now: number = Date.now(),
): readonly WorkspaceCollaborationBoardRowModel[] {
  const signals: readonly WorkspaceCollaborationRow[] = board?.signals ?? [];
  return signals.map((row) => {
    const state = row.signal === "presence" ? (row.state ?? null) : null;
    const detail =
      row.signal === "presence"
        ? (state ? presenceStateLabel(state) : "")
        : collaborationBodyPreview(row.body);
    return {
      id: buildCollaborationSignalKey(row.signal, row.project_id, row.signal_id),
      signalId: row.signal_id,
      signal: row.signal,
      signalLabel: collaborationSignalLabel(row.signal),
      signalTone: collaborationSignalTone(row.signal),
      projectId: row.project_id,
      projectName: row.project_name?.trim() || "Unknown project",
      actorLabel: shortCollaborationId(row.actor_id ?? "", "Actor"),
      hasState: state !== null,
      stateLabel: state ? presenceStateLabel(state) : "",
      stateTone: state ? presenceStateTone(state) : "neutral",
      detail,
      hasDetail: detail.length > 0,
      countsLabel: workspaceCollaborationBoardCountsLabel(row),
      timestamp: row.occurred_at,
      relativeTime: formatRelative(row.occurred_at, now),
    };
  });
}

/**
 * Zero-filled online/away/offline breakdown for the whole project scope,
 * delegating to the canonical collaboration-stats projection so labels, tones
 * and ordering cannot drift from `/collaboration/stats`.
 */
export function workspaceCollaborationBoardStateBreakdown(
  board?: WorkspaceCollaborationBoard,
): readonly CollaborationStateRow[] {
  const byState = (board?.by_state ?? [])
    .filter((entry) => Boolean(entry) && Number.isFinite(entry.count) && entry.count >= 0)
    .map((entry) => ({ state: entry.state, count: Math.trunc(entry.count) }));
  return collaborationStateRows({
    total_presence: 0,
    total_comments: 0,
    total_participants: 0,
    by_state: byState,
    generated_at: board?.generated_at ?? "",
  });
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceCollaborationBoardSummary(
  rows: readonly WorkspaceCollaborationBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No collaboration signals";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "signal")} in scope · latest in ${rows[0]?.projectName ?? "—"}`;
}

/** True when the snapshot carries any signal (the whole-scope count is authoritative). */
export function hasWorkspaceCollaborationBoardData(board?: WorkspaceCollaborationBoard): boolean {
  return count(board?.total) > 0 || (board?.signals?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceCollaborationBoardEmptyDescription(
  signalFiltered: boolean,
  projectScoped: boolean,
): string {
  if (signalFiltered) {
    return "No signals of this kind match. Try a different signal or clear the filter.";
  }
  return projectScoped
    ? "Presence and comments in this project will appear here."
    : "Presence and comments will appear here as teammates interact with projects.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceCollaborationBoardGeneratedAtLabel(
  board?: WorkspaceCollaborationBoard,
  now: number = Date.now(),
): string {
  return board?.generated_at ? formatRelative(board.generated_at, now) : "";
}

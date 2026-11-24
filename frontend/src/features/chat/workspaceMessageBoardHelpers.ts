/**
 * Display models for the authoritative workspace message board (C626 backend /
 * C628 mocks / C629 CI follow-up). Every value rendered by
 * `WorkspaceMessageBoardPanel` is derived here from the raw
 * `WorkspaceMessageBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Role/status labels, tones, content previews
 * and the zero-filled breakdown order come from the canonical message
 * feed/overview/stats helpers and the `MESSAGE_ROLES` literal behind
 * `/workspace/messages` — so this view cannot drift from the feed,
 * `/messages/stats` or the canonical single-message overview each board row
 * reuses.
 */

import { MESSAGE_ROLES } from "../../lib/conversationStats";
import {
  DEFAULT_WORKSPACE_MESSAGES_BOARD_LIMIT,
  type WorkspaceMessagesBoardOptions,
} from "../../lib/workspaceMessages";
import type {
  MessageRole,
  WorkspaceMessageBoard,
  WorkspaceMessageRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { conversationFeedRoleLabel, conversationFeedRoleTone } from "./conversationFeedHelpers";
import { MESSAGE_ROLE_LABELS, MESSAGE_ROLE_TONES } from "./conversationStatsHelpers";
import {
  messageFeedAttachmentLabel,
  messageFeedOperationLabel,
  messageFeedStatusLabel,
  messageFeedStatusTone,
} from "./messageFeedHelpers";
import {
  messageOverviewContentPreview,
  messageOverviewPositionLabel,
} from "./messageOverviewHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_MESSAGE_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Role chips offered above the board; `undefined` means "all roles". */
export const WORKSPACE_MESSAGE_BOARD_ROLE_FILTERS: readonly (MessageRole | undefined)[] = [
  undefined,
  ...MESSAGE_ROLES,
];

/** Hook query options from the active role filter, project scope and page size. */
export function buildWorkspaceMessageBoardOptions(
  role?: MessageRole,
  projectId?: string,
  limit: number = DEFAULT_WORKSPACE_MESSAGES_BOARD_LIMIT,
): WorkspaceMessagesBoardOptions {
  return {
    ...(role ? { role } : {}),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined | null): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  if (/[^aeiou]y$/.test(noun)) return `${value} ${noun.slice(0, -1)}ies`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/** Friendly label for a filter chip (`undefined` is the unfiltered "All" chip). */
export function workspaceMessageBoardRoleChipLabel(role: MessageRole | undefined): string {
  return role ? MESSAGE_ROLE_LABELS[role] ?? role : "All";
}

/**
 * Compact whole-conversation count line derived from the canonical
 * single-message overview counts. The total is never bounded by the board page;
 * role/status buckets with no messages are excluded so a zero-filled payload
 * renders "0 messages · 0 roles · 0 statuses" rather than misleading buckets.
 */
export function workspaceMessageBoardCountsLabel(row?: WorkspaceMessageRow): string {
  const counts = row?.counts;
  const roles = (counts?.by_role ?? []).filter((bucket) => count(bucket?.count) > 0).length;
  const statuses = (counts?.by_status ?? []).filter((bucket) => count(bucket?.count) > 0).length;
  return [
    plural(count(counts?.total), "message"),
    plural(roles, "role"),
    plural(statuses, "status"),
  ].join(" · ");
}

/** Render-ready row for one message on the board. */
export interface WorkspaceMessageBoardRowModel {
  readonly id: string;
  readonly messageId: string;
  readonly conversationId: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly conversationTitle: string;
  readonly roleLabel: string;
  readonly roleTone: BadgeTone;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone;
  readonly positionLabel: string;
  readonly excerpt: string;
  readonly hasPreview: boolean;
  readonly hasAttachments: boolean;
  readonly attachmentLabel: string;
  readonly hasOperation: boolean;
  readonly operationLabel: string;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/**
 * Map the canonical board page to render-ready rows, preserving the wire order
 * (the backend already sorts newest-first by `(created_at, message_id)`). Rows
 * missing an identity are skipped so a malformed row can never break the list.
 */
export function workspaceMessageBoardRows(
  board?: WorkspaceMessageBoard,
  now: number = Date.now(),
): readonly WorkspaceMessageBoardRowModel[] {
  const messages: readonly WorkspaceMessageRow[] = board?.messages ?? [];
  const rows: WorkspaceMessageBoardRowModel[] = [];
  for (const row of messages) {
    if (!row.message_id || !row.conversation_id) continue;
    const hasPreview = Boolean(row.content?.trim());
    const attachmentCount = count(row.attachments?.length);
    rows.push({
      id: row.message_id,
      messageId: row.message_id,
      conversationId: row.conversation_id,
      projectId: row.project_id,
      projectName: row.project_name?.trim() || "Unknown project",
      conversationTitle: row.conversation_title?.trim() || "Untitled conversation",
      roleLabel: conversationFeedRoleLabel(row.role),
      roleTone: conversationFeedRoleTone(row.role),
      statusLabel: messageFeedStatusLabel(row.status),
      statusTone: messageFeedStatusTone(row.status),
      positionLabel: messageOverviewPositionLabel(row.position),
      excerpt: hasPreview ? messageOverviewContentPreview(row.content, 140) : "No content",
      hasPreview,
      hasAttachments: attachmentCount > 0,
      attachmentLabel: messageFeedAttachmentLabel(attachmentCount),
      hasOperation: Boolean(row.operation_id),
      operationLabel: messageFeedOperationLabel(row.operation_id),
      countsLabel: workspaceMessageBoardCountsLabel(row),
      timestamp: row.created_at,
      relativeTime: formatRelative(row.created_at, now),
    });
  }
  return rows;
}

export interface WorkspaceMessageBoardBreakdownChip {
  readonly key: MessageRole;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled message-role breakdown describing the whole filtered scope. */
export function workspaceMessageBoardRoleBreakdown(
  board?: WorkspaceMessageBoard,
): readonly WorkspaceMessageBoardBreakdownChip[] {
  const buckets = board?.by_role ?? [];
  return MESSAGE_ROLES.map((role) => ({
    key: role,
    label: MESSAGE_ROLE_LABELS[role] ?? role,
    count: count(buckets.find((bucket) => bucket?.role === role)?.count),
    tone: MESSAGE_ROLE_TONES[role] ?? "neutral",
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceMessageBoardSummary(
  rows: readonly WorkspaceMessageBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No messages";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "message")} in scope · latest: ${rows[0]?.conversationTitle ?? "—"}`;
}

/** True when the snapshot carries any message (the whole-scope count is authoritative). */
export function hasWorkspaceMessageBoardData(board?: WorkspaceMessageBoard): boolean {
  return count(board?.total) > 0 || (board?.messages?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceMessageBoardEmptyDescription(
  roleFiltered: boolean,
  projectScoped: boolean,
): string {
  if (roleFiltered) {
    return "No messages match this role filter. Try a different role or clear it.";
  }
  return projectScoped
    ? "Messages in this project will appear here."
    : "Messages will appear here as workspaces chat with the studio.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceMessageBoardGeneratedAtLabel(
  board?: WorkspaceMessageBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

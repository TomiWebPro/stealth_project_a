/**
 * Display models for the authoritative workspace conversation board (C597/C598
 * follow-up). Every value rendered by `WorkspaceConversationBoardPanel` is
 * derived here from the raw `WorkspaceConversationBoard` payload so loading/
 * error/missing/empty/populated states stay consistent across mock and live
 * transports and the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Role labels, tones and the zero-filled
 * breakdown order are reused from the canonical conversation feed/stats
 * helpers and the `MESSAGE_ROLES` literal behind `/workspace/conversations`, so
 * this view cannot drift from the feed, `/conversations/{id}/overview` or
 * `/conversations/stats`.
 */

import { MESSAGE_ROLES } from "../../lib/conversationStats";
import type { WorkspaceConversationBoardOptions } from "../../lib/workspaceConversations";
import { DEFAULT_WORKSPACE_CONVERSATION_BOARD_LIMIT } from "../../lib/workspaceConversations";
import type {
  ConversationOverviewCounts,
  MessageRole,
  WorkspaceConversationBoard,
  WorkspaceConversationRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  conversationFeedMessageLabel,
  conversationFeedRoleLabel,
  conversationFeedRoleTone,
} from "./conversationFeedHelpers";
import { MESSAGE_ROLE_LABELS, MESSAGE_ROLE_TONES } from "./conversationStatsHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_CONVERSATION_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Role chips offered above the board; `undefined` means "all roles". */
export const WORKSPACE_CONVERSATION_BOARD_ROLE_FILTERS: readonly (MessageRole | undefined)[] = [
  undefined,
  ...MESSAGE_ROLES,
];

/** Hook query options from the active role filter, project scope and page size. */
export function buildWorkspaceConversationBoardOptions(
  role?: MessageRole,
  projectId?: string,
  limit: number = DEFAULT_WORKSPACE_CONVERSATION_BOARD_LIMIT,
): WorkspaceConversationBoardOptions {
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
export function workspaceConversationBoardRoleChipLabel(role: MessageRole | undefined): string {
  return role ? MESSAGE_ROLE_LABELS[role] ?? role : "All";
}

/**
 * Compact per-conversation count line derived from the canonical overview
 * counts. Roles/statuses with no messages are excluded so a zero-filled
 * backend payload renders "0 messages" rather than misleading bucket counts.
 */
export function workspaceConversationBoardCountsLabel(
  row?: WorkspaceConversationRow,
): string {
  const counts: ConversationOverviewCounts | undefined = row?.counts;
  const total = count(counts?.total) || count(row?.message_count);
  const roles = (counts?.by_role ?? []).filter((bucket) => count(bucket?.count) > 0).length;
  const statuses = (counts?.by_status ?? []).filter((bucket) => count(bucket?.count) > 0).length;
  return [
    conversationFeedMessageLabel(total),
    plural(roles, "role"),
    plural(statuses, "status"),
  ].join(" · ");
}

export interface WorkspaceConversationBoardRowModel {
  readonly id: string;
  readonly conversationId: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly title: string;
  readonly roleLabel: string;
  readonly roleTone: BadgeTone;
  readonly messageLabel: string;
  readonly countsLabel: string;
  readonly excerpt: string;
  readonly hasPreview: boolean;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspaceConversationBoardRows(
  board?: WorkspaceConversationBoard,
  now: number = Date.now(),
): readonly WorkspaceConversationBoardRowModel[] {
  const conversations: readonly WorkspaceConversationRow[] = board?.conversations ?? [];
  return conversations.map((row) => {
    const excerpt = row.last_message_excerpt?.trim() ?? "";
    return {
      id: row.conversation_id,
      conversationId: row.conversation_id,
      projectId: row.project_id,
      projectName: row.project_name?.trim() || "Unknown project",
      title: row.title?.trim() || "Untitled conversation",
      roleLabel: conversationFeedRoleLabel(row.last_message_role),
      roleTone: conversationFeedRoleTone(row.last_message_role),
      messageLabel: conversationFeedMessageLabel(count(row.message_count)),
      countsLabel: workspaceConversationBoardCountsLabel(row),
      excerpt: excerpt || "No messages yet",
      hasPreview: excerpt.length > 0,
      timestamp: row.updated_at,
      relativeTime: formatRelative(row.updated_at, now),
    };
  });
}

export interface WorkspaceConversationBoardBreakdownChip {
  readonly key: MessageRole;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled last-message-role breakdown describing the whole filtered scope. */
export function workspaceConversationBoardRoleBreakdown(
  board?: WorkspaceConversationBoard,
): readonly WorkspaceConversationBoardBreakdownChip[] {
  const buckets = board?.by_role ?? [];
  return MESSAGE_ROLES.map((role) => ({
    key: role,
    label: MESSAGE_ROLE_LABELS[role] ?? role,
    count: count(buckets.find((bucket) => bucket?.role === role)?.count),
    tone: MESSAGE_ROLE_TONES[role] ?? "neutral",
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceConversationBoardSummary(
  rows: readonly WorkspaceConversationBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No conversations";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "conversation")} in scope · latest: ${rows[0]?.title ?? "—"}`;
}

/** True when the snapshot carries any conversation (the whole-scope count is authoritative). */
export function hasWorkspaceConversationBoardData(board?: WorkspaceConversationBoard): boolean {
  return count(board?.total) > 0 || (board?.conversations?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceConversationBoardEmptyDescription(
  roleFiltered: boolean,
  projectScoped: boolean,
): string {
  if (roleFiltered) {
    return "No conversations match this role filter. Try a different role or clear it.";
  }
  return projectScoped
    ? "Conversations in this project will appear here."
    : "Conversations will appear here as the workspace starts chatting with the studio.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceConversationBoardGeneratedAtLabel(
  board?: WorkspaceConversationBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

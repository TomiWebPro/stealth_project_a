/**
 * Authoritative workspace conversation-board derivation + query helpers.
 *
 * The backend (`WorkspaceConversationsRepository`) keeps no second index: it
 * pages over the authoritative conversation store and composes every row from
 * the canonical `ConversationOverviewRepository.overview` derivation, so the
 * board cannot drift from `/conversations/{id}/overview`. `total` and the
 * zero-filled `by_role` breakdown describe the whole filtered scope and are
 * never bounded by `limit`; only `conversations` is a bounded newest-first page
 * with a deterministic `(updated_at, id)` tie-break.
 *
 * `lib/workspaceConversations` reproduces that composition from the shared mock
 * seeds — reusing the same single-conversation overview helper and the canonical
 * `MessageRole` literal as `/conversations/stats` — so mock mode stays at parity
 * with the live `/workspace/conversations` endpoint and the parity guard can
 * drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import {
  deriveConversationOverview,
  type ConversationOverviewSeeds,
} from "./conversationOverview";
import { MESSAGE_ROLES } from "./conversationStats";
import type {
  MessageRole,
  RoleMessageCount,
  WorkspaceConversationBoard,
  WorkspaceConversationRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/conversations` endpoint. */
export interface WorkspaceConversationBoardOptions {
  readonly role?: MessageRole;
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceConversationBoardSeeds extends ConversationOverviewSeeds {}

export const DEFAULT_WORKSPACE_CONVERSATION_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's literal `role` filter, optional-UUID `project_id` and
 * `limit` bounds (ge=1, le=100) so mock and live fail identically with the
 * shared normalized 422 envelope. An unknown project id is a 404 checked by the
 * fetch layer.
 */
export function validateWorkspaceConversationBoardArgs(
  options: WorkspaceConversationBoardOptions = {},
): void {
  const { role, projectId, limit } = options;
  if (role !== undefined && !MESSAGE_ROLES.includes(role)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid message role.",
      details: [{ field: "role", message: "role must be a valid message role" }],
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
  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Conversation board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Resolve each conversation's most-recent message role with a deterministic
 * `(created_at, id)` tie-break. Conversations with no messages carry no role and
 * contribute to no bucket, matching the backend repository.
 */
function lastMessageRoles(
  seeds: WorkspaceConversationBoardSeeds,
): Map<string, MessageRole> {
  const lastById = new Map<string, { created_at: string; id: string; role: MessageRole }>();
  for (const message of seeds.messages) {
    const current = lastById.get(message.conversation_id);
    if (
      !current ||
      message.created_at > current.created_at ||
      (message.created_at === current.created_at && message.id > current.id)
    ) {
      lastById.set(message.conversation_id, {
        created_at: message.created_at,
        id: message.id,
        role: message.role,
      });
    }
  }
  return new Map([...lastById].map(([conversationId, value]) => [conversationId, value.role]));
}

/**
 * Derive the board exactly as the backend repository does: apply the optional
 * project scope, reverse sort by `(updated_at, id)`, resolve last-message roles
 * over the whole message store, apply the optional role filter, count the whole
 * filtered scope before the page, then compose bounded rows from the canonical
 * single-conversation overview derivation (without its recent-message page).
 * Empty stores yield a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceConversationBoard(
  seeds: WorkspaceConversationBoardSeeds,
  options: WorkspaceConversationBoardOptions = {},
): WorkspaceConversationBoard {
  const { role, projectId, limit = DEFAULT_WORKSPACE_CONVERSATION_BOARD_LIMIT } = options;
  const roleOf = lastMessageRoles(seeds);

  const filtered = seeds.conversations
    .filter((conversation) => projectId === undefined || conversation.project_id === projectId)
    .sort(
      (a, b) =>
        b.updated_at.localeCompare(a.updated_at) || b.id.localeCompare(a.id),
    );

  const scoped =
    role === undefined ? filtered : filtered.filter((conversation) => roleOf.get(conversation.id) === role);

  const roleCounts = new Map<MessageRole, number>();
  for (const conversation of scoped) {
    const current = roleOf.get(conversation.id);
    if (current !== undefined) roleCounts.set(current, (roleCounts.get(current) ?? 0) + 1);
  }

  const conversations: WorkspaceConversationRow[] = scoped.slice(0, limit).map((conversation) => {
    const overview = deriveConversationOverview(conversation.id, seeds, { recentLimit: 0 });
    return {
      conversation_id: overview.conversation_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      title: overview.title,
      created_by: overview.created_by,
      created_at: overview.created_at,
      updated_at: overview.updated_at,
      message_count: overview.message_count,
      last_message_role: overview.last_message_role,
      last_message_excerpt: overview.last_message_excerpt,
      counts: overview.counts,
    };
  });

  const byRole: RoleMessageCount[] = MESSAGE_ROLES.map((current) => ({
    role: current,
    count: roleCounts.get(current) ?? 0,
  }));

  return {
    conversations,
    total: scoped.length,
    by_role: byRole,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/conversations` request. */
export function workspaceConversationBoardQueryParams(
  options: WorkspaceConversationBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    role: options.role,
    project_id: options.projectId,
    limit: options.limit,
  };
}

/**
 * Authoritative workspace message-board derivation + query helpers (C626 follow-up).
 *
 * The backend (`WorkspaceMessagesRepository`) keeps no second index: it pages over
 * the same authoritative message feed that backs `/messages/feed` and
 * `/messages/stats`, and composes every row from the canonical
 * `MessageOverviewRepository.overview` derivation, so the board cannot drift from
 * `/conversations/{conversation_id}/messages/{message_id}/overview`. The zero-filled
 * role breakdown uses the same canonical `MessageRole` literal and
 * `RoleMessageCount` wire shape as `/messages/stats`. Every read is fresh on every
 * call.
 *
 * Messages arrive newest-first with a deterministic `(created_at, message_id)`
 * tie-break from the authoritative feed (orphans with a missing parent
 * conversation are skipped). Optional `role`/`project_id` filters narrow the
 * scope; `total` and the zero-filled `by_role` breakdown describe the whole
 * filtered scope and are never bounded by `limit` — only `messages` is a bounded
 * page.
 *
 * `lib/workspaceMessages` reproduces that composition from the shared mock seeds
 * — reusing the canonical message feed and single-message overview helpers — so
 * mock mode stays at parity with live `/workspace/messages` and the parity guard
 * can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { MESSAGE_ROLES } from "./conversationStats";
import { deriveMessageFeed } from "./messageFeed";
import { deriveMessageOverview } from "./messageOverview";
import type {
  Conversation,
  Message,
  MessageRole,
  Project,
  RoleMessageCount,
  WorkspaceMessageBoard,
  WorkspaceMessageRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/messages` endpoint. */
export interface WorkspaceMessagesBoardOptions {
  readonly role?: MessageRole;
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceMessagesBoardSeeds {
  readonly conversations: readonly Conversation[];
  readonly messages: readonly Message[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_MESSAGES_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional role/project id and `limit` bounds (ge=1, le=100)
 * so mock and live fail identically with the shared normalized 422 envelope. An
 * unknown project id is a 404 checked by the feed derivation against the seeds.
 */
export function validateWorkspaceMessagesBoardArgs(
  options: WorkspaceMessagesBoardOptions = {},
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
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > MAX_BOARD_LIMIT)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Message board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * newest-first message feed over the authoritative stores (unbounded here, with
 * the optional filters applied), count the whole filtered scope into zero-filled
 * `by_role` buckets, then compose a bounded page from the canonical single-message
 * overview derivation (with no sibling page, since that is not part of a board
 * row). An empty scope yields a zero-filled board with an empty page (never an
 * error).
 */
export function deriveWorkspaceMessages(
  seeds: WorkspaceMessagesBoardSeeds,
  options: WorkspaceMessagesBoardOptions = {},
): WorkspaceMessageBoard {
  const { role, projectId, limit = DEFAULT_WORKSPACE_MESSAGES_BOARD_LIMIT } = options;

  const feed = deriveMessageFeed(
    { conversations: seeds.conversations, messages: seeds.messages, projects: seeds.projects, now: seeds.now },
    {
      ...(role !== undefined ? { role } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      limit: 10 ** 9,
    },
  );
  const items = feed.items ?? [];

  const roleCounts = new Map<string, number>();
  for (const item of items) {
    roleCounts.set(item.role, (roleCounts.get(item.role) ?? 0) + 1);
  }
  const byRole: RoleMessageCount[] = MESSAGE_ROLES.map((current) => ({
    role: current,
    count: roleCounts.get(current) ?? 0,
  }));

  const messages: WorkspaceMessageRow[] = items.slice(0, limit).map((item) => {
    const overview = deriveMessageOverview(item.conversation_id, item.message_id, seeds, {
      recentLimit: 0,
    });
    return {
      message_id: overview.message_id,
      conversation_id: overview.conversation_id,
      conversation_title: overview.conversation_title,
      project_id: overview.project_id,
      project_name: overview.project_name,
      role: overview.role,
      content: overview.content,
      status: overview.status,
      position: overview.position,
      ...(overview.attachments !== undefined ? { attachments: overview.attachments } : {}),
      ...(overview.operation_id !== undefined ? { operation_id: overview.operation_id } : {}),
      created_at: overview.created_at,
      counts: overview.counts,
    };
  });

  return {
    messages,
    total: feed.total,
    by_role: byRole,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/messages` request. */
export function workspaceMessagesBoardQueryParams(
  options: WorkspaceMessagesBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    role: options.role,
    project_id: options.projectId,
    limit: options.limit,
  };
}

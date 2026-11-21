/**
 * Authoritative message statistics derivation + query helpers (C333 follow-up).
 *
 * The backend (`MessageStatsRepository`) derives the whole snapshot fresh from
 * its authoritative message, conversation and project stores on every call —
 * there is no second index, so the snapshot can never drift from `/messages/feed`
 * or the conversation views. A message is joined to its parent conversation for
 * project attribution and orphan messages (missing conversation) are skipped,
 * matching the feed. `by_role`/`by_status` reuse the canonical zero-filled
 * buckets from `/conversations/stats` so the two views cannot disagree.
 *
 * Optional `conversation_id` / `project_id` scopes and `role` / `status` filters
 * narrow one shared derivation. An unknown-but-valid conversation/project uses
 * the shared 404 envelope, while a malformed id or invalid role/status uses the
 * shared 422 envelope. `lib/messageStats` reproduces that derivation over the
 * same seeds so mock mode stays at feature parity with live mode and the parity
 * guard can drive both transports over identical data.
 */

import { ApiError } from "../api/client";
import { MESSAGE_ROLES, MESSAGE_STATUSES } from "./conversationStats";
import type {
  Conversation,
  ConversationMessageCount,
  Message,
  MessageRole,
  MessageStats,
  MessageStatus,
  Project,
  RoleMessageCount,
  StatusMessageCount,
} from "./types";

/** Optional scopes/filters mirrored from the authoritative `/messages/stats` endpoint. */
export interface MessageStatsOptions {
  readonly conversationId?: string;
  readonly projectId?: string;
  readonly role?: MessageRole;
  readonly status?: MessageStatus;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface MessageStatsSeeds {
  readonly conversations: readonly Conversation[];
  readonly messages: readonly Message[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: a malformed `conversation_id`/`project_id`,
 * an invalid `role`/`status` is rejected with a 422. Unknown-but-valid ids are
 * 404s checked by {@link deriveMessageStats} against the seeds.
 */
export function validateMessageStatsArgs(options: MessageStatsOptions = {}): void {
  if (options.conversationId !== undefined && !UUID_PATTERN.test(options.conversationId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid conversation id.",
      details: [{ field: "conversation_id", message: "conversation_id must be a valid UUID" }],
    });
  }
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.role !== undefined && !MESSAGE_ROLES.includes(options.role)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid message role.",
      details: [{ field: "role", message: "role must be a valid message role" }],
    });
  }
  if (options.status !== undefined && !MESSAGE_STATUSES.includes(options.status)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid message status.",
      details: [{ field: "status", message: "status must be a valid message status" }],
    });
  }
}

/** Python-compatible 3-decimal rounding for the derived average. */
function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

/**
 * Derive message metrics exactly as the backend repository does: skip orphan
 * messages, apply the optional conversation/project/role/status scopes, and
 * count zero-filled role/status buckets, per-conversation activity, attachment
 * totals, a 3-decimal mean content length and the newest message recency. Counts
 * are never bounded by a page and an empty scope yields zero counts, empty
 * arrays and a `null` recency (never an error).
 */
export function deriveMessageStats(
  seeds: MessageStatsSeeds,
  options: MessageStatsOptions = {},
): MessageStats {
  const { conversationId, projectId, role, status } = options;

  if (
    conversationId !== undefined &&
    !seeds.conversations.some((conversation) => conversation.id === conversationId)
  ) {
    throw new ApiError({
      status: 404,
      code: "conversation_not_found",
      message: `Conversation '${conversationId}' was not found.`,
    });
  }
  if (
    projectId !== undefined &&
    !seeds.projects.some((project) => project.id === projectId)
  ) {
    throw new ApiError({
      status: 404,
      code: "project_not_found",
      message: `Project '${projectId}' was not found.`,
    });
  }

  const conversations = new Map(
    seeds.conversations.map((conversation) => [conversation.id, conversation]),
  );

  const scoped: Array<{ message: Message; conversation: Conversation }> = [];
  for (const message of seeds.messages) {
    const conversation = conversations.get(message.conversation_id);
    if (!conversation) continue; // orphan message: no parent to attribute
    if (conversationId !== undefined && message.conversation_id !== conversationId) continue;
    if (projectId !== undefined && conversation.project_id !== projectId) continue;
    if (role !== undefined && message.role !== role) continue;
    // The backend `Message` wire schema defaults status to "complete"; the UI
    // `Message` type keeps it optional, so apply the same default here.
    if (status !== undefined && (message.status ?? "complete") !== status) continue;
    scoped.push({ message, conversation });
  }

  const roleCounts = new Map<string, number>();
  const statusCounts = new Map<string, number>();
  for (const { message } of scoped) {
    roleCounts.set(message.role, (roleCounts.get(message.role) ?? 0) + 1);
    const effectiveStatus = message.status ?? "complete";
    statusCounts.set(effectiveStatus, (statusCounts.get(effectiveStatus) ?? 0) + 1);
  }
  const byRole: RoleMessageCount[] = MESSAGE_ROLES.map((role) => ({
    role,
    count: roleCounts.get(role) ?? 0,
  }));
  const byStatus: StatusMessageCount[] = MESSAGE_STATUSES.map((status) => ({
    status,
    count: statusCounts.get(status) ?? 0,
  }));

  const conversationCounts = new Map<string, number>();
  const conversationTitles = new Map<string, string>();
  const projectIds = new Set<string>();
  for (const { conversation } of scoped) {
    conversationCounts.set(conversation.id, (conversationCounts.get(conversation.id) ?? 0) + 1);
    conversationTitles.set(conversation.id, conversation.title);
    projectIds.add(conversation.project_id);
  }
  const byConversation: ConversationMessageCount[] = [...conversationCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id, count]) => ({
      conversation_id: id,
      conversation_title: conversationTitles.get(id) ?? "",
      count,
    }));

  const total = scoped.length;
  const totalAttachments = scoped.reduce(
    (sum, { message }) => sum + (message.attachments?.length ?? 0),
    0,
  );
  const averageLength = total
    ? round3(scoped.reduce((sum, { message }) => sum + message.content.length, 0) / total)
    : 0.0;
  const newestMessageAt = scoped.reduce<string | null>(
    (latest, { message }) =>
      latest === null || message.created_at.localeCompare(latest) > 0 ? message.created_at : latest,
    null,
  );

  return {
    total,
    total_conversations: conversationCounts.size,
    total_projects: projectIds.size,
    by_role: byRole,
    by_status: byStatus,
    by_conversation: byConversation,
    total_attachments: totalAttachments,
    average_content_length: averageLength,
    newest_message_at: newestMessageAt,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/messages/stats` request. */
export function messageStatsQueryParams(
  options: MessageStatsOptions = {},
): Record<string, string | number | undefined> {
  return {
    conversation_id: options.conversationId,
    project_id: options.projectId,
    role: options.role,
    status: options.status,
  };
}

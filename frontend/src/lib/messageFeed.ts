/**
 * Authoritative message feed derivation + query helpers (C329 follow-up).
 *
 * The backend (`MessageFeedRepository`) keeps no second index: it derives a
 * bounded, newest-first workspace feed of messages fresh from the authoritative
 * `MESSAGES`, `CONVERSATIONS` and `PROJECTS` stores — the same collections the
 * conversation routers read and write — so the feed can never drift from those
 * views or from what actually exists. Each message is joined to its parent
 * conversation for the title and project attribution; messages whose parent
 * conversation is missing are skipped so the feed never exposes a dangling
 * reference, and a conversation whose project is missing keeps the stable
 * "Unknown project" display name (matching `/conversations/feed`). Body previews
 * are whitespace-normalised and truncated with the same excerpt rule as the
 * conversation feed, so the two views cannot disagree. Ordering is by descending
 * `(created_at, message_id)` so the wire shape is byte-for-byte identical across
 * the in-memory and SQLite adapters, and `total` counts all messages in scope
 * before the `limit` page.
 *
 * Optional `conversation_id` / `project_id` scopes and a `role` filter narrow the
 * same derivation (unknown-but-well-formed ids use the shared 404 envelope, an
 * invalid id/role or `limit` the shared 422 envelope). `lib/messageFeed`
 * reproduces that derivation over the same seeds so mock mode stays at feature
 * parity with live mode and the parity guard can drive both transports over
 * identical data.
 */

import { ApiError } from "../api/client";
import { excerpt, UNKNOWN_CONVERSATION_PROJECT_NAME } from "./conversationFeed";
import { MESSAGE_ROLES } from "./conversationStats";
import type {
  Conversation,
  Message,
  MessageFeed,
  MessageFeedItem,
  MessageRole,
  Project,
} from "./types";

/** Optional scope + filter + page bounds mirrored from the authoritative `/messages/feed` endpoint. */
export interface MessageFeedOptions {
  readonly conversationId?: string;
  readonly projectId?: string;
  readonly role?: MessageRole;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface MessageFeedSeeds {
  readonly conversations: readonly Conversation[];
  readonly messages: readonly Message[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: a malformed `conversation_id`/`project_id`,
 * an invalid `role`, or a `limit` outside 1..200 is rejected with a 422. An
 * unknown-but-valid conversation/project is a 404 checked by
 * {@link deriveMessageFeed} against the seeds.
 */
export function validateMessageFeedArgs(options: MessageFeedOptions = {}): void {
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
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Feed limit must be between 1 and 200.",
      details: [{ field: "limit", message: "limit must be between 1 and 200" }],
    });
  }
}

/**
 * Python-compatible ordering: descending `created_at`, then descending message
 * id. This is the backend's `(created_at, str(message_id))` reverse sort as a
 * single deterministic compare, identical across both storage adapters.
 */
function compareMessageFeed(a: MessageFeedItem, b: MessageFeedItem): number {
  const recency = b.created_at.localeCompare(a.created_at);
  if (recency !== 0) return recency;
  return b.message_id.localeCompare(a.message_id);
}

/**
 * Derive the message feed exactly as the backend repository does: join each
 * message to its parent conversation (skipping orphans), join the project name
 * with a stable fallback, apply the optional conversation/project/role scopes,
 * sort newest-first with a message-id tie-break and apply the `limit` page.
 * Unknown conversation/project scopes throw a normalized 404 (matching the live
 * endpoints). `total` counts the whole filtered feed before `limit` is applied;
 * an empty scope yields an empty feed (never an error).
 */
export function deriveMessageFeed(seeds: MessageFeedSeeds, options: MessageFeedOptions = {}): MessageFeed {
  const { conversationId, projectId, role, limit = DEFAULT_LIMIT } = options;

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
  if (projectId !== undefined && !seeds.projects.some((project) => project.id === projectId)) {
    throw new ApiError({
      status: 404,
      code: "project_not_found",
      message: `Project '${projectId}' was not found.`,
    });
  }

  const projectNames = new Map(seeds.projects.map((project) => [project.id, project.name]));
  const conversations = new Map(
    seeds.conversations.map((conversation) => [conversation.id, conversation]),
  );

  const items: MessageFeedItem[] = [];
  for (const message of seeds.messages) {
    const conversation = conversations.get(message.conversation_id);
    if (!conversation) continue; // orphan message: no parent to attribute
    if (conversationId !== undefined && message.conversation_id !== conversationId) continue;
    if (projectId !== undefined && conversation.project_id !== projectId) continue;
    if (role !== undefined && message.role !== role) continue;
    items.push({
      message_id: message.id,
      conversation_id: conversation.id,
      conversation_title: conversation.title,
      project_id: conversation.project_id,
      project_name: projectNames.get(conversation.project_id) ?? UNKNOWN_CONVERSATION_PROJECT_NAME,
      role: message.role,
      // The backend `Message` wire schema defaults status to "complete"; the
      // UI `Message` type keeps it optional, so apply the same default here.
      status: message.status ?? "complete",
      content_preview: excerpt(message.content),
      attachment_count: message.attachments?.length ?? 0,
      operation_id: message.operation_id ?? null,
      created_at: message.created_at,
    });
  }
  items.sort(compareMessageFeed);

  return {
    items: items.slice(0, limit),
    total: items.length,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/messages/feed` request. */
export function messageFeedQueryParams(
  options: MessageFeedOptions = {},
): Record<string, string | number | undefined> {
  return {
    conversation_id: options.conversationId,
    project_id: options.projectId,
    role: options.role,
    limit: options.limit,
  };
}

/**
 * Authoritative conversation calendar derivation + query helpers (C410 follow-up).
 *
 * The backend (`ConversationCalendarRepository`) keeps no second index: it reuses
 * the very same conversation projection as `GET /conversations/feed` with an
 * effectively unlimited limit, then buckets each conversation by the UTC
 * calendar day of its creation. The feed's last-message role (derived from the
 * authoritative `MESSAGES` store) supplies the per-day role breakdown.
 * `lib/conversationCalendar` reproduces that derivation by building the feed
 * through `lib/conversationFeed`, so the feed, the conversation stats and this
 * daily view can never drift in mock mode either and the parity guard can drive
 * both transports over the very same seeds.
 *
 * Only days that actually contain conversations are emitted, ordered newest-first
 * by ISO date. A conversation with no messages has no last-message role: it still
 * contributes to the day's `count` but to no `by_role` bucket. `total` (active
 * days), `total_conversations` and `by_role` describe the whole filtered scope
 * before the `limit` page; counts and recency are never bounded by the page.
 */

import { ApiError } from "../api/client";
import { deriveConversationFeed } from "./conversationFeed";
import type { ConversationFeedOptions } from "./conversationFeed";
import { MESSAGE_ROLES } from "./conversationStats";
import type {
  Conversation,
  ConversationCalendar,
  ConversationCalendarDay,
  Message,
  MessageRole,
  Project,
  RoleMessageCount,
} from "./types";

/** Optional filters mirrored from the authoritative `/conversations/calendar` endpoint. */
export interface ConversationCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived conversation
// (mirrors backend `_ALL_CONVERSATIONS`).
const ALL_CONVERSATIONS = 1_000_000_000;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation
 * so mock and live fail identically with the shared normalized error envelope.
 * An unknown (but well-formed) project is checked against the project seeds by
 * the mock fetch and raises a normalized 404, matching the backend feed guard.
 */
export function validateConversationCalendarArgs(
  options: ConversationCalendarOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Conversation calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily conversation calendar exactly as the backend repository does:
 * build the newest-first conversation feed over the authoritative store
 * (unlimited so the breakdowns cover every conversation), optionally scope it to
 * one project, zero-fill `by_role` over the canonical `MessageRole` values for
 * the whole scope (counting only non-null last-message roles), group conversations
 * by their own UTC creation day with a zero-filled per-day role breakdown, emit
 * only active days ordered newest-first by ISO date, and take the newest
 * conversation by `(created_at, conversation_id)`. `total` counts distinct active
 * days and `total_conversations` the conversations, both before the `limit` page;
 * counts and recency are never bounded by the page.
 */
export function deriveConversationCalendar(
  conversations: readonly Conversation[],
  messages: readonly Message[],
  projects: readonly Project[],
  now: string,
  options: ConversationCalendarOptions = {},
): ConversationCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: ConversationFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_CONVERSATIONS,
  };
  const feed = deriveConversationFeed(conversations, messages, projects, now, feedOptions);
  const items = feed.items ?? [];

  const overallRoles = new Map<MessageRole, number>();
  for (const role of MESSAGE_ROLES) overallRoles.set(role, 0);
  for (const item of items) {
    const role = item.last_message_role;
    if (role) overallRoles.set(role, (overallRoles.get(role) ?? 0) + 1);
  }
  const byRole: RoleMessageCount[] = MESSAGE_ROLES.map((role) => ({
    role,
    count: overallRoles.get(role) ?? 0,
  }));

  // Group conversations by their UTC creation day (ISO dates sort chronologically).
  const grouped = new Map<string, Array<MessageRole | null>>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    const roles = grouped.get(day);
    if (roles === undefined) grouped.set(day, [item.last_message_role ?? null]);
    else roles.push(item.last_message_role ?? null);
  }

  const days: ConversationCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, roles]) => {
      const dayRoles = new Map<MessageRole, number>();
      for (const role of MESSAGE_ROLES) dayRoles.set(role, 0);
      for (const role of roles) {
        if (role !== null) dayRoles.set(role, (dayRoles.get(role) ?? 0) + 1);
      }
      return {
        date,
        count: roles.length,
        by_role: MESSAGE_ROLES.map((role) => ({ role, count: dayRoles.get(role) ?? 0 })),
      };
    });

  let newest: (typeof items)[number] | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.created_at > newest.created_at ||
      (item.created_at === newest.created_at && item.conversation_id > newest.conversation_id)
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_conversations: feed.total,
    by_role: byRole,
    newest_conversation_at: newest?.created_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/conversations/calendar` request. */
export function conversationCalendarQueryParams(
  options: ConversationCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}

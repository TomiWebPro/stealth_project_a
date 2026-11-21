/**
 * Authoritative message calendar derivation + query helpers (C414 follow-up).
 *
 * The backend (`MessageCalendarRepository`) keeps no second index: it reuses the
 * very same message projection as `GET /messages/feed` (with an effectively
 * unlimited limit), then buckets each message by the UTC calendar day of its
 * creation. The feed already joins messages to their parent conversations for
 * project attribution (skipping orphans) and applies the optional
 * conversation/project/role scopes, so the calendar inherits identical filtering
 * and 404 behaviour. `lib/messageCalendar` reproduces that derivation by building
 * the feed through `lib/messageFeed`, so the feed, the message stats and this
 * daily view can never drift in mock mode either and the parity guard can drive
 * both transports over the very same seeds.
 *
 * Only days that actually contain messages are emitted, ordered newest-first by
 * ISO date. Each day carries a zero-filled message-role breakdown over the
 * canonical `MessageRole` order. `total` (active days), `total_messages` and
 * `by_role` describe the whole filtered scope before the `limit` page; counts and
 * recency are never bounded by the page.
 */

import { ApiError } from "../api/client";
import { MESSAGE_ROLES } from "./conversationStats";
import { deriveMessageFeed } from "./messageFeed";
import type { MessageFeedOptions, MessageFeedSeeds } from "./messageFeed";
import type {
  MessageCalendar,
  MessageCalendarDay,
  MessageRole,
  RoleMessageCount,
} from "./types";

/** Optional scope + filter + page bounds mirrored from the authoritative `/messages/calendar` endpoint. */
export interface MessageCalendarOptions {
  readonly conversationId?: string;
  readonly projectId?: string;
  readonly role?: MessageRole;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export type MessageCalendarSeeds = MessageFeedSeeds;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived message
// (mirrors backend `_ALL_MESSAGES`).
const ALL_MESSAGES = 1_000_000_000;

/**
 * Mirror the router's optional-UUID `conversation_id`/`project_id`, `role` and
 * bounded `limit` validation so mock and live fail identically with the shared
 * normalized error envelope. An unknown (but well-formed) conversation/project
 * is a 404 checked by {@link deriveMessageCalendar} against the seeds, matching
 * the backend feed guard.
 */
export function validateMessageCalendarArgs(options: MessageCalendarOptions = {}): void {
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
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Message calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily message calendar exactly as the backend repository does:
 * build the newest-first message feed over the authoritative store (unlimited so
 * the breakdowns cover every message), optionally scope it by conversation,
 * project and role, zero-fill `by_role` over the canonical `MessageRole` values
 * for the whole scope, group messages by their own UTC creation day with a
 * zero-filled per-day role breakdown, emit only active days ordered newest-first
 * by ISO date, and take the newest message by `(created_at, message_id)`.
 * `total` counts distinct active days and `total_messages` the messages, both
 * before the `limit` page; counts and recency are never bounded by the page.
 */
export function deriveMessageCalendar(
  seeds: MessageCalendarSeeds,
  options: MessageCalendarOptions = {},
): MessageCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: MessageFeedOptions = {
    ...(options.conversationId ? { conversationId: options.conversationId } : {}),
    ...(options.projectId ? { projectId: options.projectId } : {}),
    ...(options.role ? { role: options.role } : {}),
    limit: ALL_MESSAGES,
  };
  const feed = deriveMessageFeed(seeds, feedOptions);
  const items = feed.items ?? [];

  const overallRoles = new Map<MessageRole, number>();
  for (const role of MESSAGE_ROLES) overallRoles.set(role, 0);
  for (const item of items) {
    overallRoles.set(item.role, (overallRoles.get(item.role) ?? 0) + 1);
  }
  const byRole: RoleMessageCount[] = MESSAGE_ROLES.map((role) => ({
    role,
    count: overallRoles.get(role) ?? 0,
  }));

  // Group messages by their UTC creation day (ISO dates sort chronologically).
  const grouped = new Map<string, MessageRole[]>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    const roles = grouped.get(day);
    if (roles === undefined) grouped.set(day, [item.role]);
    else roles.push(item.role);
  }

  const days: MessageCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, roles]) => {
      const dayRoles = new Map<MessageRole, number>();
      for (const role of MESSAGE_ROLES) dayRoles.set(role, 0);
      for (const role of roles) dayRoles.set(role, (dayRoles.get(role) ?? 0) + 1);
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
      (item.created_at === newest.created_at && item.message_id > newest.message_id)
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_messages: feed.total,
    by_role: byRole,
    newest_message_at: newest?.created_at ?? null,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/messages/calendar` request. */
export function messageCalendarQueryParams(
  options: MessageCalendarOptions = {},
): Record<string, string | number | undefined> {
  return {
    conversation_id: options.conversationId,
    project_id: options.projectId,
    role: options.role,
    limit: options.limit,
  };
}

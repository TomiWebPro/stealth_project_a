/**
 * Authoritative message-domain overview derivation + query helpers (C560
 * follow-up).
 *
 * The backend (`MessageDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `MessageStatsRepository.stats` supplies the whole-scope message/conversation/
 * project/attachment totals, the zero-filled role/status breakdowns, the
 * per-conversation activity, the average content length and the newest-message
 * recency, while `MessageFeedRepository.feed` supplies the bounded newest-first
 * `recent_messages` page. Both read the same authoritative
 * message/conversation/project stores (orphan messages excluded), so removing
 * this router leaves no collection behind.
 *
 * `lib/messageDomainOverview` reproduces that derivation by reusing
 * `deriveMessageStats`/`deriveMessageFeed` over the same seeds, so the stats, feed
 * and overview views cannot disagree in mock mode either and the parity guard
 * can drive both transports over identical data. Only `recent_messages` is
 * bounded by `recent_limit`; counts, breakdowns, average and recency always
 * describe the whole filtered scope. Unknown conversation/project scopes raise a
 * normalized 404 from the underlying derivations. Router-style 422 validation is
 * mirrored here.
 */

import { ApiError } from "../api/client";
import { MESSAGE_ROLES } from "./conversationStats";
import { deriveMessageFeed } from "./messageFeed";
import { deriveMessageStats } from "./messageStats";
import type {
  Conversation,
  Message,
  MessageDomainOverview,
  MessageRole,
  Project,
} from "./types";

/** Optional scopes/filter and page bound mirrored from `/messages/overview`. */
export interface MessageDomainOverviewOptions {
  readonly conversationId?: string;
  readonly projectId?: string;
  readonly role?: MessageRole;
  readonly recentLimit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface MessageDomainOverviewSeeds {
  readonly conversations: readonly Conversation[];
  readonly messages: readonly Message[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: a malformed `conversation_id`/`project_id`,
 * an invalid `role`, or a `recent_limit` outside 1..50 is rejected with a 422.
 * Unknown-but-valid ids raise a normalized 404 from the shared stats/feed
 * derivations, not here.
 */
export function validateMessageDomainOverviewArgs(
  options: MessageDomainOverviewOptions = {},
): void {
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
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Message overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the message-domain dashboard snapshot exactly as the backend repository
 * does: the stats-shared whole-scope totals, zero-filled breakdowns, average and
 * recency are never bounded, while only the newest-first `recent_messages` page
 * is limited by `recent_limit`. Both projections apply the same
 * conversation/project/role scope so the snapshot always agrees with the filtered
 * `/messages/stats` and `/messages/feed` views. An empty scope yields zero counts,
 * empty breakdowns, an empty recent page and a `null` recency (never an error).
 */
export function deriveMessageDomainOverview(
  seeds: MessageDomainOverviewSeeds,
  options: MessageDomainOverviewOptions = {},
): MessageDomainOverview {
  const { recentLimit = DEFAULT_MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMIT } = options;
  const scope = {
    conversationId: options.conversationId,
    projectId: options.projectId,
    role: options.role,
  };
  const stats = deriveMessageStats(seeds, scope);
  const feed = deriveMessageFeed(seeds, { ...scope, limit: recentLimit });

  return {
    counts: {
      total: stats.total,
      total_conversations: stats.total_conversations,
      total_projects: stats.total_projects,
      total_attachments: stats.total_attachments,
    },
    by_role: stats.by_role,
    by_status: stats.by_status,
    by_conversation: stats.by_conversation,
    recent_messages: feed.items,
    newest_message_at: stats.newest_message_at,
    average_content_length: stats.average_content_length,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/messages/overview` request. */
export function messageDomainOverviewQueryParams(
  options: MessageDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return {
    conversation_id: options.conversationId,
    project_id: options.projectId,
    role: options.role,
    recent_limit: options.recentLimit,
  };
}

/**
 * Authoritative conversation-domain overview derivation + query helpers (C488
 * follow-up).
 *
 * The backend (`ConversationDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `ConversationStatsRepository.stats` supplies the whole-scope conversation/message
 * totals, the zero-filled message role/status breakdowns and the activity recency
 * signal, while `ConversationFeedRepository.feed` supplies the bounded newest-first
 * recent conversations (with last-message previews). Both read the same
 * `CONVERSATIONS`/`MESSAGES` collections the `/conversations` routers write.
 *
 * `lib/conversationDomainOverview` reproduces that derivation by reusing
 * `deriveConversationStats`/`deriveConversationFeed` over the same conversation/
 * message/project seeds, so the stats, feed, calendar and overview views cannot
 * disagree in mock mode either and the parity guard can drive both transports
 * over identical data. Only `recent_conversations` is bounded by `recent_limit`;
 * counts, breakdowns and recency always describe the whole filtered scope. An
 * unknown `project_id` is a normalized 404 (checked by the fetch layer). Router-
 * style 422 validation is mirrored by the fetch layer.
 */

import { ApiError } from "../api/client";
import { deriveConversationFeed } from "./conversationFeed";
import { deriveConversationStats } from "./conversationStats";
import type {
  Conversation,
  ConversationDomainOverview,
  Message,
  Project,
} from "./types";

/** Optional scope/page bound mirrored from the authoritative `/conversations/overview` endpoint. */
export interface ConversationDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_CONVERSATION_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 checked by the fetch
 * layer, not here.
 */
export function validateConversationDomainOverviewArgs(
  options: ConversationDomainOverviewOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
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
      message: "Conversation overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the conversation-domain dashboard snapshot exactly as the backend
 * repository does: whole-scope counts, zero-filled role/status breakdowns and
 * activity recency come from the stats projection, while only the newest-first
 * `recent_conversations` page comes from the feed projection. An empty scope
 * yields zero counts, zero-filled breakdowns, an empty recent list and a `null`
 * recency signal (never an error).
 */
export function deriveConversationDomainOverview(
  conversations: readonly Conversation[],
  messages: readonly Message[],
  projects: readonly Project[],
  now: string,
  options: ConversationDomainOverviewOptions = {},
): ConversationDomainOverview {
  const { recentLimit = DEFAULT_CONVERSATION_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveConversationStats(conversations, messages, now, {
    projectId: options.projectId,
  });
  const feed = deriveConversationFeed(conversations, messages, projects, now, {
    projectId: options.projectId,
    limit: recentLimit,
  });

  return {
    counts: {
      total_conversations: stats.total_conversations,
      total_messages: stats.total_messages,
      average_messages_per_conversation: stats.average_messages_per_conversation,
    },
    by_role: stats.by_role,
    by_status: stats.by_status,
    recent_conversations: feed.items,
    last_activity_at: stats.last_activity_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/conversations/overview` request. */
export function conversationDomainOverviewQueryParams(
  options: ConversationDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}

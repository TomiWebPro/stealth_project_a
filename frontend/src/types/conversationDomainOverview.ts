/**
 * Authoritative conversation-domain overview contracts.
 * Mirrors backend/app/schemas/conversation_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { ConversationFeedItem } from "./conversationFeed";
import type { RoleMessageCount, StatusMessageCount } from "./conversationStats";

/** Whole-scope conversation/message totals derived from the authoritative stores. */
export interface ConversationDomainOverviewCounts {
  total_conversations: number;
  total_messages: number;
  average_messages_per_conversation?: number;
}

/** A conversation-domain dashboard snapshot: stats-shared totals/breakdowns + recent conversations. */
export interface ConversationDomainOverview {
  counts: ConversationDomainOverviewCounts;
  by_role?: RoleMessageCount[];
  by_status?: StatusMessageCount[];
  recent_conversations?: ConversationFeedItem[];
  last_activity_at?: Timestamp | null;
  generated_at: Timestamp;
}

/**
 * Authoritative message-domain overview contracts.
 * Mirrors backend/app/schemas/message_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { RoleMessageCount, StatusMessageCount } from "./conversationStats";
import type { ConversationMessageCount } from "./messageStats";
import type { MessageFeedItem } from "./messageFeed";

/** Whole-scope message totals derived from the authoritative stores. */
export interface MessageDomainOverviewCounts {
  total: number;
  total_conversations: number;
  total_projects: number;
  total_attachments: number;
}

/** A message-domain dashboard snapshot: stats-shared totals/breakdowns + a message page. */
export interface MessageDomainOverview {
  counts: MessageDomainOverviewCounts;
  by_role?: RoleMessageCount[];
  by_status?: StatusMessageCount[];
  by_conversation?: ConversationMessageCount[];
  recent_messages?: MessageFeedItem[];
  newest_message_at?: Timestamp | null;
  average_content_length?: number;
  generated_at: Timestamp;
}

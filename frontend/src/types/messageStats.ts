/**
 * Authoritative message statistics contracts.
 * Mirrors backend/app/schemas/message_stats.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { RoleMessageCount, StatusMessageCount } from "./conversationStats";

/** Message count for one conversation represented in the current scope. */
export interface ConversationMessageCount {
  conversation_id: Uuid;
  conversation_title: string;
  count: number;
}

/** Message metrics derived from the authoritative message/conversation stores. */
export interface MessageStats {
  total: number;
  total_conversations: number;
  total_projects: number;
  by_role?: RoleMessageCount[];
  by_status?: StatusMessageCount[];
  by_conversation?: ConversationMessageCount[];
  total_attachments: number;
  average_content_length?: number;
  newest_message_at?: Timestamp | null;
  generated_at: Timestamp;
}

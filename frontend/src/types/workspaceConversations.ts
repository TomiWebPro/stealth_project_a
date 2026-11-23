/**
 * Authoritative workspace conversation-board contracts.
 * Mirrors backend/app/schemas/workspace_conversations.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { MessageRole } from "./conversation";
import type { ConversationOverviewCounts } from "./conversationOverview";
import type { RoleMessageCount } from "./conversationStats";

/** One conversation in the workspace board, derived from the authoritative stores. */
export interface WorkspaceConversationRow {
  conversation_id: Uuid;
  project_id: Uuid;
  project_name: string;
  title: string;
  created_by: Uuid;
  created_at: Timestamp;
  updated_at: Timestamp;
  message_count: number;
  last_message_role?: MessageRole | null;
  last_message_excerpt?: string | null;
  counts: ConversationOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-conversation snapshots. */
export interface WorkspaceConversationBoard {
  conversations?: WorkspaceConversationRow[];
  total: number;
  by_role?: RoleMessageCount[];
  generated_at: Timestamp;
}

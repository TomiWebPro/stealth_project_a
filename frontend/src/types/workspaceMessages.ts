/**
 * Authoritative workspace message-board contracts.
 * Mirrors backend/app/schemas/workspace_messages.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { AttachmentRef, MessageRole, MessageStatus } from "./conversation";
import type { RoleMessageCount } from "./conversationStats";
import type { MessageOverviewCounts } from "./messageOverview";

/** One conversation message in the workspace board, derived from authoritative stores. */
export interface WorkspaceMessageRow {
  message_id: Uuid;
  conversation_id: Uuid;
  conversation_title: string;
  project_id: Uuid;
  project_name: string;
  role: MessageRole;
  content: string;
  status: MessageStatus;
  position: number;
  attachments?: AttachmentRef[];
  operation_id?: string | null;
  created_at: Timestamp;
  counts: MessageOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-message snapshots. */
export interface WorkspaceMessageBoard {
  messages?: WorkspaceMessageRow[];
  total: number;
  by_role?: RoleMessageCount[];
  generated_at: Timestamp;
}

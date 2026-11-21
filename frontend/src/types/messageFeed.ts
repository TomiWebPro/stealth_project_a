/**
 * Authoritative message feed contracts.
 * Mirrors backend/app/schemas/message_feed.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { MessageRole, MessageStatus } from "./conversation";

/** One message projected from the authoritative conversation stores. */
export interface MessageFeedItem {
  message_id: Uuid;
  conversation_id: Uuid;
  conversation_title: string;
  project_id: Uuid;
  project_name: string;
  role: MessageRole;
  status: MessageStatus;
  content_preview: string;
  attachment_count: number;
  operation_id?: string | null;
  created_at: Timestamp;
}

/** A bounded, newest-first page of messages with a whole-scope total. */
export interface MessageFeed {
  items?: MessageFeedItem[];
  total: number;
  generated_at: Timestamp;
}

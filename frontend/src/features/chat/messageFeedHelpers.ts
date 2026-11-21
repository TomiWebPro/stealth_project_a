/**
 * Display models for the authoritative message feed (C329/C331/C332 follow-up).
 * The backend derives the newest-first, workspace-wide feed fresh from the
 * authoritative `MESSAGES`/`CONVERSATIONS`/`PROJECTS` stores — the same stores
 * `/messages` and `/messages/stats` read — and the mocks transport mirrors that
 * derivation. This module only turns the canonical `MessageFeed` payload into
 * render-ready rows so the panel JSX stays free of inline mapping and both
 * transports render identically. Every helper tolerates `undefined` (query not
 * settled or failed) and returns render-safe values.
 */

import type { MessageFeedOptions } from "../../lib/messageFeed";
import type { MessageFeed, MessageRole, MessageStatus } from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { queueOperationLabel } from "../jobs/jobQueueHelpers";
import { formatRelative } from "../home/format";

/** Render-ready row for one message in the feed. */
export interface MessageFeedRow {
  readonly id: string;
  readonly messageId: string;
  readonly conversationId: string;
  readonly projectId: string;
  readonly conversationTitle: string;
  readonly projectName: string;
  readonly role: MessageRole;
  readonly roleLabel: string;
  readonly roleTone: BadgeTone;
  readonly status: MessageStatus;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone;
  readonly preview: string;
  readonly hasPreview: boolean;
  readonly attachmentCount: number;
  readonly attachmentLabel: string;
  readonly hasAttachments: boolean;
  readonly operationId: string | null;
  readonly operationLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Page-size chips offered above the feed. */
export const MESSAGE_FEED_LIMITS: readonly number[] = [10, 25, 50];

/** Role filter chips (`undefined` renders the unfiltered feed). */
export const MESSAGE_FEED_ROLE_FILTERS: readonly (MessageRole | undefined)[] = [
  undefined,
  "user",
  "assistant",
  "system",
  "tool",
];

/** Hook query options from the active scopes, role filter and page size. */
export function buildMessageFeedOptions(
  projectId: string | undefined,
  conversationId: string | undefined,
  role: MessageRole | undefined,
  limit: number,
): MessageFeedOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(conversationId ? { conversationId } : {}),
    ...(role ? { role } : {}),
    limit,
  };
}

const ROLE_TONE: Readonly<Record<MessageRole, BadgeTone>> = {
  user: "accent",
  assistant: "info",
  system: "neutral",
  tool: "warning",
};

const STATUS_TONE: Readonly<Record<MessageStatus, BadgeTone>> = {
  pending: "warning",
  streaming: "info",
  complete: "success",
  error: "danger",
};

/** Capitalize a canonical token for display, or an explicit fallback. */
function displayLabel(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Human label for a message role. */
export function messageFeedRoleLabel(role: MessageRole): string {
  return displayLabel(role, "Unknown");
}

/** Stable badge tone for a message role. */
export function messageFeedRoleTone(role: MessageRole): BadgeTone {
  return ROLE_TONE[role] ?? "neutral";
}

/** Human label for a message delivery status. */
export function messageFeedStatusLabel(status: MessageStatus): string {
  return displayLabel(status, "Unknown");
}

/** Stable badge tone for a message delivery status. */
export function messageFeedStatusTone(status: MessageStatus): BadgeTone {
  return STATUS_TONE[status] ?? "neutral";
}

/** Label for the role filter chip (`All` when unfiltered). */
export function messageFeedRoleChipLabel(role: MessageRole | undefined): string {
  return role ? messageFeedRoleLabel(role) : "All";
}

/** Pluralized attachment-count label. */
export function messageFeedAttachmentLabel(count: number): string {
  const safe = Number.isFinite(count) && count > 0 ? count : 0;
  return `${safe} attachment${safe === 1 ? "" : "s"}`;
}

/** Prettify an operation id, or an explicit fallback when absent. */
export function messageFeedOperationLabel(operationId: string | null | undefined): string {
  return operationId ? queueOperationLabel(operationId) : "No operation";
}

/**
 * Map a canonical feed payload to render-ready rows, preserving the wire order
 * (the backend already sorts newest-first by `(created_at, message_id)`). Items
 * missing an identity are skipped so a malformed row can never break the list.
 */
export function messageFeedRows(
  feed: MessageFeed | undefined,
  now: number = Date.now(),
): readonly MessageFeedRow[] {
  const items = feed?.items ?? [];
  const rows: MessageFeedRow[] = [];
  for (const item of items) {
    if (!item.message_id || !item.conversation_id) continue;
    const preview = (item.content_preview ?? "").trim();
    const attachmentCount = Number.isFinite(item.attachment_count) ? item.attachment_count : 0;
    const role = item.role;
    const status = item.status;
    rows.push({
      id: item.message_id,
      messageId: item.message_id,
      conversationId: item.conversation_id,
      projectId: item.project_id,
      conversationTitle: item.conversation_title || "Untitled conversation",
      projectName: item.project_name || "Unknown project",
      role,
      roleLabel: messageFeedRoleLabel(role),
      roleTone: messageFeedRoleTone(role),
      status,
      statusLabel: messageFeedStatusLabel(status),
      statusTone: messageFeedStatusTone(status),
      preview: preview || "No content",
      hasPreview: preview.length > 0,
      attachmentCount,
      attachmentLabel: messageFeedAttachmentLabel(attachmentCount),
      hasAttachments: attachmentCount > 0,
      operationId: item.operation_id ?? null,
      operationLabel: messageFeedOperationLabel(item.operation_id),
      timestamp: item.created_at,
      relativeTime: formatRelative(item.created_at, now),
    });
  }
  return rows;
}

/**
 * Header description derived from the visible rows and the untruncated total.
 * `total` counts all messages in scope before the `limit` page is applied.
 */
export function messageFeedSummary(
  rows: readonly MessageFeedRow[],
  total?: number,
): string {
  if (rows.length === 0) return "No messages";
  const count = total ?? rows.length;
  const latest = rows[0];
  return `${count} message${count === 1 ? "" : "s"} · latest: ${latest?.conversationTitle ?? "—"}`;
}

/** Compact "generated at" label for the feed footer. */
export function messageFeedGeneratedAtLabel(
  feed: MessageFeed | undefined,
  now: number = Date.now(),
): string {
  if (!feed?.generated_at) return "";
  return formatRelative(feed.generated_at, now);
}

/** Scope-aware empty-state copy for the feed. */
export function messageFeedEmptyDescription(
  conversationScoped: boolean,
  projectScoped: boolean,
  roleFiltered: boolean,
): string {
  if (conversationScoped) return "Messages in this conversation will appear here.";
  if (roleFiltered) return "No messages with this role in the current scope.";
  return projectScoped
    ? "Messages for this project will appear here."
    : "Messages will appear here as workspaces chat with the studio.";
}

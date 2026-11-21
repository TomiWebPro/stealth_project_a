/**
 * Display models for the authoritative message statistics (C333/C335/C336
 * follow-up). `MessageStatsPanel` derives every rendered value here from the
 * canonical `/messages/stats` payload so empty, partial and populated states
 * stay consistent across mock and live transports and the JSX stays free of
 * inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. The role/status breakdowns reuse the
 * canonical zero-filled bucket orders from `/conversations/stats` (via
 * `conversationStatsHelpers`) so the message and conversation views cannot
 * disagree, and the per-conversation rows preserve the backend's biggest-first
 * wire order.
 */

import type { MessageStatsOptions } from "../../lib/messageStats";
import type { MessageRole, MessageStats, MessageStatus } from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { humanizeLabel, statsRelativeLabel } from "./conversationStatsHelpers";

/** A headline counter shown in the stats grid. */
export interface MessageStatsStat {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** A zero-filled message-role breakdown row. */
export interface MessageStatsRoleRow {
  readonly role: MessageRole;
  readonly label: string;
  readonly count: number;
  /** Rounded share of all messages, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
  readonly tone: BadgeTone;
}

/** A zero-filled delivery-status breakdown row. */
export interface MessageStatsStatusRow {
  readonly status: MessageStatus;
  readonly label: string;
  readonly count: number;
  /** Rounded share of all messages, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
  readonly tone: BadgeTone;
}

/** A per-conversation activity row (backend already emits these biggest-first). */
export interface MessageStatsConversationRow {
  readonly id: string;
  readonly title: string;
  readonly count: number;
  readonly countLabel: string;
  /** Rounded share of all messages, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
}

/** Role filter chips (`undefined` renders the unfiltered snapshot). */
export const MESSAGE_STATS_ROLE_FILTERS: readonly (MessageRole | undefined)[] = [
  undefined,
  "user",
  "assistant",
  "system",
  "tool",
];

/** Status filter chips (`undefined` renders the unfiltered snapshot). */
export const MESSAGE_STATS_STATUS_FILTERS: readonly (MessageStatus | undefined)[] = [
  undefined,
  "pending",
  "streaming",
  "complete",
  "error",
];

const ROLE_ORDER: readonly MessageRole[] = ["system", "user", "assistant", "tool"];
const STATUS_ORDER: readonly MessageStatus[] = ["pending", "streaming", "complete", "error"];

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

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Hook query options from the active scopes and filters. */
export function buildMessageStatsOptions(
  projectId: string | undefined,
  conversationId: string | undefined,
  role: MessageRole | undefined,
  status: MessageStatus | undefined,
): MessageStatsOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(conversationId ? { conversationId } : {}),
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
  };
}

/** Label for a role/status filter chip (`All` when unfiltered). */
export function messageStatsFilterChipLabel(value: string | undefined): string {
  return value ? humanizeLabel(value) : "All";
}

/** Format a mean that may be absent; the backend rounds to 3 decimals. */
export function formatAverageContentLength(value?: number | null): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return "—";
  return String(Number(value.toFixed(3)));
}

/** Format an attachment count with a safe fallback. */
export function formatAttachmentCount(value?: number | null): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return "0";
  return String(Math.max(0, value));
}

/** The five authoritative counters, in a stable display order. */
export function messageStatsCards(stats?: MessageStats): MessageStatsStat[] {
  return [
    {
      key: "messages",
      label: "Messages",
      value: String(stats?.total ?? 0),
      hint: "In scope",
    },
    {
      key: "conversations",
      label: "Conversations",
      value: String(stats?.total_conversations ?? 0),
      hint: "With messages",
    },
    {
      key: "projects",
      label: "Projects",
      value: String(stats?.total_projects ?? 0),
      hint: "Distinct",
    },
    {
      key: "attachments",
      label: "Attachments",
      value: formatAttachmentCount(stats?.total_attachments),
      hint: "On messages",
    },
    {
      key: "avg_length",
      label: "Avg length",
      value: formatAverageContentLength(stats?.average_content_length),
      hint: "Characters / message",
    },
  ];
}

/** Zero-filled message-role distribution with a share per role. */
export function messageStatsRoleRows(stats?: MessageStats): MessageStatsRoleRow[] {
  const counts = new Map<string, number>();
  for (const entry of stats?.by_role ?? []) {
    if (entry && Number.isFinite(entry.count)) counts.set(entry.role, entry.count);
  }
  const total = ROLE_ORDER.reduce((sum, role) => sum + (counts.get(role) ?? 0), 0);
  return ROLE_ORDER.map((role) => {
    const count = counts.get(role) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      role,
      label: humanizeLabel(role),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: ROLE_TONE[role] ?? "neutral",
    };
  });
}

/** Zero-filled delivery-status distribution with a share per status. */
export function messageStatsStatusRows(stats?: MessageStats): MessageStatsStatusRow[] {
  const counts = new Map<string, number>();
  for (const entry of stats?.by_status ?? []) {
    if (entry && Number.isFinite(entry.count)) counts.set(entry.status, entry.count);
  }
  const total = STATUS_ORDER.reduce((sum, status) => sum + (counts.get(status) ?? 0), 0);
  return STATUS_ORDER.map((status) => {
    const count = counts.get(status) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      status,
      label: humanizeLabel(status),
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: STATUS_TONE[status] ?? "neutral",
    };
  });
}

/**
 * Per-conversation activity rows, preserving the backend's biggest-first order.
 * A malformed entry is skipped; a missing title falls back to a stable label.
 */
export function messageStatsConversationRows(
  stats?: MessageStats,
): MessageStatsConversationRow[] {
  const total = Math.max(0, stats?.total ?? 0);
  const rows: MessageStatsConversationRow[] = [];
  for (const entry of stats?.by_conversation ?? []) {
    if (!entry || !entry.conversation_id || !Number.isFinite(entry.count)) continue;
    const count = Math.max(0, entry.count);
    const fraction = clamp01(total > 0 ? count / total : 0);
    rows.push({
      id: entry.conversation_id,
      title: entry.conversation_title || "Untitled conversation",
      count,
      countLabel: `${count} message${count === 1 ? "" : "s"}`,
      fraction,
      percent: Math.round(fraction * 100),
    });
  }
  return rows;
}

/** True when the snapshot carries at least one message. */
export function hasMessageStatsData(stats?: MessageStats): boolean {
  if (!stats) return false;
  return (
    stats.total > 0 ||
    stats.total_conversations > 0 ||
    (stats.by_role?.some((row) => row && row.count > 0) ?? false)
  );
}

/** Compact header summary derived from the untruncated counters. */
export function messageStatsSummary(stats?: MessageStats): string {
  const messages = Math.max(0, stats?.total ?? 0);
  const conversations = Math.max(0, stats?.total_conversations ?? 0);
  const projects = Math.max(0, stats?.total_projects ?? 0);
  return `${messages} message${messages === 1 ? "" : "s"} · ${conversations} conversation${conversations === 1 ? "" : "s"} · ${projects} project${projects === 1 ? "" : "s"}`;
}

/** Compact relative "newest message" label for the populated footer. */
export function messageStatsNewestLabel(
  stats?: MessageStats,
  now: number = Date.now(),
): string {
  return statsRelativeLabel(stats?.newest_message_at, now);
}

/** Compact relative "generated at" label for the snapshot footer. */
export function messageStatsGeneratedAtLabel(
  stats?: MessageStats,
  now: number = Date.now(),
): string {
  return statsRelativeLabel(stats?.generated_at, now);
}

/** Scope/filter-aware empty-state copy. */
export function messageStatsEmptyDescription(
  conversationScoped: boolean,
  projectScoped: boolean,
  filterActive: boolean,
): string {
  if (filterActive) return "No messages match the current role and status filters.";
  if (conversationScoped) return "Messages in this conversation will populate these metrics.";
  return projectScoped
    ? "Messages for this project will populate these metrics."
    : "Messages will populate these metrics as workspaces chat with the studio.";
}

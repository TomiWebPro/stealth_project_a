/**
 * Display models for the authoritative conversation-domain overview (C488/C490/
 * C491 follow-up). The backend combines the same stats and feed projections the
 * dedicated `/conversations/stats` and `/conversations/feed` endpoints read, so
 * the conversation snapshot cannot drift from those views — this module mirrors
 * that by reusing their canonical display helpers (`conversationStatsHelpers`
 * and `conversationFeedHelpers`). Every value rendered by
 * `ConversationDomainOverviewPanel` is derived here so JSX stays free of inline
 * derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. Only the `recent_conversations` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope. The overview is scoped by project (matching
 * `/conversations/overview?project_id=`); an unknown project is a normalized
 * 404 resolved to `undefined` by the query layer, never a rendered error here.
 */

import type { ConversationDomainOverviewOptions } from "../../lib/conversationDomainOverview";
import type { ConversationDomainOverview, ConversationFeed, ConversationStats } from "../../lib/types";
import {
  conversationRoleRows,
  conversationStatsCards,
  conversationStatsGeneratedAtLabel,
  conversationStatusRows,
  formatAverageMessages,
  hasConversationStatsData,
  type ConversationRoleRow,
  type ConversationStatsStat,
  type ConversationStatusRow,
} from "./conversationStatsHelpers";
import { conversationFeedRows, type ConversationFeedRow } from "./conversationFeedHelpers";

/** Default bounded page of recent conversations (mirrors `lib/conversationDomainOverview`). */
export const DEFAULT_CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-conversation list. */
export const CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildConversationDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): ConversationDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `ConversationStats` view model so the stat, role, status and recency helpers
 * can be reused unchanged (and stay consistent with the stats panel).
 */
export function conversationDomainOverviewAsStats(
  overview?: ConversationDomainOverview | null,
): ConversationStats {
  const counts = overview?.counts;
  return {
    total_conversations: nonNegativeCount(counts?.total_conversations),
    total_messages: nonNegativeCount(counts?.total_messages),
    average_messages_per_conversation: counts?.average_messages_per_conversation,
    by_role: overview?.by_role ?? [],
    by_status: overview?.by_status ?? [],
    last_activity_at: overview?.last_activity_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_conversations` page onto the canonical
 * `ConversationFeed` view model so the recent rows reuse the feed panel's labels,
 * role tones and recency. `total` is the whole-scope conversation count, never
 * the page size.
 */
export function conversationDomainOverviewAsFeed(
  overview?: ConversationDomainOverview | null,
): ConversationFeed {
  return {
    items: overview?.recent_conversations ?? [],
    total: nonNegativeCount(overview?.counts?.total_conversations),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The four authoritative conversation cards plus the number of recent
 * conversations actually present in this bounded page.
 */
export function conversationDomainOverviewStatRows(
  overview?: ConversationDomainOverview | null,
  now: number = Date.now(),
): ConversationStatsStat[] {
  return [
    ...conversationStatsCards(conversationDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_conversations ?? []).length),
      hint: "Conversations in this page",
    },
  ];
}

/** Zero-filled message-role distribution, shared with the stats panel. */
export function conversationDomainOverviewRoleRows(
  overview?: ConversationDomainOverview | null,
): ConversationRoleRow[] {
  return conversationRoleRows(conversationDomainOverviewAsStats(overview));
}

/** Zero-filled delivery-status distribution, shared with the stats panel. */
export function conversationDomainOverviewStatusRows(
  overview?: ConversationDomainOverview | null,
): ConversationStatusRow[] {
  return conversationStatusRows(conversationDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent conversations, shared with the feed panel. */
export function conversationDomainOverviewRecentRows(
  overview?: ConversationDomainOverview | null,
  now: number = Date.now(),
): readonly ConversationFeedRow[] {
  return conversationFeedRows(conversationDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasConversationDomainOverviewData(
  overview?: ConversationDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasConversationStatsData(conversationDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function conversationDomainOverviewGeneratedAtLabel(
  overview?: ConversationDomainOverview | null,
  now: number = Date.now(),
): string {
  return conversationStatsGeneratedAtLabel(conversationDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope conversation counters. */
export function conversationDomainOverviewSummary(overview?: ConversationDomainOverview | null): string {
  const stats = conversationDomainOverviewAsStats(overview);
  const average = formatAverageMessages(stats.average_messages_per_conversation);
  return `${stats.total_conversations} conversations · ${stats.total_messages} messages · ${average} avg`;
}

/** Scope-aware empty-state copy for the overview. */
export function conversationDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Conversations for this project will appear here with message metrics and the newest threads."
    : "Conversations will appear here across every project in the workspace with message metrics and the newest threads.";
}

/** Chip label for a recent-page size. */
export function conversationDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}

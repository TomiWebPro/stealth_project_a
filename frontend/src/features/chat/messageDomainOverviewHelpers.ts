/**
 * Display models for the authoritative message-domain overview (C560/C562/C563
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/messages/stats` and `/messages/feed` endpoints read, so the
 * message snapshot cannot drift from those views — this module mirrors that by
 * reusing their canonical display helpers (`messageStatsHelpers` and
 * `messageFeedHelpers`). Every value rendered by `MessageDomainOverviewPanel` is
 * derived here so JSX stays free of inline derivation and both transports render
 * identically.
 *
 * All helpers tolerate `undefined`/`null` (query not settled / error / unknown
 * scope) and return zero-filled, render-safe values. Only `recent_messages` is
 * bounded by `recent_limit`; counts, breakdowns, average and recency always
 * describe the whole filtered scope. The overview is scoped by project and/or
 * role (matching `/messages/overview?project_id=&role=`); an unknown scope is a
 * normalized 404 resolved to `undefined` by the query layer, never a rendered
 * error here.
 */

import type { MessageDomainOverviewOptions } from "../../lib/messageDomainOverview";
import type {
  MessageDomainOverview,
  MessageFeed,
  MessageRole,
  MessageStats,
} from "../../lib/types";
import {
  hasMessageStatsData,
  messageStatsCards,
  messageStatsConversationRows,
  messageStatsFilterChipLabel,
  messageStatsGeneratedAtLabel,
  messageStatsNewestLabel,
  messageStatsRoleRows,
  messageStatsStatusRows,
  messageStatsSummary,
  MESSAGE_STATS_ROLE_FILTERS,
  type MessageStatsConversationRow,
  type MessageStatsRoleRow,
  type MessageStatsStat,
  type MessageStatsStatusRow,
} from "./messageStatsHelpers";
import { messageFeedRows, type MessageFeedRow } from "./messageFeedHelpers";

/** Default bounded page of recent messages (mirrors `lib/messageDomainOverview`). */
export const DEFAULT_MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-message list. */
export const MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

/** Role filter chips (`undefined` renders the unfiltered snapshot). */
export { MESSAGE_STATS_ROLE_FILTERS as MESSAGE_DOMAIN_OVERVIEW_ROLE_FILTERS };
export { messageStatsFilterChipLabel as messageDomainOverviewRoleChipLabel };

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project/role scope and recent page size. */
export function buildMessageDomainOverviewOptions(
  projectId: string | undefined,
  role: MessageRole | undefined,
  recentLimit: number,
): MessageDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(role ? { role } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `MessageStats` view model so the stat, role, status, conversation and recency
 * helpers can be reused unchanged (and stay consistent with the stats panel).
 */
export function messageDomainOverviewAsStats(
  overview?: MessageDomainOverview | null,
): MessageStats {
  const counts = overview?.counts;
  return {
    total: nonNegativeCount(counts?.total),
    total_conversations: nonNegativeCount(counts?.total_conversations),
    total_projects: nonNegativeCount(counts?.total_projects),
    total_attachments: nonNegativeCount(counts?.total_attachments),
    average_content_length: overview?.average_content_length,
    by_role: overview?.by_role ?? [],
    by_status: overview?.by_status ?? [],
    by_conversation: overview?.by_conversation ?? [],
    newest_message_at: overview?.newest_message_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_messages` page onto the canonical
 * `MessageFeed` view model so the recent rows reuse the feed panel's labels,
 * tones and recency. `total` is the whole-scope message count, never the page
 * size.
 */
export function messageDomainOverviewAsFeed(
  overview?: MessageDomainOverview | null,
): MessageFeed {
  return {
    items: overview?.recent_messages ?? [],
    total: nonNegativeCount(overview?.counts?.total),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The five canonical message cards plus the number of recent messages actually
 * present in this bounded page.
 */
export function messageDomainOverviewStatRows(
  overview?: MessageDomainOverview | null,
): MessageStatsStat[] {
  return [
    ...messageStatsCards(messageDomainOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_messages ?? []).length),
      hint: "Messages in this page",
    },
  ];
}

/** Zero-filled message-role distribution, shared with the stats panel. */
export function messageDomainOverviewRoleRows(
  overview?: MessageDomainOverview | null,
): MessageStatsRoleRow[] {
  return messageStatsRoleRows(messageDomainOverviewAsStats(overview));
}

/** Zero-filled delivery-status distribution, shared with the stats panel. */
export function messageDomainOverviewStatusRows(
  overview?: MessageDomainOverview | null,
): MessageStatsStatusRow[] {
  return messageStatsStatusRows(messageDomainOverviewAsStats(overview));
}

/** Biggest-first per-conversation activity, shared with the stats panel. */
export function messageDomainOverviewConversationRows(
  overview?: MessageDomainOverview | null,
): MessageStatsConversationRow[] {
  return messageStatsConversationRows(messageDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent messages, shared with the feed panel. */
export function messageDomainOverviewRecentRows(
  overview?: MessageDomainOverview | null,
  now: number = Date.now(),
): readonly MessageFeedRow[] {
  return messageFeedRows(messageDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or carries no message activity. */
export function hasMessageDomainOverviewData(
  overview?: MessageDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasMessageStatsData(messageDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function messageDomainOverviewGeneratedAtLabel(
  overview?: MessageDomainOverview | null,
  now: number = Date.now(),
): string {
  return messageStatsGeneratedAtLabel(messageDomainOverviewAsStats(overview), now);
}

/** Compact relative recency label for the newest message in scope. */
export function messageDomainOverviewNewestLabel(
  overview?: MessageDomainOverview | null,
  now: number = Date.now(),
): string {
  return messageStatsNewestLabel(messageDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope message counters. */
export function messageDomainOverviewSummary(
  overview?: MessageDomainOverview | null,
): string {
  return messageStatsSummary(messageDomainOverviewAsStats(overview));
}

/** Scope-aware empty-state copy for the overview. */
export function messageDomainOverviewEmptyDescription(
  projectScoped: boolean,
  roleFiltered: boolean,
): string {
  if (roleFiltered) return "No messages with this role in the current scope.";
  return projectScoped
    ? "Messages for this project will appear here with whole-scope counts, breakdowns and the newest messages."
    : "Messages will appear here across every project in the workspace with counts, breakdowns and the newest messages.";
}

/** Chip label for a recent-page size. */
export function messageDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}

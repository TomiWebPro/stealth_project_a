import { describe, expect, it } from "vitest";
import type { ConversationDomainOverview, ConversationFeedItem } from "../../lib/types";
import {
  buildConversationDomainOverviewOptions,
  CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMITS,
  conversationDomainOverviewAsFeed,
  conversationDomainOverviewAsStats,
  conversationDomainOverviewEmptyDescription,
  conversationDomainOverviewGeneratedAtLabel,
  conversationDomainOverviewLimitChipLabel,
  conversationDomainOverviewRecentRows,
  conversationDomainOverviewRoleRows,
  conversationDomainOverviewStatRows,
  conversationDomainOverviewStatusRows,
  conversationDomainOverviewSummary,
  DEFAULT_CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasConversationDomainOverviewData,
} from "./conversationDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT = "11111111-1111-4111-8111-111111111111";
const C1 = "aaaaaaaa-1111-4111-8111-111111111111";
const C2 = "bbbbbbbb-2222-4222-8222-222222222222";

function conversation(id: string, overrides: Partial<ConversationFeedItem> = {}): ConversationFeedItem {
  return {
    conversation_id: id,
    project_id: PROJECT,
    project_name: "Studio Org",
    title: "Short film planning",
    message_count: 24,
    last_message_role: "assistant",
    last_message_excerpt: "Here is the shot list.",
    created_at: "2026-01-01T00:58:00Z",
    updated_at: "2026-01-01T00:59:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<ConversationDomainOverview> = {}): ConversationDomainOverview {
  return {
    counts: {
      total_conversations: 12,
      total_messages: 48,
      average_messages_per_conversation: 4,
    },
    by_role: [
      { role: "user", count: 20 },
      { role: "assistant", count: 24 },
      { role: "system", count: 4 },
    ],
    by_status: [
      { status: "complete", count: 46 },
      { status: "error", count: 2 },
    ],
    recent_conversations: [
      conversation(C1),
      conversation(C2, {
        title: "Splat scene follow-up",
        project_name: "Other Project",
        message_count: 0,
        last_message_role: null,
        last_message_excerpt: null,
        updated_at: "2026-01-01T00:30:00Z",
      }),
    ],
    last_activity_at: "2026-01-01T00:59:00Z",
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: ConversationDomainOverview = {
  counts: { total_conversations: 0, total_messages: 0 },
  by_role: [],
  by_status: [],
  recent_conversations: [],
  last_activity_at: null,
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildConversationDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildConversationDomainOverviewOptions(PROJECT, 25)).toEqual({
      projectId: PROJECT,
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMITS.map(conversationDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the ConversationStats view model", () => {
    const stats = conversationDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total_conversations: 12,
      total_messages: 48,
      average_messages_per_conversation: 4,
      last_activity_at: "2026-01-01T00:59:00Z",
      generated_at: "2026-01-01T01:00:00Z",
    });
    expect(stats.by_role).toHaveLength(3);
    expect(stats.by_status).toHaveLength(2);
  });

  it("zero-fills every ConversationStats field for a missing snapshot", () => {
    expect(conversationDomainOverviewAsStats(undefined)).toEqual({
      total_conversations: 0,
      total_messages: 0,
      average_messages_per_conversation: undefined,
      by_role: [],
      by_status: [],
      last_activity_at: null,
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: {
        total_conversations: -4,
        total_messages: Number.NaN,
      },
    });
    const stats = conversationDomainOverviewAsStats(bad);
    expect(stats.total_conversations).toBe(0);
    expect(stats.total_messages).toBe(0);
  });

  it("maps the bounded recent page onto the ConversationFeed view model with a whole-scope total", () => {
    const feed = conversationDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(12);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.conversation_id).toBe(C1);
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(conversationDomainOverviewAsFeed(null)).toEqual({ items: [], total: 0, generated_at: "" });
  });
});

describe("stat cards and breakdowns", () => {
  it("renders the four canonical conversation cards plus the bounded recent count", () => {
    const rows = conversationDomainOverviewStatRows(overview(), NOW);
    expect(rows.map((row) => row.key)).toEqual([
      "conversations",
      "messages",
      "average",
      "last_activity",
      "recent",
    ]);
    expect(rows[0]).toMatchObject({ label: "Conversations", value: "12" });
    expect(rows[1]).toMatchObject({ label: "Messages", value: "48" });
    expect(rows[2]).toMatchObject({ label: "Avg messages", value: "4" });
    expect(rows[3]).toMatchObject({ label: "Last activity", value: "1m ago" });
    expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = conversationDomainOverviewStatRows(undefined, NOW);
    expect(rows.map((row) => row.value)).toEqual(["0", "0", "—", "—", "0"]);
  });

  it("reuses the canonical zero-filled role distribution with correct shares and tones", () => {
    const rows = conversationDomainOverviewRoleRows(overview());
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ role: "system", label: "System", count: 4, percent: 8, tone: "neutral" });
    expect(rows[1]).toMatchObject({ role: "user", label: "User", count: 20, percent: 42, tone: "accent" });
    expect(rows[2]).toMatchObject({ role: "assistant", label: "Assistant", count: 24, percent: 50, tone: "info" });
    expect(rows[3]).toMatchObject({ role: "tool", label: "Tool", count: 0, percent: 0, tone: "warning" });
  });

  it("reuses the canonical zero-filled status distribution with correct shares and tones", () => {
    const rows = conversationDomainOverviewStatusRows(overview());
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ status: "pending", count: 0, percent: 0, tone: "warning" });
    expect(rows[1]).toMatchObject({ status: "streaming", count: 0, percent: 0, tone: "info" });
    expect(rows[2]).toMatchObject({ status: "complete", count: 46, percent: 96, tone: "success" });
    expect(rows[3]).toMatchObject({ status: "error", count: 2, percent: 4, tone: "danger" });
  });

  it("zero-fills role and status breakdowns for a missing snapshot", () => {
    expect(conversationDomainOverviewRoleRows(undefined).every((row) => row.count === 0)).toBe(true);
    expect(conversationDomainOverviewStatusRows(undefined).every((row) => row.count === 0)).toBe(true);
  });
});

describe("recent conversation rows", () => {
  it("maps recent conversations to render-ready rows in wire order", () => {
    const rows = conversationDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      conversationId: C1,
      projectName: "Studio Org",
      title: "Short film planning",
      messageLabel: "24 messages",
      roleLabel: "Assistant",
      roleTone: "info",
      excerpt: "Here is the shot list.",
      hasPreview: true,
      relativeTime: "1 minute ago",
    });
    expect(rows[1]).toMatchObject({
      conversationId: C2,
      projectName: "Other Project",
      messageLabel: "0 messages",
      roleLabel: "No messages",
      roleTone: "neutral",
      excerpt: "No messages yet",
      hasPreview: false,
      relativeTime: "30 minutes ago",
    });
  });

  it("returns no rows for a missing snapshot", () => {
    expect(conversationDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasConversationDomainOverviewData(overview())).toBe(true);
    expect(hasConversationDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasConversationDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a generated-at label", () => {
    expect(conversationDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("0s ago");
    expect(conversationDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(conversationDomainOverviewSummary(overview())).toBe("12 conversations · 48 messages · 4 avg");
    expect(conversationDomainOverviewSummary(emptyOverview)).toBe("0 conversations · 0 messages · — avg");
  });

  it("provides scope-aware empty-state copy", () => {
    expect(conversationDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(conversationDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});

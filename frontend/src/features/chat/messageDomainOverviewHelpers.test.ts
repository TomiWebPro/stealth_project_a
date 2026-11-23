import { describe, expect, it } from "vitest";
import type {
  MessageDomainOverview,
  MessageFeedItem,
} from "../../lib/types";
import {
  buildMessageDomainOverviewOptions,
  DEFAULT_MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasMessageDomainOverviewData,
  MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMITS,
  MESSAGE_DOMAIN_OVERVIEW_ROLE_FILTERS,
  messageDomainOverviewAsFeed,
  messageDomainOverviewAsStats,
  messageDomainOverviewConversationRows,
  messageDomainOverviewEmptyDescription,
  messageDomainOverviewGeneratedAtLabel,
  messageDomainOverviewLimitChipLabel,
  messageDomainOverviewNewestLabel,
  messageDomainOverviewRecentRows,
  messageDomainOverviewRoleChipLabel,
  messageDomainOverviewRoleRows,
  messageDomainOverviewStatRows,
  messageDomainOverviewStatusRows,
  messageDomainOverviewSummary,
} from "./messageDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT = "11111111-1111-4111-8111-111111111111";
const C1 = "aaaaaaaa-1111-4111-8111-111111111111";
const C2 = "bbbbbbbb-2222-4222-8222-222222222222";
const M1 = "11111111-aaaa-4111-8111-111111111111";
const M2 = "22222222-bbbb-4222-8222-222222222222";

function message(id: string, overrides: Partial<MessageFeedItem> = {}): MessageFeedItem {
  return {
    message_id: id,
    conversation_id: C1,
    conversation_title: "Short film planning",
    project_id: PROJECT,
    project_name: "Studio Org",
    role: "user",
    status: "complete",
    content_preview: "Here is the shot list for today.",
    attachment_count: 2,
    operation_id: null,
    created_at: "2026-01-01T00:59:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<MessageDomainOverview> = {}): MessageDomainOverview {
  return {
    counts: {
      total: 48,
      total_conversations: 12,
      total_projects: 5,
      total_attachments: 7,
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
    by_conversation: [
      { conversation_id: C1, conversation_title: "Short film planning", count: 24 },
    ],
    recent_messages: [
      message(M1),
      message(M2, {
        conversation_id: C2,
        conversation_title: "Splat scene follow-up",
        project_name: "Other Project",
        role: "assistant",
        status: "pending",
        content_preview: "",
        attachment_count: 0,
        created_at: "2026-01-01T00:30:00Z",
      }),
    ],
    newest_message_at: "2026-01-01T00:59:00Z",
    average_content_length: 42.123,
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: MessageDomainOverview = {
  counts: { total: 0, total_conversations: 0, total_projects: 0, total_attachments: 0 },
  by_role: [],
  by_status: [],
  by_conversation: [],
  recent_messages: [],
  newest_message_at: null,
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildMessageDomainOverviewOptions(undefined, undefined, 10)).toEqual({
      recentLimit: 10,
    });
  });

  it("builds project/role-scoped options", () => {
    expect(buildMessageDomainOverviewOptions(PROJECT, "assistant", 25)).toEqual({
      projectId: PROJECT,
      role: "assistant",
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size/role chips", () => {
    expect(DEFAULT_MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMITS.map(messageDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
    expect(MESSAGE_DOMAIN_OVERVIEW_ROLE_FILTERS).toEqual([
      undefined,
      "user",
      "assistant",
      "system",
      "tool",
    ]);
    expect(messageDomainOverviewRoleChipLabel(undefined)).toBe("All");
    expect(messageDomainOverviewRoleChipLabel("assistant")).toBe("Assistant");
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the MessageStats view model", () => {
    const stats = messageDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total: 48,
      total_conversations: 12,
      total_projects: 5,
      total_attachments: 7,
      average_content_length: 42.123,
      newest_message_at: "2026-01-01T00:59:00Z",
      generated_at: "2026-01-01T01:00:00Z",
    });
    expect(stats.by_role).toHaveLength(3);
    expect(stats.by_status).toHaveLength(2);
    expect(stats.by_conversation).toHaveLength(1);
  });

  it("zero-fills every MessageStats field for a missing snapshot", () => {
    expect(messageDomainOverviewAsStats(undefined)).toEqual({
      total: 0,
      total_conversations: 0,
      total_projects: 0,
      total_attachments: 0,
      average_content_length: undefined,
      by_role: [],
      by_status: [],
      by_conversation: [],
      newest_message_at: null,
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: {
        total: Number.NaN,
        total_conversations: -4,
        total_projects: -1,
        total_attachments: -2,
      },
    });
    const stats = messageDomainOverviewAsStats(bad);
    expect(stats.total).toBe(0);
    expect(stats.total_conversations).toBe(0);
    expect(stats.total_projects).toBe(0);
    expect(stats.total_attachments).toBe(0);
  });

  it("maps the bounded recent page onto the MessageFeed view model with a whole-scope total", () => {
    const feed = messageDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(48);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.message_id).toBe(M1);
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(messageDomainOverviewAsFeed(null)).toEqual({
      items: [],
      total: 0,
      generated_at: "",
    });
  });
});

describe("stat cards and breakdowns", () => {
  it("renders the five canonical message cards plus the bounded recent count", () => {
    const rows = messageDomainOverviewStatRows(overview());
    expect(rows.map((row) => row.key)).toEqual([
      "messages",
      "conversations",
      "projects",
      "attachments",
      "avg_length",
      "recent",
    ]);
    expect(rows[0]).toMatchObject({ label: "Messages", value: "48" });
    expect(rows[1]).toMatchObject({ label: "Conversations", value: "12" });
    expect(rows[2]).toMatchObject({ label: "Projects", value: "5" });
    expect(rows[3]).toMatchObject({ label: "Attachments", value: "7" });
    expect(rows[4]).toMatchObject({ label: "Avg length", value: "42.123" });
    expect(rows[5]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    expect(messageDomainOverviewStatRows(undefined).map((row) => row.value)).toEqual([
      "0",
      "0",
      "0",
      "0",
      "—",
      "0",
    ]);
  });

  it("reuses the canonical zero-filled role distribution with shares and tones", () => {
    const rows = messageDomainOverviewRoleRows(overview());
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ role: "system", count: 4, percent: 8, tone: "neutral" });
    expect(rows[1]).toMatchObject({ role: "user", count: 20, percent: 42, tone: "accent" });
    expect(rows[2]).toMatchObject({ role: "assistant", count: 24, percent: 50, tone: "info" });
    expect(rows[3]).toMatchObject({ role: "tool", count: 0, percent: 0, tone: "warning" });
  });

  it("reuses the canonical zero-filled status distribution with shares and tones", () => {
    const rows = messageDomainOverviewStatusRows(overview());
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ status: "pending", count: 0, percent: 0, tone: "warning" });
    expect(rows[1]).toMatchObject({ status: "streaming", count: 0, percent: 0, tone: "info" });
    expect(rows[2]).toMatchObject({ status: "complete", count: 46, percent: 96, tone: "success" });
    expect(rows[3]).toMatchObject({ status: "error", count: 2, percent: 4, tone: "danger" });
  });

  it("preserves biggest-first per-conversation activity", () => {
    const rows = messageDomainOverviewConversationRows(overview());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: C1,
      title: "Short film planning",
      count: 24,
      countLabel: "24 messages",
      percent: 50,
    });
  });

  it("zero-fills every breakdown for a missing snapshot", () => {
    expect(messageDomainOverviewRoleRows(undefined).every((row) => row.count === 0)).toBe(true);
    expect(messageDomainOverviewStatusRows(undefined).every((row) => row.count === 0)).toBe(true);
    expect(messageDomainOverviewConversationRows(undefined)).toEqual([]);
  });
});

describe("recent message rows", () => {
  it("maps recent messages to render-ready rows in wire order", () => {
    const rows = messageDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      messageId: M1,
      conversationId: C1,
      conversationTitle: "Short film planning",
      projectName: "Studio Org",
      roleLabel: "User",
      roleTone: "accent",
      statusLabel: "Complete",
      statusTone: "success",
      attachmentLabel: "2 attachments",
      hasAttachments: true,
      relativeTime: "1 minute ago",
    });
    expect(rows[1]).toMatchObject({
      messageId: M2,
      conversationId: C2,
      projectName: "Other Project",
      roleLabel: "Assistant",
      statusLabel: "Pending",
      hasAttachments: false,
      relativeTime: "30 minutes ago",
    });
  });

  it("returns no rows for a missing snapshot", () => {
    expect(messageDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasMessageDomainOverviewData(overview())).toBe(true);
    expect(hasMessageDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasMessageDomainOverviewData(undefined)).toBe(false);
  });

  it("derives recency and generated-at labels safely", () => {
    expect(messageDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("0s ago");
    expect(messageDomainOverviewNewestLabel(overview(), NOW)).toBe("1m ago");
    expect(messageDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(messageDomainOverviewNewestLabel(undefined, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(messageDomainOverviewSummary(overview())).toBe(
      "48 messages · 12 conversations · 5 projects",
    );
    expect(messageDomainOverviewSummary()).toBe("0 messages · 0 conversations · 0 projects");
  });

  it("provides scope/filter-aware empty-state copy", () => {
    expect(messageDomainOverviewEmptyDescription(true, false)).toContain("this project");
    expect(messageDomainOverviewEmptyDescription(false, false)).toContain("every project");
    expect(messageDomainOverviewEmptyDescription(false, true)).toContain("role");
  });
});

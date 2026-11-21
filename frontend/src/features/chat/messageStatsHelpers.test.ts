import { describe, expect, it } from "vitest";
import type { MessageStats } from "../../lib/types";
import {
  buildMessageStatsOptions,
  formatAttachmentCount,
  formatAverageContentLength,
  hasMessageStatsData,
  messageStatsCards,
  messageStatsConversationRows,
  messageStatsEmptyDescription,
  messageStatsFilterChipLabel,
  messageStatsGeneratedAtLabel,
  messageStatsNewestLabel,
  messageStatsRoleRows,
  messageStatsStatusRows,
  messageStatsSummary,
} from "./messageStatsHelpers";

const populated: MessageStats = {
  total: 10,
  total_conversations: 3,
  total_projects: 2,
  by_role: [
    { role: "system", count: 1 },
    { role: "user", count: 4 },
    { role: "assistant", count: 4 },
    { role: "tool", count: 1 },
  ],
  by_status: [
    { status: "pending", count: 1 },
    { status: "streaming", count: 1 },
    { status: "complete", count: 7 },
    { status: "error", count: 1 },
  ],
  by_conversation: [
    { conversation_id: "c-2", conversation_title: "Busy chat", count: 6 },
    { conversation_id: "c-1", conversation_title: "", count: 3 },
  ],
  total_attachments: 4,
  average_content_length: 128.4567,
  newest_message_at: "2026-01-01T00:00:00Z",
  generated_at: "2026-01-01T00:09:00Z",
};

const empty: MessageStats = {
  total: 0,
  total_conversations: 0,
  total_projects: 0,
  by_role: [],
  by_status: [],
  by_conversation: [],
  total_attachments: 0,
  average_content_length: 0,
  newest_message_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("message stats display helpers", () => {
  it("builds query options only from active scopes and filters", () => {
    expect(buildMessageStatsOptions("p-1", "c-1", "user", "complete")).toEqual({
      projectId: "p-1",
      conversationId: "c-1",
      role: "user",
      status: "complete",
    });
    expect(buildMessageStatsOptions(undefined, undefined, undefined, undefined)).toEqual({});
  });

  it("labels filter chips with All when unfiltered", () => {
    expect(messageStatsFilterChipLabel(undefined)).toBe("All");
    expect(messageStatsFilterChipLabel("assistant")).toBe("Assistant");
    expect(messageStatsFilterChipLabel("streaming")).toBe("Streaming");
  });

  it("formats averages and attachment counts with safe fallbacks", () => {
    expect(formatAverageContentLength(128.4567)).toBe("128.457");
    expect(formatAverageContentLength(0)).toBe("0");
    expect(formatAverageContentLength(undefined)).toBe("—");
    expect(formatAverageContentLength(null)).toBe("—");
    expect(formatAverageContentLength(Number.NaN)).toBe("—");
    expect(formatAttachmentCount(4)).toBe("4");
    expect(formatAttachmentCount(-3)).toBe("0");
    expect(formatAttachmentCount(undefined)).toBe("0");
  });

  it("derives five headline counters, tolerating a missing snapshot", () => {
    const cards = messageStatsCards(populated);
    expect(cards.map((card) => card.key)).toEqual([
      "messages",
      "conversations",
      "projects",
      "attachments",
      "avg_length",
    ]);
    expect(cards[0]?.value).toBe("10");
    expect(cards[1]?.value).toBe("3");
    expect(cards[2]?.value).toBe("2");
    expect(cards[3]?.value).toBe("4");
    expect(cards[4]?.value).toBe("128.457");
    expect(messageStatsCards().every((card) => card.value === "0" || card.value === "—")).toBe(true);
  });

  it("zero-fills the canonical role buckets with shares", () => {
    const rows = messageStatsRoleRows(populated);
    expect(rows.map((row) => row.role)).toEqual(["system", "user", "assistant", "tool"]);
    expect(rows.map((row) => row.count)).toEqual([1, 4, 4, 1]);
    expect(rows.find((row) => row.role === "user")?.percent).toBe(40);
    expect(rows.find((row) => row.role === "user")?.tone).toBe("accent");
    expect(messageStatsRoleRows(undefined).every((row) => row.count === 0 && row.fraction === 0)).toBe(true);
  });

  it("zero-fills the canonical status buckets with shares", () => {
    const rows = messageStatsStatusRows(populated);
    expect(rows.map((row) => row.status)).toEqual(["pending", "streaming", "complete", "error"]);
    expect(rows.map((row) => row.count)).toEqual([1, 1, 7, 1]);
    expect(rows.find((row) => row.status === "complete")?.percent).toBe(70);
    expect(rows.find((row) => row.status === "error")?.tone).toBe("danger");
  });

  it("preserves biggest-first per-conversation rows with title fallbacks", () => {
    const rows = messageStatsConversationRows(populated);
    expect(rows.map((row) => row.id)).toEqual(["c-2", "c-1"]);
    expect(rows[0]?.countLabel).toBe("6 messages");
    expect(rows[1]?.title).toBe("Untitled conversation");
    expect(rows[0]?.percent).toBe(60);
    expect(messageStatsConversationRows(empty)).toEqual([]);
    expect(
      messageStatsConversationRows({
        ...populated,
        by_conversation: [
          { conversation_id: "", conversation_title: "skip", count: 3 },
          { conversation_id: "c-3", conversation_title: "ok", count: Number.NaN },
        ],
      }),
    ).toEqual([]);
  });

  it("reports populated vs empty data and a scope-aware empty description", () => {
    expect(hasMessageStatsData(populated)).toBe(true);
    expect(hasMessageStatsData(empty)).toBe(false);
    expect(hasMessageStatsData(undefined)).toBe(false);
    expect(messageStatsEmptyDescription(false, false, false)).toContain("workspaces chat");
    expect(messageStatsEmptyDescription(false, true, false)).toContain("this project");
    expect(messageStatsEmptyDescription(true, false, false)).toContain("this conversation");
    expect(messageStatsEmptyDescription(true, true, true)).toContain("filters");
  });

  it("derives summaries and relative footer labels", () => {
    expect(messageStatsSummary(populated)).toBe("10 messages · 3 conversations · 2 projects");
    expect(messageStatsSummary(empty)).toBe("0 messages · 0 conversations · 0 projects");
    expect(messageStatsSummary(undefined)).toBe("0 messages · 0 conversations · 0 projects");
    const now = Date.parse("2026-01-01T00:10:00Z");
    expect(messageStatsGeneratedAtLabel(populated, now)).toBe("1m ago");
    expect(messageStatsNewestLabel(populated, now)).toBe("10m ago");
    expect(messageStatsGeneratedAtLabel(undefined, now)).toBe("");
    expect(messageStatsNewestLabel(empty, now)).toBe("");
  });
});

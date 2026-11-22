import { describe, expect, it } from "vitest";

import type { Conversation, Message, Project } from "./types";
import { deriveConversationFeed } from "./conversationFeed";
import { MESSAGE_ROLES, MESSAGE_STATUSES, deriveConversationStats } from "./conversationStats";
import {
  DEFAULT_CONVERSATION_OVERVIEW_RECENT_LIMIT,
  conversationDomainOverviewQueryParams,
  deriveConversationDomainOverview,
  validateConversationDomainOverviewArgs,
} from "./conversationDomainOverview";

const NOW = "2026-03-20T10:30:00.000Z";
const CREATOR = "0b5c1e2a-0000-4000-8000-0000000000aa";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "0b5c1e2a-1000-4000-8000-0000000000ff";

const PROJECTS: readonly Project[] = [
  { id: P1, org_id: "0b5c1e2a-0000-4000-8000-00000000000a", name: "Alpha", created_by: CREATOR, created_at: NOW, updated_at: NOW },
  { id: P2, org_id: "0b5c1e2a-0000-4000-8000-00000000000a", name: "Beta", created_by: CREATOR, created_at: NOW, updated_at: NOW },
];

function conversation(id: string, projectId: string, updatedAt: string): Conversation {
  return {
    id,
    project_id: projectId,
    title: `conversation-${id}`,
    created_by: CREATOR,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: updatedAt,
  };
}

function message(id: string, conversationId: string, role: Message["role"]): Message {
  return {
    id,
    conversation_id: conversationId,
    role,
    content: `message-${id}`,
    status: "complete",
    created_at: "2026-01-01T00:00:00.000Z",
  };
}

const CONVERSATIONS: readonly Conversation[] = [
  conversation("c1", P1, "2026-01-01T00:00:00.000Z"),
  conversation("c2", P1, "2026-01-03T00:00:00.000Z"),
  conversation("c3", P2, "2026-01-02T00:00:00.000Z"),
];
const MESSAGES: readonly Message[] = [
  message("m1", "c1", "user"),
  message("m2", "c1", "assistant"),
  message("m3", "c2", "user"),
  message("m4", "c3", "tool"),
];

describe("deriveConversationDomainOverview", () => {
  it("returns a zero-filled snapshot when no conversations are in scope", () => {
    expect(deriveConversationDomainOverview([], [], [], NOW)).toEqual({
      counts: {
        total_conversations: 0,
        total_messages: 0,
        average_messages_per_conversation: 0,
      },
      by_role: MESSAGE_ROLES.map((role) => ({ role, count: 0 })),
      by_status: MESSAGE_STATUSES.map((status) => ({ status, count: 0 })),
      recent_conversations: [],
      last_activity_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveConversationDomainOverview(CONVERSATIONS, MESSAGES, PROJECTS, NOW);
    const stats = deriveConversationStats(CONVERSATIONS, MESSAGES, NOW);
    const feed = deriveConversationFeed(CONVERSATIONS, MESSAGES, PROJECTS, NOW, {
      limit: DEFAULT_CONVERSATION_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_conversations: stats.total_conversations,
      total_messages: stats.total_messages,
      average_messages_per_conversation: stats.average_messages_per_conversation,
    });
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.recent_conversations).toEqual(feed.items);
    expect(overview.last_activity_at).toBe(stats.last_activity_at);
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (updated_at, conversation_id) tie-break.
    expect(overview.recent_conversations?.map((item) => item.conversation_id)).toEqual([
      "c2",
      "c3",
      "c1",
    ]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveConversationDomainOverview(CONVERSATIONS, MESSAGES, PROJECTS, NOW);
    const limited = deriveConversationDomainOverview(CONVERSATIONS, MESSAGES, PROJECTS, NOW, {
      recentLimit: 1,
    });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.last_activity_at).toBe(whole.last_activity_at);
    expect(limited.recent_conversations).toEqual(whole.recent_conversations?.slice(0, 1));
  });

  it("scopes counts, breakdowns and recent conversations to one project", () => {
    const overview = deriveConversationDomainOverview(CONVERSATIONS, MESSAGES, PROJECTS, NOW, {
      projectId: P1,
    });

    expect(overview.counts.total_conversations).toBe(2);
    expect(overview.counts.total_messages).toBe(3);
    expect(overview.counts.average_messages_per_conversation).toBe(1.5);
    expect(overview.recent_conversations?.every((item) => item.project_id === P1)).toBe(true);
    expect(overview.recent_conversations?.map((item) => item.conversation_id)).toEqual(["c2", "c1"]);

    // An unknown scope yields a zero-filled snapshot, never an error. Fetch-layer
    // validation is what turns an unknown project into a normalized 404.
    const empty = deriveConversationDomainOverview(CONVERSATIONS, MESSAGES, PROJECTS, NOW, {
      projectId: UNKNOWN,
    });
    expect(empty.counts.total_conversations).toBe(0);
    expect(empty.by_role).toEqual(MESSAGE_ROLES.map((role) => ({ role, count: 0 })));
    expect(empty.by_status).toEqual(MESSAGE_STATUSES.map((status) => ({ status, count: 0 })));
    expect(empty.recent_conversations).toEqual([]);
    expect(empty.last_activity_at).toBeNull();
  });
});

describe("validateConversationDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateConversationDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateConversationDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateConversationDomainOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateConversationDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("conversationDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(conversationDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(conversationDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});

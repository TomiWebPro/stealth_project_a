import { describe, expect, it } from "vitest";

import {
  DEFAULT_MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveMessageDomainOverview,
  messageDomainOverviewQueryParams,
  validateMessageDomainOverviewArgs,
} from "./messageDomainOverview";
import { MESSAGE_ROLES, MESSAGE_STATUSES } from "./conversationStats";
import { deriveMessageFeed } from "./messageFeed";
import { deriveMessageStats } from "./messageStats";
import type { Conversation, Message, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "00000000-0000-4000-8000-0000000000ff";
const C1 = "0b5c1e2a-2000-4000-8000-000000000001";
const C2 = "0b5c1e2a-2000-4000-8000-000000000002";
const U1 = "0b5c1e2a-3000-4000-8000-000000000001";

function project(id: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-4000-4000-8000-000000000001",
    name: `project-${id}`,
    created_by: U1,
    created_at: "2026-03-18T07:00:00.000Z",
    updated_at: "2026-03-18T07:00:00.000Z",
  };
}

function conversation(id: string, projectId: string): Conversation {
  return {
    id,
    project_id: projectId,
    title: `conversation-${id}`,
    created_by: U1,
    created_at: "2026-03-18T07:00:00.000Z",
    updated_at: "2026-03-18T07:00:00.000Z",
  };
}

function message(
  id: string,
  conversationId: string,
  createdAt: string,
  role: Message["role"] = "user",
  attachments = 0,
): Message {
  return {
    id,
    conversation_id: conversationId,
    role,
    content: `content-${id}`,
    ...(attachments ? { attachments: Array.from({ length: attachments }, () => ({ asset_id: U1 })) } : {}),
    created_at: createdAt,
  };
}

const projects = [project(P1), project(P2)];
const conversations = [conversation(C1, P1), conversation(C2, P2)];
const messages = [
  message("m1", C1, "2026-03-18T08:00:00.000Z"),
  message("m2", C1, "2026-03-18T09:00:00.000Z", "assistant", 2),
  message("m3", C2, "2026-03-18T09:30:00.000Z", "user", 1),
  // Orphan message with no parent conversation — excluded like both source views.
  message("m4", UNKNOWN, "2026-03-18T09:45:00.000Z"),
];
const seeds = { conversations, messages, projects, now: NOW };

describe("deriveMessageDomainOverview", () => {
  it("returns a zero-filled snapshot when the message stores are empty", () => {
    expect(deriveMessageDomainOverview({ conversations: [], messages: [], projects: [], now: NOW })).toEqual({
      counts: {
        total: 0,
        total_conversations: 0,
        total_projects: 0,
        total_attachments: 0,
      },
      by_role: MESSAGE_ROLES.map((role) => ({ role, count: 0 })),
      by_status: MESSAGE_STATUSES.map((status) => ({ status, count: 0 })),
      by_conversation: [],
      recent_messages: [],
      newest_message_at: null,
      average_content_length: 0,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveMessageDomainOverview(seeds);
    const stats = deriveMessageStats(seeds);
    const feed = deriveMessageFeed(seeds, {
      limit: DEFAULT_MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total: stats.total,
      total_conversations: stats.total_conversations,
      total_projects: stats.total_projects,
      total_attachments: stats.total_attachments,
    });
    expect(overview.counts.total).toBe(3); // orphan message excluded
    expect(overview.counts.total_attachments).toBe(3);
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_conversation).toEqual(stats.by_conversation);
    expect(overview.recent_messages).toEqual(feed.items);
    expect(overview.newest_message_at).toBe(stats.newest_message_at);
    expect(overview.newest_message_at).toBe("2026-03-18T09:30:00.000Z");
    expect(overview.average_content_length).toBe(stats.average_content_length);
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (created_at, message_id) tie-break; the orphan is excluded.
    expect(overview.recent_messages?.map((item) => item.message_id)).toEqual(["m3", "m2", "m1"]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveMessageDomainOverview(seeds);
    const limited = deriveMessageDomainOverview(seeds, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_conversation).toEqual(whole.by_conversation);
    expect(limited.newest_message_at).toBe(whole.newest_message_at);
    expect(limited.average_content_length).toBe(whole.average_content_length);
    expect(limited.recent_messages).toEqual(whole.recent_messages?.slice(0, 1));
    expect(limited.recent_messages?.map((item) => item.message_id)).toEqual(["m3"]);
  });

  it("applies conversation, project and role scopes to both projections", () => {
    const scoped = deriveMessageDomainOverview(seeds, { conversationId: C1, role: "assistant" });
    expect(scoped.counts.total).toBe(1);
    expect(scoped.recent_messages?.map((item) => item.message_id)).toEqual(["m2"]);
    expect(scoped.newest_message_at).toBe("2026-03-18T09:00:00.000Z");

    const byProject = deriveMessageDomainOverview(seeds, { projectId: P2 });
    expect(byProject.counts.total).toBe(1);
    expect(byProject.counts.total_conversations).toBe(1);
    expect(byProject.recent_messages?.every((item) => item.project_id === P2)).toBe(true);
    expect(byProject.recent_messages?.map((item) => item.message_id)).toEqual(["m3"]);
  });

  it("raises a normalized 404 for an unknown conversation/project scope", () => {
    for (const [options, code] of [
      [{ conversationId: UNKNOWN }, "conversation_not_found"],
      [{ projectId: UNKNOWN }, "project_not_found"],
    ] as const) {
      try {
        deriveMessageDomainOverview(seeds, options);
        throw new Error("expected derivation to throw");
      } catch (error) {
        expect(error).toMatchObject({ status: 404, code });
      }
    }
  });
});

describe("validateMessageDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateMessageDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateMessageDomainOverviewArgs({
        conversationId: C1,
        projectId: P1,
        role: "assistant",
        recentLimit: 50,
      }),
    ).not.toThrow();
  });

  it.each([
    { conversationId: "not-a-uuid", field: "conversation_id" },
    { projectId: "not-a-uuid", field: "project_id" },
    { role: "author" as never, field: "role" },
  ])("rejects an invalid scope with the shared 422 envelope ($field)", ({ field, ...options }) => {
    try {
      validateMessageDomainOverviewArgs(options);
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateMessageDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("messageDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(messageDomainOverviewQueryParams()).toEqual({
      conversation_id: undefined,
      project_id: undefined,
      role: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the scopes and page bound", () => {
    expect(
      messageDomainOverviewQueryParams({
        conversationId: C1,
        projectId: P1,
        role: "assistant",
        recentLimit: 2,
      }),
    ).toEqual({
      conversation_id: C1,
      project_id: P1,
      role: "assistant",
      recent_limit: 2,
    });
  });
});

import { describe, expect, it } from "vitest";

import {
  deriveMessageFeed,
  messageFeedQueryParams,
  validateMessageFeedArgs,
} from "./messageFeed";
import type { Conversation, Message, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const C1 = "0b5c1e2a-3000-4000-8000-000000000001";
const C2 = "0b5c1e2a-3000-4000-8000-000000000002";
const ORPHAN = "0b5c1e2a-3000-4000-8000-000000000099";
const GHOST = "0b5c1e2a-1000-4000-8000-000000000099";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
];

const CONVERSATIONS: readonly Conversation[] = [
  { id: C1, project_id: P1, title: "Sequence plan", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: C2, project_id: P2, title: "Identity review", created_by: "user", created_at: NOW, updated_at: NOW },
];

function message(
  id: string,
  conversationId: string,
  createdAt: string,
  role: Message["role"] = "user",
  overrides: Partial<Message> = {},
): Message {
  return {
    id,
    conversation_id: conversationId,
    role,
    content: `body ${id}`,
    status: "complete",
    created_at: createdAt,
    ...overrides,
  };
}

const MESSAGES: readonly Message[] = [
  message("0b5c1e2a-5100-4000-8000-000000000001", C1, "2026-03-18T08:00:00.000Z"),
  message("0b5c1e2a-5100-4000-8000-000000000002", C1, "2026-03-18T09:00:00.000Z", "assistant", {
    content: "  a   multiline\nmessage with   spaces  ",
    attachments: [{ asset_id: "0b5c1e2a-2000-4000-8000-000000000001", role: "reference" }],
    operation_id: "text-to-text",
  }),
  message("0b5c1e2a-5100-4000-8000-000000000003", C2, "2026-03-18T07:00:00.000Z", "tool"),
  message("0b5c1e2a-5100-4000-8000-000000000004", ORPHAN, "2026-03-18T10:00:00.000Z"),
];

const seeds = { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: NOW };

describe("deriveMessageFeed", () => {
  it("returns an empty feed when there are no messages", () => {
    expect(deriveMessageFeed({ ...seeds, messages: [] })).toEqual({
      items: [],
      total: 0,
      generated_at: NOW,
    });
  });

  it("joins conversation/project context, normalizes the preview and counts attachments", () => {
    const feed = deriveMessageFeed(seeds);
    expect(feed.generated_at).toBe(NOW);
    // The orphan message is skipped; the other three are newest-first.
    expect(feed.total).toBe(3);
    expect((feed.items ?? []).map((item) => item.message_id)).toEqual([
      "0b5c1e2a-5100-4000-8000-000000000002",
      "0b5c1e2a-5100-4000-8000-000000000001",
      "0b5c1e2a-5100-4000-8000-000000000003",
    ]);
    const assistant = (feed.items ?? [])[0]!;
    expect(assistant).toMatchObject({
      conversation_id: C1,
      conversation_title: "Sequence plan",
      project_id: P1,
      project_name: "Moonshot",
      role: "assistant",
      status: "complete",
      content_preview: "a multiline message with spaces",
      attachment_count: 1,
      operation_id: "text-to-text",
    });
    // status defaults to complete, operation_id to null when absent.
    expect((feed.items ?? [])[2]).toMatchObject({ status: "complete", operation_id: null });
  });

  it("orders newest-first with a descending message-id tie-break", () => {
    const tied = [
      message("0b5c1e2a-5100-4000-8000-000000000010", C1, "2026-03-18T09:00:00.000Z"),
      message("0b5c1e2a-5100-4000-8000-000000000011", C1, "2026-03-18T09:00:00.000Z"),
    ];
    const feed = deriveMessageFeed({ ...seeds, messages: tied });
    expect((feed.items ?? []).map((item) => item.message_id)).toEqual([
      "0b5c1e2a-5100-4000-8000-000000000011",
      "0b5c1e2a-5100-4000-8000-000000000010",
    ]);
  });

  it("is deterministic regardless of input order", () => {
    expect(deriveMessageFeed({ ...seeds, messages: [...MESSAGES].reverse() })).toEqual(
      deriveMessageFeed(seeds),
    );
  });

  it("scopes by conversation, project and role, and counts the whole feed before the limit page", () => {
    const byConversation = deriveMessageFeed(seeds, { conversationId: C1 });
    expect(byConversation.total).toBe(2);
    expect((byConversation.items ?? []).every((item) => item.conversation_id === C1)).toBe(true);

    const byProject = deriveMessageFeed(seeds, { projectId: P2 });
    expect(byProject.total).toBe(1);
    expect((byProject.items ?? [])[0]!.project_name).toBe("Brand Film");

    const byRole = deriveMessageFeed(seeds, { role: "tool" });
    expect(byRole.total).toBe(1);
    expect((byRole.items ?? [])[0]!.role).toBe("tool");

    // A known scope with no matching messages yields an empty feed (not an error).
    expect(deriveMessageFeed(seeds, { role: "system" })).toEqual({
      items: [],
      total: 0,
      generated_at: NOW,
    });

    const paged = deriveMessageFeed(seeds, { limit: 2 });
    expect(paged.total).toBe(3);
    expect((paged.items ?? []).length).toBe(2);
  });

  it("uses the unknown-project fallback for a conversation whose project is missing", () => {
    const ghostConversation: Conversation = {
      id: "0b5c1e2a-3000-4000-8000-000000000098",
      project_id: GHOST,
      title: "Ghost",
      created_by: "user",
      created_at: NOW,
      updated_at: NOW,
    };
    const feed = deriveMessageFeed({
      ...seeds,
      conversations: [ghostConversation],
      messages: [message("0b5c1e2a-5100-4000-8000-000000000020", ghostConversation.id, NOW)],
    });
    expect(feed.total).toBe(1);
    expect((feed.items ?? [])[0]!.project_id).toBe(GHOST);
    expect((feed.items ?? [])[0]!.project_name).toBe("Unknown project");
  });

  it("throws a normalized 404 for a well-formed but unknown conversation/project scope", () => {
    for (const opts of [
      { conversationId: "00000000-0000-4000-8000-000000000000" },
      { projectId: "00000000-0000-4000-8000-000000000000" },
    ]) {
      try {
        deriveMessageFeed(seeds, opts);
        throw new Error("expected a 404");
      } catch (cause) {
        expect(cause).toMatchObject({ status: 404 });
      }
    }
    expect(() =>
      deriveMessageFeed(seeds, { conversationId: "00000000-0000-4000-8000-000000000000" }),
    ).toThrowError(expect.objectContaining({ code: "conversation_not_found" }));
    expect(() =>
      deriveMessageFeed(seeds, { projectId: "00000000-0000-4000-8000-000000000000" }),
    ).toThrowError(expect.objectContaining({ code: "project_not_found" }));
  });
});

describe("message feed query helpers", () => {
  it("mirrors router validation for malformed ids, invalid role and out-of-range limit", () => {
    expect(() => validateMessageFeedArgs()).not.toThrow();
    expect(() =>
      validateMessageFeedArgs({ conversationId: C1, projectId: P1, role: "user", limit: 10 }),
    ).not.toThrow();
    for (const bad of [
      { conversationId: "not-a-uuid" },
      { projectId: "not-a-uuid" },
      { role: "author" as never },
      { limit: 0 },
      { limit: 201 },
      { limit: 1.5 },
    ]) {
      try {
        validateMessageFeedArgs(bad);
        throw new Error("expected validation to fail");
      } catch (cause) {
        expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      }
    }
  });

  it("maps the scopes, role and page onto the live query string", () => {
    expect(messageFeedQueryParams()).toEqual({
      conversation_id: undefined,
      project_id: undefined,
      role: undefined,
      limit: undefined,
    });
    expect(messageFeedQueryParams({ conversationId: C1, projectId: P1, role: "assistant", limit: 5 })).toEqual({
      conversation_id: C1,
      project_id: P1,
      role: "assistant",
      limit: 5,
    });
  });
});

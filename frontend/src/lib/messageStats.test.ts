import { describe, expect, it } from "vitest";

import {
  deriveMessageStats,
  messageStatsQueryParams,
  validateMessageStatsArgs,
} from "./messageStats";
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
  message("0b5c1e2a-5100-4000-8000-000000000001", C1, "2026-03-18T08:00:00.000Z", "user", {
    content: "abcd",
    attachments: [{ asset_id: "0b5c1e2a-2000-4000-8000-000000000001", role: "reference" }],
  }),
  message("0b5c1e2a-5100-4000-8000-000000000002", C1, "2026-03-18T09:00:00.000Z", "assistant", {
    content: "abcdef",
    status: "streaming",
    operation_id: "text-to-text",
  }),
  message("0b5c1e2a-5100-4000-8000-000000000003", C2, "2026-03-18T07:00:00.000Z", "tool", {
    content: "abc",
  }),
  // Orphan: its conversation is absent, so it must never contribute.
  message("0b5c1e2a-5100-4000-8000-000000000004", ORPHAN, "2026-03-18T10:00:00.000Z", "user", {
    content: "this must be skipped",
  }),
];

const seeds = { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: NOW };

describe("deriveMessageStats", () => {
  it("returns a zero-filled snapshot for an empty workspace", () => {
    expect(deriveMessageStats({ ...seeds, messages: [] })).toEqual({
      total: 0,
      total_conversations: 0,
      total_projects: 0,
      by_role: [
        { role: "system", count: 0 },
        { role: "user", count: 0 },
        { role: "assistant", count: 0 },
        { role: "tool", count: 0 },
      ],
      by_status: [
        { status: "pending", count: 0 },
        { status: "streaming", count: 0 },
        { status: "complete", count: 0 },
        { status: "error", count: 0 },
      ],
      by_conversation: [],
      total_attachments: 0,
      average_content_length: 0,
      newest_message_at: null,
      generated_at: NOW,
    });
  });

  it("derives zero-filled breakdowns, attachments, a 3-decimal average and recency", () => {
    const stats = deriveMessageStats(seeds);
    expect(stats.generated_at).toBe(NOW);
    expect(stats.total).toBe(3); // the orphan message is skipped
    expect(stats.total_conversations).toBe(2);
    expect(stats.total_projects).toBe(2);
    expect(stats.by_role).toEqual([
      { role: "system", count: 0 },
      { role: "user", count: 1 },
      { role: "assistant", count: 1 },
      { role: "tool", count: 1 },
    ]);
    expect(stats.by_status).toEqual([
      { status: "pending", count: 0 },
      { status: "streaming", count: 1 },
      { status: "complete", count: 2 },
      { status: "error", count: 0 },
    ]);
    // (4 + 6 + 3) / 3 = 4.333; the orphan's longer content is excluded.
    expect(stats.average_content_length).toBe(4.333);
    expect(stats.total_attachments).toBe(1);
    expect(stats.newest_message_at).toBe("2026-03-18T09:00:00.000Z");
  });

  it("orders by_conversation by descending count then conversation id", () => {
    const stats = deriveMessageStats(seeds);
    expect(stats.by_conversation).toEqual([
      { conversation_id: C1, conversation_title: "Sequence plan", count: 2 },
      { conversation_id: C2, conversation_title: "Identity review", count: 1 },
    ]);
    const tied = deriveMessageStats({
      ...seeds,
      messages: [
        message("0b5c1e2a-5100-4000-8000-000000000010", C2, NOW, "user", { content: "a" }),
        message("0b5c1e2a-5100-4000-8000-000000000011", C1, NOW, "user", { content: "b" }),
      ],
    });
    expect((tied.by_conversation ?? []).map((row) => row.conversation_id)).toEqual([C1, C2]);
  });

  it("defaults a missing status to complete, matching the backend wire schema", () => {
    const stats = deriveMessageStats({
      ...seeds,
      messages: [message("0b5c1e2a-5100-4000-8000-000000000020", C1, NOW, "user", { status: undefined })],
    });
    expect(stats.by_status).toEqual([
      { status: "pending", count: 0 },
      { status: "streaming", count: 0 },
      { status: "complete", count: 1 },
      { status: "error", count: 0 },
    ]);
    expect(deriveMessageStats(seeds, { status: "complete" }).total).toBe(2);
  });

  it("narrows one derivation by conversation, project, role and status", () => {
    expect(deriveMessageStats(seeds, { conversationId: C1 })).toMatchObject({
      total: 2,
      total_conversations: 1,
      total_projects: 1,
    });
    expect(deriveMessageStats(seeds, { projectId: P2 })).toMatchObject({
      total: 1,
      total_conversations: 1,
      total_projects: 1,
    });
    const assistant = deriveMessageStats(seeds, { role: "assistant" });
    expect(assistant.total).toBe(1);
    expect(assistant.by_role).toEqual([
      { role: "system", count: 0 },
      { role: "user", count: 0 },
      { role: "assistant", count: 1 },
      { role: "tool", count: 0 },
    ]);
    const streaming = deriveMessageStats(seeds, { status: "streaming" });
    expect(streaming.total).toBe(1);
    expect(streaming.by_status?.find((bucket) => bucket.status === "streaming")?.count).toBe(1);
    expect(deriveMessageStats(seeds, { projectId: P1, role: "user" }).total).toBe(1);
  });

  it("is deterministic regardless of input order", () => {
    expect(deriveMessageStats({ ...seeds, messages: [...MESSAGES].reverse() })).toEqual(
      deriveMessageStats(seeds),
    );
  });

  it("throws the shared 404 envelope for unknown conversation/project scopes", () => {
    expect(() => deriveMessageStats(seeds, { conversationId: GHOST })).toThrowError(
      expect.objectContaining({ status: 404, code: "conversation_not_found" }),
    );
    expect(() => deriveMessageStats(seeds, { projectId: GHOST })).toThrowError(
      expect.objectContaining({ status: 404, code: "project_not_found" }),
    );
  });
});

describe("validateMessageStatsArgs", () => {
  it("accepts well-formed optional scopes and filters", () => {
    expect(() =>
      validateMessageStatsArgs({ conversationId: C1, projectId: P1, role: "user", status: "complete" }),
    ).not.toThrow();
    expect(() => validateMessageStatsArgs()).not.toThrow();
  });

  it("rejects malformed ids and invalid role/status with the shared 422 envelope", () => {
    for (const bad of [
      { conversationId: "not-a-uuid" },
      { projectId: "not-a-uuid" },
      { role: "author" as never },
      { status: "done" as never },
    ]) {
      expect(() => validateMessageStatsArgs(bad)).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("messageStatsQueryParams", () => {
  it("maps all scopes and filters to the live query string", () => {
    expect(messageStatsQueryParams()).toEqual({
      conversation_id: undefined,
      project_id: undefined,
      role: undefined,
      status: undefined,
    });
    expect(messageStatsQueryParams({ conversationId: C1, projectId: P1, role: "tool", status: "error" })).toEqual({
      conversation_id: C1,
      project_id: P1,
      role: "tool",
      status: "error",
    });
  });
});

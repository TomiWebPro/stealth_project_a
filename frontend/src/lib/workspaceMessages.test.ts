import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveMessageOverview } from "./messageOverview";
import type { Conversation, Message, MessageRole, Project } from "./types";
import {
  DEFAULT_WORKSPACE_MESSAGES_BOARD_LIMIT,
  deriveWorkspaceMessages,
  validateWorkspaceMessagesBoardArgs,
  workspaceMessagesBoardQueryParams,
} from "./workspaceMessages";
import type { WorkspaceMessagesBoardOptions } from "./workspaceMessages";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const V1 = "0b5c1e2a-4000-4000-8000-000000000001";
const V2 = "0b5c1e2a-4000-4000-8000-000000000002";
const M1 = "0b5c1e2a-5000-4000-8000-000000000001";
const M2 = "0b5c1e2a-5000-4000-8000-000000000002";
const M3 = "0b5c1e2a-5000-4000-8000-000000000003";
const M4 = "0b5c1e2a-5000-4000-8000-000000000004";
const ACTOR_A = "0b5c1e2a-0000-4000-8000-0000000000aa";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return { id, name, org_id: "org", created_by: ACTOR_A, created_at: at(600), updated_at: NOW };
}

function conversation(id: string, projectId: string, title: string): Conversation {
  return { id, project_id: projectId, title, created_by: ACTOR_A, created_at: at(600), updated_at: NOW };
}

function message(
  id: string,
  conversationId: string,
  role: MessageRole,
  minutesAgo: number,
  content = `body-${id.slice(-4)}`,
): Message {
  return {
    id,
    conversation_id: conversationId,
    role,
    content,
    status: "complete",
    created_at: at(minutesAgo),
  };
}

const conversations = [conversation(V1, P1, "Film chat"), conversation(V2, P2, "Archive chat")];
const projects = [project(P1, "Film"), project(P2, "Archive")];
const messages = [
  message(M1, V1, "user", 300),
  message(M2, V1, "assistant", 240),
  message(M3, V2, "user", 180),
  message(M4, V2, "assistant", 120),
];
const seeds = { conversations, messages, projects, now: NOW };

const ZERO_ROLES = [
  { role: "system", count: 0 },
  { role: "user", count: 0 },
  { role: "assistant", count: 0 },
  { role: "tool", count: 0 },
] as Array<{ role: MessageRole; count: number }>;

describe("deriveWorkspaceMessages", () => {
  it("pages messages newest-first with a whole-scope total and zero-filled by_role buckets", () => {
    const board = deriveWorkspaceMessages(seeds);
    expect(board.total).toBe(4);
    expect(board.generated_at).toBe(NOW);
    expect((board.messages ?? []).map((row) => row.message_id)).toEqual([M4, M3, M2, M1]);
    expect(board.by_role).toEqual([
      { role: "system", count: 0 },
      { role: "user", count: 2 },
      { role: "assistant", count: 2 },
      { role: "tool", count: 0 },
    ]);
  });

  it("narrows the scope with the canonical role filter and zero-fills other buckets", () => {
    const board = deriveWorkspaceMessages(seeds, { role: "user" });
    expect(board.total).toBe(2);
    expect((board.messages ?? []).map((row) => row.message_id)).toEqual([M3, M1]);
    expect(board.by_role).toEqual([
      { role: "system", count: 0 },
      { role: "user", count: 2 },
      { role: "assistant", count: 0 },
      { role: "tool", count: 0 },
    ]);
  });

  it("scopes to one project with a whole-scope total for that project only", () => {
    const board = deriveWorkspaceMessages(seeds, { projectId: P1 });
    expect(board.total).toBe(2);
    expect((board.messages ?? []).every((row) => row.project_id === P1)).toBe(true);
    expect(board.messages?.[0]?.project_name).toBe("Film");
    expect(board.by_role).toEqual([
      { role: "system", count: 0 },
      { role: "user", count: 1 },
      { role: "assistant", count: 1 },
      { role: "tool", count: 0 },
    ]);
  });

  it("combines the role and project filters", () => {
    const board = deriveWorkspaceMessages(seeds, { role: "assistant", projectId: P2 });
    expect(board.total).toBe(1);
    expect((board.messages ?? []).map((row) => row.message_id)).toEqual([M4]);
  });

  it("composes each row from the canonical single-message overview derivation", () => {
    const board = deriveWorkspaceMessages(seeds);
    const row = (board.messages ?? []).find((item) => item.message_id === M2)!;
    const overview = deriveMessageOverview(V1, M2, seeds, { recentLimit: 0 });
    expect(row).toEqual({
      message_id: overview.message_id,
      conversation_id: overview.conversation_id,
      conversation_title: overview.conversation_title,
      project_id: overview.project_id,
      project_name: overview.project_name,
      role: overview.role,
      content: overview.content,
      status: overview.status,
      position: overview.position,
      ...(overview.attachments !== undefined ? { attachments: overview.attachments } : {}),
      ...(overview.operation_id !== undefined ? { operation_id: overview.operation_id } : {}),
      created_at: overview.created_at,
      counts: overview.counts,
    });
    expect(row.position).toBe(2);
    expect(row.counts.total).toBe(2);
    expect(row.counts.by_role).toEqual([
      { role: "system", count: 0 },
      { role: "user", count: 1 },
      { role: "assistant", count: 1 },
      { role: "tool", count: 0 },
    ]);
  });

  it("bounds only the page: total and by_role stay whole-scope", () => {
    const board = deriveWorkspaceMessages(seeds, { limit: 2 });
    expect((board.messages ?? []).map((row) => row.message_id)).toEqual([M4, M3]);
    expect(board.total).toBe(4);
    expect((board.by_role ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(4);
  });

  it("breaks equal timestamp ties by descending message id", () => {
    const sameTime = at(60);
    const tied = [
      { ...message(M1, V1, "user", 60), created_at: sameTime },
      { ...message(M2, V1, "assistant", 60), created_at: sameTime },
    ];
    const board = deriveWorkspaceMessages({ ...seeds, messages: tied });
    expect((board.messages ?? []).map((row) => row.message_id)).toEqual([M2, M1]);
  });

  it("skips orphan messages with a missing parent conversation", () => {
    const orphan = message("0b5c1e2a-5000-4000-8000-0000000000ff", "00000000-0000-4000-8000-000000000000", "user", 30);
    const board = deriveWorkspaceMessages({ ...seeds, messages: [...messages, orphan] });
    expect(board.total).toBe(4);
    expect((board.messages ?? []).map((row) => row.message_id)).not.toContain(orphan.id);
  });

  it("falls back to a stable project name for a message whose project is missing", () => {
    const board = deriveWorkspaceMessages({ ...seeds, projects: [] });
    expect(board.messages?.[0]?.project_name).toBe("Unknown project");
  });

  it("throws a normalized 404 for an unknown project scope", () => {
    try {
      deriveWorkspaceMessages(seeds, { projectId: "0b5c1e2a-1000-4000-8000-0000000000ff" });
      throw new Error("expected a not-found error");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({ status: 404, code: "project_not_found" });
    }
  });

  it("returns a zero-filled empty board for an empty store", () => {
    const board = deriveWorkspaceMessages({ conversations: [], messages: [], projects: [], now: NOW });
    expect(board.messages).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_role).toEqual(ZERO_ROLES);
    expect(board.generated_at).toBe(NOW);
  });
});

describe("validateWorkspaceMessagesBoardArgs", () => {
  it("accepts omitted, valid and fully specified options", () => {
    expect(() => validateWorkspaceMessagesBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceMessagesBoardArgs({ role: "user", projectId: P1, limit: 1 }),
    ).not.toThrow();
    expect(() =>
      validateWorkspaceMessagesBoardArgs({ role: "assistant", projectId: P1, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    [{ role: "not-a-role" as "user" }, "role"],
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects invalid options %j with the shared 422 envelope", (options, field) => {
    try {
      validateWorkspaceMessagesBoardArgs(options as WorkspaceMessagesBoardOptions);
      throw new Error("expected a validation error");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field }],
      });
    }
  });
});

describe("workspaceMessagesBoardQueryParams", () => {
  it("maps camelCase options to the authoritative query parameter names", () => {
    expect(workspaceMessagesBoardQueryParams()).toEqual({
      role: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(workspaceMessagesBoardQueryParams({ role: "user", projectId: P1, limit: 5 })).toEqual({
      role: "user",
      project_id: P1,
      limit: 5,
    });
  });

  it("uses the same default page size as the backend router", () => {
    expect(DEFAULT_WORKSPACE_MESSAGES_BOARD_LIMIT).toBe(20);
  });
});

import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveConversationOverview } from "./conversationOverview";
import type { Conversation, Message, MessageRole, Project } from "./types";
import {
  DEFAULT_WORKSPACE_CONVERSATION_BOARD_LIMIT,
  deriveWorkspaceConversationBoard,
  validateWorkspaceConversationBoardArgs,
  workspaceConversationBoardQueryParams,
} from "./workspaceConversations";
import type { WorkspaceConversationBoardSeeds } from "./workspaceConversations";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "00000000-0000-4000-8000-000000000000";
const C1 = "4b5c1e2a-3000-4000-8000-000000000001";
const C2 = "4b5c1e2a-3000-4000-8000-000000000002";
const C3 = "4b5c1e2a-3000-4000-8000-000000000003";
const C4 = "4b5c1e2a-3000-4000-8000-000000000004";
const C5 = "4b5c1e2a-3000-4000-8000-000000000005";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name,
    created_by: "creator",
    created_at: at(60),
    updated_at: at(60),
  };
}

function conversation(
  id: string,
  projectId: string,
  minutesAgo: number,
  overrides: Partial<Conversation> = {},
): Conversation {
  return {
    id,
    project_id: projectId,
    title: `Conversation ${id.slice(-1)}`,
    created_by: "creator",
    created_at: at(minutesAgo + 5),
    updated_at: at(minutesAgo),
    ...overrides,
  };
}

function message(
  id: string,
  conversationId: string,
  role: MessageRole,
  content: string,
  minutesAgo: number,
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

function seeds(overrides: Partial<WorkspaceConversationBoardSeeds> = {}): WorkspaceConversationBoardSeeds {
  return {
    projects: [project(P1, "Film"), project(P2, "Archive")],
    conversations: [
      conversation(C1, P1, 30),
      conversation(C2, P1, 20),
      conversation(C3, P2, 10),
      conversation(C4, P1, 5),
      // project not in the store -> joined "Unknown project" fallback.
      conversation(C5, UNKNOWN_PROJECT, 1),
    ],
    messages: [
      message("5b5c1e2a-0000-4000-8000-000000000001", C1, "user", "first question", 29),
      message("5b5c1e2a-0000-4000-8000-000000000002", C1, "assistant", "an answer here", 28),
      message("5b5c1e2a-0000-4000-8000-000000000003", C2, "system", "system note", 19),
      message("5b5c1e2a-0000-4000-8000-000000000004", C3, "tool", "tool output", 9),
      message("5b5c1e2a-0000-4000-8000-000000000005", C4, "user", "  multi   line\ncontent  ", 4),
    ],
    now: NOW,
    ...overrides,
  };
}

const boardSeeds = seeds();
const c1Overview = deriveConversationOverview(C1, boardSeeds, { recentLimit: 0 });

describe("deriveWorkspaceConversationBoard", () => {
  it("pages conversations newest-first with whole-scope totals and zero-filled role buckets", () => {
    const result = deriveWorkspaceConversationBoard(seeds());
    expect(result.total).toBe(5);
    expect(result.conversations?.map((row) => row.conversation_id)).toEqual([
      C5,
      C4,
      C3,
      C2,
      C1,
    ]);
    expect(result.generated_at).toBe(NOW);
    // C5 has no messages so it contributes to no role bucket; C1's last message
    // is the assistant reply (the later of its two messages).
    expect(result.by_role).toEqual([
      { role: "system", count: 1 },
      { role: "user", count: 1 },
      { role: "assistant", count: 1 },
      { role: "tool", count: 1 },
    ]);
  });

  it("composes each row from the canonical single-conversation overview derivation", () => {
    const row = deriveWorkspaceConversationBoard(seeds()).conversations?.find(
      (item) => item.conversation_id === C1,
    );
    expect(row).toEqual({
      conversation_id: c1Overview.conversation_id,
      project_id: c1Overview.project_id,
      project_name: c1Overview.project_name,
      title: c1Overview.title,
      created_by: c1Overview.created_by,
      created_at: c1Overview.created_at,
      updated_at: c1Overview.updated_at,
      message_count: c1Overview.message_count,
      last_message_role: c1Overview.last_message_role,
      last_message_excerpt: c1Overview.last_message_excerpt,
      counts: c1Overview.counts,
    });
    expect(row?.counts.total).toBe(2);
    expect(row?.last_message_role).toBe("assistant");
  });

  it("uses an Unknown project fallback for a conversation whose project is missing", () => {
    const row = deriveWorkspaceConversationBoard(seeds()).conversations?.find(
      (item) => item.conversation_id === C5,
    );
    expect(row?.project_name).toBe("Unknown project");
  });

  it("normalizes the last-message excerpt and leaves an empty conversation's preview null", () => {
    const board = deriveWorkspaceConversationBoard(seeds());
    const c4 = board.conversations?.find((item) => item.conversation_id === C4);
    expect(c4?.last_message_excerpt).toBe("multi line content");
    const c5 = board.conversations?.find((item) => item.conversation_id === C5);
    expect(c5?.last_message_role).toBeNull();
    expect(c5?.last_message_excerpt).toBeNull();
  });

  it("filters by last-message role with whole-scope counters before the page", () => {
    const result = deriveWorkspaceConversationBoard(seeds(), { role: "user" });
    expect(result.total).toBe(1);
    expect(result.conversations?.map((row) => row.conversation_id)).toEqual([C4]);
    expect(result.by_role).toEqual([
      { role: "system", count: 0 },
      { role: "user", count: 1 },
      { role: "assistant", count: 0 },
      { role: "tool", count: 0 },
    ]);
  });

  it("filters by project id and joins the project display name", () => {
    const result = deriveWorkspaceConversationBoard(seeds(), { projectId: P1 });
    expect(result.total).toBe(3);
    expect(result.conversations?.map((row) => row.conversation_id)).toEqual([C4, C2, C1]);
    expect(result.conversations?.every((row) => row.project_name === "Film")).toBe(true);
  });

  it("bounds only the page, leaving the total and role breakdown unchanged", () => {
    const result = deriveWorkspaceConversationBoard(seeds(), { limit: 2 });
    expect(result.conversations?.map((row) => row.conversation_id)).toEqual([C5, C4]);
    expect(result.total).toBe(5);
    // One conversation has no messages, so role buckets sum to four.
    expect(result.by_role?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(4);
  });

  it("breaks equal updated_at ties by descending conversation id", () => {
    const tied = seeds({
      conversations: [
        conversation(C1, P1, 10, { id: C1, updated_at: at(10) }),
        conversation(C2, P1, 10, { id: C2, updated_at: at(10) }),
      ],
      messages: [],
    });
    const result = deriveWorkspaceConversationBoard(tied);
    expect(result.conversations?.map((row) => row.conversation_id)).toEqual([C2, C1]);
  });

  it("returns a zero-filled empty board for empty stores", () => {
    const result = deriveWorkspaceConversationBoard(
      seeds({ conversations: [], messages: [], projects: [] }),
    );
    expect(result).toEqual({
      conversations: [],
      total: 0,
      by_role: [
        { role: "system", count: 0 },
        { role: "user", count: 0 },
        { role: "assistant", count: 0 },
        { role: "tool", count: 0 },
      ],
      generated_at: NOW,
    });
  });
});

describe("validateWorkspaceConversationBoardArgs", () => {
  it("accepts omitted, valid and boundary options", () => {
    expect(() => validateWorkspaceConversationBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceConversationBoardArgs({ role: "assistant", projectId: P1, limit: 100 }),
    ).not.toThrow();
    expect(() => validateWorkspaceConversationBoardArgs({ limit: 1 })).not.toThrow();
  });

  it("rejects an invalid role, malformed project id or out-of-range limit with a 422", () => {
    const badOptions = [
      { role: "narrator" as MessageRole },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ];
    for (const options of badOptions) {
      try {
        validateWorkspaceConversationBoardArgs(options);
        expect.unreachable("expected a validation error");
      } catch (cause) {
        expect(cause).toBeInstanceOf(ApiError);
        expect((cause as ApiError).status).toBe(422);
        expect((cause as ApiError).code).toBe("validation_error");
      }
    }
  });
});

describe("workspaceConversationBoardQueryParams", () => {
  it("omits unset filters and maps option names to router query names", () => {
    expect(workspaceConversationBoardQueryParams()).toEqual({
      role: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(workspaceConversationBoardQueryParams({ role: "user", projectId: P1, limit: 3 })).toEqual({
      role: "user",
      project_id: P1,
      limit: 3,
    });
  });

  it("uses a 20-item default page bound", () => {
    expect(DEFAULT_WORKSPACE_CONVERSATION_BOARD_LIMIT).toBe(20);
  });
});

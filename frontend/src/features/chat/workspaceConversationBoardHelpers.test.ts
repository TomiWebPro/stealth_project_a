import { describe, expect, it } from "vitest";
import { MESSAGE_ROLES } from "../../lib/conversationStats";
import type {
  ConversationOverviewCounts,
  WorkspaceConversationBoard,
  WorkspaceConversationRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceConversationBoardOptions,
  hasWorkspaceConversationBoardData,
  WORKSPACE_CONVERSATION_BOARD_LIMITS,
  WORKSPACE_CONVERSATION_BOARD_ROLE_FILTERS,
  workspaceConversationBoardCountsLabel,
  workspaceConversationBoardEmptyDescription,
  workspaceConversationBoardGeneratedAtLabel,
  workspaceConversationBoardRoleBreakdown,
  workspaceConversationBoardRoleChipLabel,
  workspaceConversationBoardRows,
  workspaceConversationBoardSummary,
} from "./workspaceConversationBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<ConversationOverviewCounts> = {}): ConversationOverviewCounts {
  return {
    total: 3,
    by_role: [
      { role: "user", count: 2 },
      { role: "assistant", count: 1 },
      { role: "system", count: 0 },
      { role: "tool", count: 0 },
    ],
    by_status: [
      { status: "complete", count: 3 },
      { status: "error", count: 0 },
    ],
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceConversationRow> = {}): WorkspaceConversationRow {
  return {
    conversation_id: "c1",
    project_id: "p1",
    project_name: "A Short Film",
    title: "Shot planning",
    created_by: "u1",
    created_at: "2026-11-24T09:00:00.000Z",
    updated_at: "2026-11-24T10:00:00.000Z",
    message_count: 3,
    last_message_role: "assistant",
    last_message_excerpt: "  Here is the plan  ",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceConversationBoard> = {}): WorkspaceConversationBoard {
  return {
    conversations: [row()],
    total: 1,
    by_role: [
      { role: "assistant", count: 1 },
      { role: "user", count: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceConversationBoardOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspaceConversationBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes role, project and page size through to the hook", () => {
    expect(buildWorkspaceConversationBoardOptions("user", "p1", 50)).toEqual({
      role: "user",
      projectId: "p1",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical filter chips", () => {
    expect(WORKSPACE_CONVERSATION_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(
      true,
    );
    expect(WORKSPACE_CONVERSATION_BOARD_ROLE_FILTERS).toEqual([undefined, ...MESSAGE_ROLES]);
  });
});

describe("workspaceConversationBoardRoleChipLabel", () => {
  it("labels canonical roles and the unfiltered All chip", () => {
    expect(workspaceConversationBoardRoleChipLabel(undefined)).toBe("All");
    expect(workspaceConversationBoardRoleChipLabel("assistant")).toBe("Assistant");
    expect(workspaceConversationBoardRoleChipLabel("tool")).toBe("Tool");
  });
});

describe("workspaceConversationBoardCountsLabel", () => {
  it("summarizes non-empty canonical overview buckets", () => {
    expect(workspaceConversationBoardCountsLabel(row())).toBe("3 messages · 2 roles · 1 status");
  });

  it("zero-fills a missing row and ignores empty buckets", () => {
    expect(workspaceConversationBoardCountsLabel(undefined)).toBe("0 messages · 0 roles · 0 statuses");
    expect(
      workspaceConversationBoardCountsLabel(row({ counts: counts({ by_role: [], by_status: [] }) })),
    ).toBe("3 messages · 0 roles · 0 statuses");
  });
});

describe("workspaceConversationBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceConversationBoardRows(
      board({ conversations: [row(), row({ conversation_id: "c2", title: "Second thread" })] }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["c1", "c2"]);
    expect(rows[0]).toMatchObject({
      conversationId: "c1",
      projectId: "p1",
      projectName: "A Short Film",
      title: "Shot planning",
      roleLabel: "Assistant",
      roleTone: "info",
      messageLabel: "3 messages",
      countsLabel: "3 messages · 2 roles · 1 status",
      excerpt: "Here is the plan",
      hasPreview: true,
      timestamp: "2026-11-24T10:00:00.000Z",
      relativeTime: formatRelative("2026-11-24T10:00:00.000Z", NOW_MS),
    });
  });

  it("uses stable fallbacks for blank fields and empty conversations", () => {
    const rows = workspaceConversationBoardRows(
      board({
        conversations: [
          row({
            project_name: "  ",
            title: "  ",
            last_message_excerpt: "  ",
            last_message_role: null,
            message_count: 0,
            counts: counts({ total: 0, by_role: [], by_status: [] }),
          }),
        ],
      }),
      NOW_MS,
    );
    expect(rows[0]).toMatchObject({
      projectName: "Unknown project",
      title: "Untitled conversation",
      roleLabel: "No messages",
      roleTone: "neutral",
      messageLabel: "0 messages",
      excerpt: "No messages yet",
      hasPreview: false,
    });
    expect(workspaceConversationBoardRows(undefined)).toEqual([]);
  });
});

describe("workspaceConversationBoardRoleBreakdown", () => {
  it("zero-fills every canonical message role in contract order", () => {
    const chips = workspaceConversationBoardRoleBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(MESSAGE_ROLES);
    expect(chips.find((chip) => chip.key === "assistant")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "user")?.count).toBe(0);
    expect(chips.find((chip) => chip.key === "user")?.tone).toBe("accent");
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceConversationBoardRoleBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspaceConversationBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceConversationBoardRows(board());
    expect(workspaceConversationBoardSummary(rows, 9)).toBe(
      "9 conversations in scope · latest: Shot planning",
    );
  });

  it("handles empty and singular cases", () => {
    expect(workspaceConversationBoardSummary([], 0)).toBe("No conversations");
    expect(
      workspaceConversationBoardSummary(workspaceConversationBoardRows(board()), 1),
    ).toBe("1 conversation in scope · latest: Shot planning");
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceConversationBoardData(board())).toBe(true);
    expect(hasWorkspaceConversationBoardData(board({ total: 3, conversations: [] }))).toBe(true);
    expect(hasWorkspaceConversationBoardData(board({ total: 0, conversations: [] }))).toBe(false);
    expect(hasWorkspaceConversationBoardData(undefined)).toBe(false);
  });

  it("offers filter- and scope-aware empty copy", () => {
    expect(workspaceConversationBoardEmptyDescription(false, false)).toContain(
      "as the workspace starts chatting",
    );
    expect(workspaceConversationBoardEmptyDescription(false, true)).toContain(
      "in this project",
    );
    expect(workspaceConversationBoardEmptyDescription(true, false)).toContain("match this role");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceConversationBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceConversationBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe(
      "bad",
    );
    expect(workspaceConversationBoardGeneratedAtLabel(undefined)).toBe("");
  });
});

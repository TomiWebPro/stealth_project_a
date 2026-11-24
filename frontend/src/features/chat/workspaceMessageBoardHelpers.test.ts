import { describe, expect, it } from "vitest";
import { MESSAGE_ROLES } from "../../lib/conversationStats";
import type {
  MessageOverviewCounts,
  WorkspaceMessageBoard,
  WorkspaceMessageRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceMessageBoardOptions,
  hasWorkspaceMessageBoardData,
  WORKSPACE_MESSAGE_BOARD_LIMITS,
  WORKSPACE_MESSAGE_BOARD_ROLE_FILTERS,
  workspaceMessageBoardCountsLabel,
  workspaceMessageBoardEmptyDescription,
  workspaceMessageBoardGeneratedAtLabel,
  workspaceMessageBoardRoleBreakdown,
  workspaceMessageBoardRoleChipLabel,
  workspaceMessageBoardRows,
  workspaceMessageBoardSummary,
} from "./workspaceMessageBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<MessageOverviewCounts> = {}): MessageOverviewCounts {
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

function row(overrides: Partial<WorkspaceMessageRow> = {}): WorkspaceMessageRow {
  return {
    message_id: "m1",
    conversation_id: "c1",
    conversation_title: "Shot planning",
    project_id: "p1",
    project_name: "A Short Film",
    role: "assistant",
    content: "  Here is the plan  ",
    status: "complete",
    position: 2,
    created_at: "2026-11-24T10:00:00.000Z",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceMessageBoard> = {}): WorkspaceMessageBoard {
  return {
    messages: [row()],
    total: 1,
    by_role: [
      { role: "system", count: 0 },
      { role: "user", count: 0 },
      { role: "assistant", count: 1 },
      { role: "tool", count: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceMessageBoardOptions", () => {
  it("uses the unfiltered default page size", () => {
    expect(buildWorkspaceMessageBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes role, project and page size through to the hook", () => {
    expect(buildWorkspaceMessageBoardOptions("user", "p1", 50)).toEqual({
      role: "user",
      projectId: "p1",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical role chips", () => {
    expect(WORKSPACE_MESSAGE_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_MESSAGE_BOARD_ROLE_FILTERS).toEqual([undefined, ...MESSAGE_ROLES]);
  });
});

describe("workspaceMessageBoardRoleChipLabel", () => {
  it("labels canonical roles and the unfiltered All chip", () => {
    expect(workspaceMessageBoardRoleChipLabel(undefined)).toBe("All");
    expect(workspaceMessageBoardRoleChipLabel("assistant")).toBe("Assistant");
    expect(workspaceMessageBoardRoleChipLabel("tool")).toBe("Tool");
  });
});

describe("workspaceMessageBoardCountsLabel", () => {
  it("summarizes non-empty canonical overview buckets", () => {
    expect(workspaceMessageBoardCountsLabel(row())).toBe("3 messages · 2 roles · 1 status");
  });

  it("zero-fills a missing row and ignores empty buckets", () => {
    expect(workspaceMessageBoardCountsLabel(undefined)).toBe("0 messages · 0 roles · 0 statuses");
    expect(
      workspaceMessageBoardCountsLabel(row({ counts: counts({ by_role: [], by_status: [] }) })),
    ).toBe("3 messages · 0 roles · 0 statuses");
  });

  it("singularizes a single message and pluralizes multiple roles", () => {
    expect(
      workspaceMessageBoardCountsLabel(
        row({
          counts: counts({
            total: 1,
            by_role: [{ role: "user", count: 1 }],
            by_status: [{ status: "pending", count: 1 }],
          }),
        }),
      ),
    ).toBe("1 message · 1 role · 1 status");
  });
});

describe("workspaceMessageBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceMessageBoardRows(
      board({
        messages: [row(), row({ message_id: "m2", conversation_title: "Second thread" })],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["m1", "m2"]);
    expect(rows[0]).toMatchObject({
      messageId: "m1",
      conversationId: "c1",
      projectId: "p1",
      projectName: "A Short Film",
      conversationTitle: "Shot planning",
      roleLabel: "Assistant",
      statusLabel: "Complete",
      positionLabel: "#2",
      excerpt: "Here is the plan",
      hasPreview: true,
      countsLabel: "3 messages · 2 roles · 1 status",
      hasAttachments: false,
      hasOperation: false,
      timestamp: "2026-11-24T10:00:00.000Z",
    });
  });

  it("normalizes whitespace and truncates long content without mutating the raw row", () => {
    const raw = row({ content: `  ${"word ".repeat(60)} ` });
    const [mapped] = workspaceMessageBoardRows(board({ messages: [raw] }), NOW_MS);
    expect(mapped?.hasPreview).toBe(true);
    expect(mapped?.excerpt.endsWith("…")).toBe(true);
    expect(mapped?.excerpt.length).toBeLessThanOrEqual(140);
    expect(raw.content.startsWith("  ")).toBe(true);
  });

  it("renders an explicit no-content preview for blank messages", () => {
    const [mapped] = workspaceMessageBoardRows(
      board({ messages: [row({ content: "   \n\t " })] }),
      NOW_MS,
    );
    expect(mapped).toMatchObject({ excerpt: "No content", hasPreview: false });
  });

  it("surfaces attachments and operation labels only when present", () => {
    const [mapped] = workspaceMessageBoardRows(
      board({
        messages: [
          row({
            attachments: [{ asset_id: "a1" }, { asset_id: "a2", role: "reference" }],
            operation_id: "image-to-video",
          }),
        ],
      }),
      NOW_MS,
    );
    expect(mapped).toMatchObject({
      hasAttachments: true,
      attachmentLabel: "2 attachments",
      hasOperation: true,
    });
    expect(mapped?.operationLabel).not.toBe("No operation");
  });

  it("uses explicit fallbacks for missing identity and context", () => {
    const [mapped] = workspaceMessageBoardRows(
      board({
        messages: [
          row({
            project_name: "  ",
            conversation_title: " ",
            content: "",
            status: "streaming",
            position: 0,
          }),
        ],
      }),
      NOW_MS,
    );
    expect(mapped).toMatchObject({
      projectName: "Unknown project",
      conversationTitle: "Untitled conversation",
      positionLabel: "—",
      excerpt: "No content",
      statusLabel: "Streaming",
    });
    expect(mapped?.relativeTime).toBe(formatRelative("2026-11-24T10:00:00.000Z", NOW_MS));
  });

  it("skips rows missing a message or conversation id", () => {
    const rows = workspaceMessageBoardRows(
      board({
        messages: [
          row({ message_id: "" }),
          row({ conversation_id: "" }),
          row({ message_id: "m3", conversation_id: "c3" }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["m3"]);
  });

  it("returns no rows for an undefined board or an empty page", () => {
    expect(workspaceMessageBoardRows(undefined, NOW_MS)).toEqual([]);
    expect(workspaceMessageBoardRows(board({ messages: [] }), NOW_MS)).toEqual([]);
  });
});

describe("workspaceMessageBoardRoleBreakdown", () => {
  it("zero-fills the canonical role order from a partial payload", () => {
    expect(workspaceMessageBoardRoleBreakdown(board())).toEqual([
      { key: "system", label: "System", count: 0, tone: "neutral" },
      { key: "user", label: "User", count: 0, tone: "accent" },
      { key: "assistant", label: "Assistant", count: 1, tone: "info" },
      { key: "tool", label: "Tool", count: 0, tone: "warning" },
    ]);
  });

  it("is entirely zero-filled when the payload is missing", () => {
    expect(workspaceMessageBoardRoleBreakdown().map((chip) => chip.count)).toEqual([0, 0, 0, 0]);
  });
});

describe("workspaceMessageBoardSummary", () => {
  it("uses the visible rows and the untruncated scope total", () => {
    const rows = workspaceMessageBoardRows(board({ total: 42 }), NOW_MS);
    expect(workspaceMessageBoardSummary(rows, 42)).toBe(
      "42 messages in scope · latest: Shot planning",
    );
  });

  it("falls back to the page size and reports empty scopes", () => {
    const rows = workspaceMessageBoardRows(board(), NOW_MS);
    expect(workspaceMessageBoardSummary(rows)).toBe("1 message in scope · latest: Shot planning");
    expect(workspaceMessageBoardSummary([], 0)).toBe("No messages");
  });
});

describe("hasWorkspaceMessageBoardData", () => {
  it("trusts the whole-scope total even for an empty page", () => {
    expect(hasWorkspaceMessageBoardData(board({ total: 3, messages: [] }))).toBe(true);
  });

  it("detects a populated page with an untrustworthy total", () => {
    expect(hasWorkspaceMessageBoardData(board({ total: 0 }))).toBe(true);
  });

  it("rejects empty, zero-filled and missing payloads", () => {
    expect(hasWorkspaceMessageBoardData(board({ total: 0, messages: [] }))).toBe(false);
    expect(hasWorkspaceMessageBoardData(undefined)).toBe(false);
  });
});

describe("workspaceMessageBoardEmptyDescription", () => {
  it("is filter- and scope-aware", () => {
    expect(workspaceMessageBoardEmptyDescription(true, false)).toContain("role filter");
    expect(workspaceMessageBoardEmptyDescription(false, true)).toContain("this project");
    expect(workspaceMessageBoardEmptyDescription(false, false)).toContain("workspaces chat");
  });
});

describe("workspaceMessageBoardGeneratedAtLabel", () => {
  it("formats the board generation time and tolerates a missing one", () => {
    expect(workspaceMessageBoardGeneratedAtLabel(board(), NOW_MS)).toBe(formatRelative(NOW, NOW_MS));
    expect(workspaceMessageBoardGeneratedAtLabel(board({ generated_at: "" }), NOW_MS)).toBe("");
    expect(workspaceMessageBoardGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});

import { describe, expect, it } from "vitest";
import type { MessageFeed, MessageFeedItem } from "../../lib/types";
import {
  buildMessageFeedOptions,
  messageFeedAttachmentLabel,
  messageFeedEmptyDescription,
  messageFeedGeneratedAtLabel,
  messageFeedOperationLabel,
  messageFeedRoleChipLabel,
  messageFeedRoleLabel,
  messageFeedRoleTone,
  messageFeedRows,
  messageFeedStatusLabel,
  messageFeedStatusTone,
  messageFeedSummary,
  MESSAGE_FEED_LIMITS,
  MESSAGE_FEED_ROLE_FILTERS,
} from "./messageFeedHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const items: MessageFeedItem[] = [
  {
    message_id: "m1",
    conversation_id: "c1",
    conversation_title: "Kickoff",
    project_id: "p1",
    project_name: "Short film",
    role: "user",
    status: "complete",
    content_preview: "  Let us start the shot  ",
    attachment_count: 2,
    operation_id: "image-to-video",
    created_at: "2026-01-01T00:50:00Z",
  },
  {
    message_id: "m2",
    conversation_id: "c2",
    conversation_title: "Notes",
    project_id: "p2",
    project_name: "Trailer",
    role: "assistant",
    status: "streaming",
    content_preview: "",
    attachment_count: 0,
    operation_id: null,
    created_at: "2026-01-01T00:40:00Z",
  },
  {
    message_id: "m3",
    conversation_id: "c1",
    conversation_title: "Kickoff",
    project_id: "",
    project_name: "",
    role: "tool",
    status: "error",
    content_preview: "failed",
    attachment_count: 0,
    created_at: "bad-date",
  },
];

const feed: MessageFeed = {
  items,
  total: 9,
  generated_at: "2026-01-01T00:59:30Z",
};

describe("buildMessageFeedOptions", () => {
  it("omits every optional scope when unscoped", () => {
    expect(buildMessageFeedOptions(undefined, undefined, undefined, 25)).toEqual({ limit: 25 });
  });

  it("includes the project, conversation and role scopes when provided", () => {
    expect(buildMessageFeedOptions("p1", "c1", "assistant", 10)).toEqual({
      projectId: "p1",
      conversationId: "c1",
      role: "assistant",
      limit: 10,
    });
  });
});

describe("page-size and role filter constants", () => {
  it("offers three page sizes", () => {
    expect(MESSAGE_FEED_LIMITS).toEqual([10, 25, 50]);
  });

  it("offers an unfiltered chip followed by all canonical roles", () => {
    expect(MESSAGE_FEED_ROLE_FILTERS).toEqual([undefined, "user", "assistant", "system", "tool"]);
  });
});

describe("role and status display helpers", () => {
  it("derives capitalized role labels and stable tones", () => {
    expect(messageFeedRoleLabel("user")).toBe("User");
    expect(messageFeedRoleLabel("assistant")).toBe("Assistant");
    expect(messageFeedRoleTone("user")).toBe("accent");
    expect(messageFeedRoleTone("assistant")).toBe("info");
    expect(messageFeedRoleTone("system")).toBe("neutral");
    expect(messageFeedRoleTone("tool")).toBe("warning");
  });

  it("derives capitalized status labels and stable tones", () => {
    expect(messageFeedStatusLabel("complete")).toBe("Complete");
    expect(messageFeedStatusLabel("streaming")).toBe("Streaming");
    expect(messageFeedStatusTone("complete")).toBe("success");
    expect(messageFeedStatusTone("streaming")).toBe("info");
    expect(messageFeedStatusTone("pending")).toBe("warning");
    expect(messageFeedStatusTone("error")).toBe("danger");
  });

  it("labels the unfiltered role chip as All", () => {
    expect(messageFeedRoleChipLabel(undefined)).toBe("All");
    expect(messageFeedRoleChipLabel("tool")).toBe("Tool");
  });
});

describe("count and operation labels", () => {
  it("pluralizes attachment counts", () => {
    expect(messageFeedAttachmentLabel(0)).toBe("0 attachments");
    expect(messageFeedAttachmentLabel(1)).toBe("1 attachment");
    expect(messageFeedAttachmentLabel(3)).toBe("3 attachments");
    expect(messageFeedAttachmentLabel(Number.NaN)).toBe("0 attachments");
  });

  it("prettifies operation ids and falls back when absent", () => {
    expect(messageFeedOperationLabel("image-to-video")).toBe("Image To Video");
    expect(messageFeedOperationLabel(null)).toBe("No operation");
    expect(messageFeedOperationLabel(undefined)).toBe("No operation");
  });
});

describe("messageFeedRows", () => {
  it("maps canonical messages to render-ready rows in wire order", () => {
    const rows = messageFeedRows(feed, NOW);
    expect(rows.map((row) => row.id)).toEqual(["m1", "m2", "m3"]);
    expect(rows[0]).toMatchObject({
      messageId: "m1",
      conversationId: "c1",
      projectId: "p1",
      conversationTitle: "Kickoff",
      projectName: "Short film",
      roleLabel: "User",
      roleTone: "accent",
      statusLabel: "Complete",
      statusTone: "success",
      preview: "Let us start the shot",
      hasPreview: true,
      attachmentCount: 2,
      attachmentLabel: "2 attachments",
      hasAttachments: true,
      operationLabel: "Image To Video",
      relativeTime: "10 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      preview: "No content",
      hasPreview: false,
      hasAttachments: false,
      operationLabel: "No operation",
      relativeTime: "20 minutes ago",
    });
    expect(rows[2]).toMatchObject({
      conversationTitle: "Kickoff",
      projectName: "Unknown project",
      statusTone: "danger",
      timestamp: "bad-date",
      relativeTime: "bad-date",
    });
  });

  it("returns no rows for an absent, empty or item-less feed", () => {
    expect(messageFeedRows(undefined, NOW)).toEqual([]);
    expect(messageFeedRows({ items: [], total: 0, generated_at: "" }, NOW)).toEqual([]);
    expect(messageFeedRows({ total: 0, generated_at: "" }, NOW)).toEqual([]);
  });

  it("skips items missing a message or conversation identity", () => {
    const base = items[0]!;
    const rows = messageFeedRows(
      {
        items: [
          { ...base, message_id: "" },
          { ...base, conversation_id: "" },
          base,
        ] as MessageFeedItem[],
        total: 3,
        generated_at: "",
      },
      NOW,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.messageId).toBe("m1");
  });
});

describe("messageFeedSummary", () => {
  it("derives a summary from rows and the untruncated total", () => {
    expect(messageFeedSummary(messageFeedRows(feed, NOW), feed.total)).toBe(
      "9 messages · latest: Kickoff",
    );
    expect(messageFeedSummary(messageFeedRows(feed, NOW).slice(0, 1))).toBe(
      "1 message · latest: Kickoff",
    );
  });

  it("reports no messages for an empty feed", () => {
    expect(messageFeedSummary([])).toBe("No messages");
    expect(messageFeedSummary([], 9)).toBe("No messages");
  });
});

describe("messageFeedGeneratedAtLabel", () => {
  it("formats the generated-at timestamp or returns an empty label", () => {
    expect(messageFeedGeneratedAtLabel(feed, NOW)).toBe("30 seconds ago");
    expect(messageFeedGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(messageFeedGeneratedAtLabel({ total: 0, generated_at: "" }, NOW)).toBe("");
  });
});

describe("messageFeedEmptyDescription", () => {
  it("returns scope-aware copy", () => {
    expect(messageFeedEmptyDescription(true, false, false)).toContain("this conversation");
    expect(messageFeedEmptyDescription(false, true, false)).toContain("this project");
    expect(messageFeedEmptyDescription(false, false, true)).toContain("this role");
    expect(messageFeedEmptyDescription(false, false, false)).not.toContain("this project");
  });
});

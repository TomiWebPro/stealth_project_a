import { describe, expect, it } from "vitest";
import { EXTENSION_STATUSES, EXTENSION_TYPES } from "../../lib/extensionStats";
import { DEFAULT_WORKSPACE_EXTENSIONS_BOARD_LIMIT } from "../../lib/workspaceExtensions";
import type {
  ExtensionOverviewCounts,
  WorkspaceExtensionBoard,
  WorkspaceExtensionRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceExtensionBoardOptions,
  hasWorkspaceExtensionBoardData,
  WORKSPACE_EXTENSION_BOARD_LIMITS,
  WORKSPACE_EXTENSION_BOARD_STATUS_FILTERS,
  WORKSPACE_EXTENSION_BOARD_TYPE_FILTERS,
  workspaceExtensionBoardCountsLabel,
  workspaceExtensionBoardEmptyDescription,
  workspaceExtensionBoardGeneratedAtLabel,
  workspaceExtensionBoardRows,
  workspaceExtensionBoardStatusBreakdown,
  workspaceExtensionBoardStatusChipLabel,
  workspaceExtensionBoardSummary,
  workspaceExtensionBoardTypeBreakdown,
  workspaceExtensionBoardTypeChipLabel,
  workspaceExtensionBoardVersionLabel,
} from "./workspaceExtensionBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<ExtensionOverviewCounts> = {}): ExtensionOverviewCounts {
  return {
    permissions: 5,
    capabilities: 3,
    provider_ids: 2,
    ui_contributions: 1,
    dependencies: 0,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceExtensionRow> = {}): WorkspaceExtensionRow {
  return {
    extension_id: "ext-1",
    manifest_id: "studio.capture",
    name: "Capture Connector",
    version: "1.2.0",
    publisher: "Studio",
    type: "capability",
    status: "enabled",
    signed: true,
    verified: true,
    installed_at: "2026-11-24T10:00:00.000Z",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceExtensionBoard> = {}): WorkspaceExtensionBoard {
  return {
    extensions: [row()],
    total: 1,
    by_status: [
      { status: "enabled", count: 1 },
      { status: "disabled", count: 0 },
    ],
    by_type: [
      { type: "capability", count: 1 },
      { type: "ui", count: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceExtensionBoardOptions", () => {
  it("uses the unfiltered default page size from the transport contract", () => {
    expect(buildWorkspaceExtensionBoardOptions()).toEqual({
      limit: DEFAULT_WORKSPACE_EXTENSIONS_BOARD_LIMIT,
    });
  });

  it("passes type, status and page size through to the hook", () => {
    expect(buildWorkspaceExtensionBoardOptions("ui", "disabled", 50)).toEqual({
      type: "ui",
      status: "disabled",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical filter chips", () => {
    expect(WORKSPACE_EXTENSION_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_EXTENSION_BOARD_TYPE_FILTERS).toEqual([undefined, ...EXTENSION_TYPES]);
    expect(WORKSPACE_EXTENSION_BOARD_STATUS_FILTERS).toEqual([undefined, ...EXTENSION_STATUSES]);
  });
});

describe("filter chip labels", () => {
  it("labels canonical types/statuses and the unfiltered All chip", () => {
    expect(workspaceExtensionBoardTypeChipLabel(undefined)).toBe("All");
    expect(workspaceExtensionBoardTypeChipLabel("ui")).toBe("UI");
    expect(workspaceExtensionBoardStatusChipLabel(undefined)).toBe("All");
    expect(workspaceExtensionBoardStatusChipLabel("update_available")).toBe("Update Available");
  });
});

describe("workspaceExtensionBoardVersionLabel", () => {
  it("prefixes a version and falls back safely for a blank one", () => {
    expect(workspaceExtensionBoardVersionLabel("1.2.0")).toBe("v1.2.0");
    expect(workspaceExtensionBoardVersionLabel(undefined)).toBe("—");
    expect(workspaceExtensionBoardVersionLabel("  ")).toBe("—");
  });
});

describe("workspaceExtensionBoardCountsLabel", () => {
  it("joins the canonical overview declaration counts with humanized nouns", () => {
    expect(workspaceExtensionBoardCountsLabel(counts())).toBe(
      "5 permissions · 3 capabilities · 2 providers · 1 UI contribution · 0 dependencies",
    );
  });

  it("zero-fills a missing counts block", () => {
    expect(workspaceExtensionBoardCountsLabel(undefined)).toBe(
      "0 permissions · 0 capabilities · 0 providers · 0 UI contributions · 0 dependencies",
    );
  });
});

describe("workspaceExtensionBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceExtensionBoardRows(
      board({ extensions: [row(), row({ extension_id: "ext-2", name: "Render Bridge", type: "ui" })] }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["ext-1", "ext-2"]);
    expect(rows[0]).toMatchObject({
      extensionId: "ext-1",
      manifestId: "studio.capture",
      name: "Capture Connector",
      versionLabel: "v1.2.0",
      publisher: "Studio",
      type: "capability",
      typeLabel: "Capability",
      status: "enabled",
      statusLabel: "Enabled",
      statusTone: "success",
      trustLabel: "signed · verified",
      trustTone: "success",
      countsLabel: "5 permissions · 3 capabilities · 2 providers · 1 UI contribution · 0 dependencies",
      timestamp: "2026-11-24T10:00:00.000Z",
      relativeTime: formatRelative("2026-11-24T10:00:00.000Z", NOW_MS),
    });
  });

  it("surfaces an unverified trust badge and stable fallbacks for blank names", () => {
    const rows = workspaceExtensionBoardRows(
      board({ extensions: [row({ name: "  ", manifest_id: "  ", signed: false })] }),
      NOW_MS,
    );
    expect(rows[0]?.name).toBe("ext-1");
    expect(rows[0]?.trustLabel).toBe("unverified");
    expect(rows[0]?.trustTone).toBe("warning");
  });

  it("returns no rows for an undefined board", () => {
    expect(workspaceExtensionBoardRows(undefined)).toEqual([]);
  });
});

describe("workspaceExtensionBoardStatusBreakdown", () => {
  it("zero-fills every canonical status in contract order", () => {
    const chips = workspaceExtensionBoardStatusBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(EXTENSION_STATUSES);
    expect(chips.find((chip) => chip.key === "enabled")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "disabled")?.count).toBe(0);
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceExtensionBoardStatusBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspaceExtensionBoardTypeBreakdown", () => {
  it("zero-fills every canonical type in contract order", () => {
    const chips = workspaceExtensionBoardTypeBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(EXTENSION_TYPES);
    expect(chips.find((chip) => chip.key === "capability")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "ui")?.count).toBe(0);
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceExtensionBoardTypeBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspaceExtensionBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceExtensionBoardRows(board());
    expect(workspaceExtensionBoardSummary(rows, 9)).toBe(
      "9 extensions in scope · latest: Capture Connector",
    );
  });

  it("handles empty and singular cases", () => {
    expect(workspaceExtensionBoardSummary([], 0)).toBe("No installed extensions");
    expect(workspaceExtensionBoardSummary(workspaceExtensionBoardRows(board()), 1)).toBe(
      "1 extension in scope · latest: Capture Connector",
    );
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceExtensionBoardData(board())).toBe(true);
    expect(hasWorkspaceExtensionBoardData(board({ total: 3, extensions: [] }))).toBe(true);
    expect(hasWorkspaceExtensionBoardData(board({ total: 0, extensions: [] }))).toBe(false);
    expect(hasWorkspaceExtensionBoardData(undefined)).toBe(false);
  });

  it("offers filter-aware empty copy", () => {
    expect(workspaceExtensionBoardEmptyDescription(false, false)).toContain("appear here");
    expect(workspaceExtensionBoardEmptyDescription(true, false)).toContain("match these filters");
    expect(workspaceExtensionBoardEmptyDescription(false, true)).toContain("match these filters");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceExtensionBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceExtensionBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceExtensionBoardGeneratedAtLabel(undefined)).toBe("");
  });
});

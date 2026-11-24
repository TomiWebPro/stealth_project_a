import { describe, expect, it } from "vitest";
import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "../../lib/providerStats";
import { DEFAULT_WORKSPACE_PROVIDERS_BOARD_LIMIT } from "../../lib/workspaceProviders";
import type {
  ProviderOverviewCounts,
  WorkspaceProviderBoard,
  WorkspaceProviderRow,
} from "../../lib/types";
import {
  buildWorkspaceProviderBoardOptions,
  hasWorkspaceProviderBoardData,
  WORKSPACE_PROVIDER_BOARD_LIMITS,
  WORKSPACE_PROVIDER_BOARD_LOCATION_FILTERS,
  WORKSPACE_PROVIDER_BOARD_STATUS_FILTERS,
  workspaceProviderBoardCountsLabel,
  workspaceProviderBoardEmptyDescription,
  workspaceProviderBoardGeneratedAtLabel,
  workspaceProviderBoardLocationBreakdown,
  workspaceProviderBoardLocationChipLabel,
  workspaceProviderBoardRows,
  workspaceProviderBoardStatusBreakdown,
  workspaceProviderBoardStatusChipLabel,
  workspaceProviderBoardSummary,
} from "./workspaceProviderBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<ProviderOverviewCounts> = {}): ProviderOverviewCounts {
  return {
    capabilities: 5,
    advertised_operations: 3,
    catalog_operations: 2,
    schema_versions: 1,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceProviderRow> = {}): WorkspaceProviderRow {
  return {
    provider_id: "local-comfyui",
    name: "Local ComfyUI",
    location: "local",
    status: "available",
    operation_ids: ["text-to-image", "image-to-video"],
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceProviderBoard> = {}): WorkspaceProviderBoard {
  return {
    providers: [row()],
    total: 1,
    by_status: [
      { status: "available", count: 1 },
      { status: "degraded", count: 0 },
    ],
    by_location: [
      { location: "local", count: 1 },
      { location: "cloud", count: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceProviderBoardOptions", () => {
  it("uses the unfiltered default page size from the transport contract", () => {
    expect(buildWorkspaceProviderBoardOptions()).toEqual({
      limit: DEFAULT_WORKSPACE_PROVIDERS_BOARD_LIMIT,
    });
  });

  it("passes location, status and page size through to the hook", () => {
    expect(buildWorkspaceProviderBoardOptions("cloud", "degraded", 50)).toEqual({
      location: "cloud",
      status: "degraded",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical filter chips", () => {
    expect(WORKSPACE_PROVIDER_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_PROVIDER_BOARD_LOCATION_FILTERS).toEqual([undefined, ...PROVIDER_LOCATIONS]);
    expect(WORKSPACE_PROVIDER_BOARD_STATUS_FILTERS).toEqual([undefined, ...PROVIDER_STATUSES]);
  });
});

describe("filter chip labels", () => {
  it("labels canonical locations/statuses and the unfiltered All chip", () => {
    expect(workspaceProviderBoardLocationChipLabel(undefined)).toBe("All");
    expect(workspaceProviderBoardLocationChipLabel("local")).toBe("Local");
    expect(workspaceProviderBoardStatusChipLabel(undefined)).toBe("All");
    expect(workspaceProviderBoardStatusChipLabel("degraded")).toBe("Degraded");
  });
});

describe("workspaceProviderBoardCountsLabel", () => {
  it("joins the canonical overview coverage counts with humanized nouns", () => {
    expect(workspaceProviderBoardCountsLabel(counts())).toBe(
      "5 capabilities · 3 advertised ops · 2 catalog ops · 1 schema version",
    );
  });

  it("zero-fills a missing counts block with correct plurals", () => {
    expect(workspaceProviderBoardCountsLabel(undefined)).toBe(
      "0 capabilities · 0 advertised ops · 0 catalog ops · 0 schema versions",
    );
  });
});

describe("workspaceProviderBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceProviderBoardRows(
      board({
        providers: [
          row(),
          row({ provider_id: "cloud-render", name: "Cloud Render", location: "cloud", status: "degraded" }),
        ],
      }),
    );
    expect(rows.map((item) => item.id)).toEqual(["local-comfyui", "cloud-render"]);
    expect(rows[0]).toMatchObject({
      providerId: "local-comfyui",
      name: "Local ComfyUI",
      location: "local",
      locationLabel: "Local",
      status: "available",
      statusLabel: "Available",
      statusTone: "success",
      operationIds: ["text-to-image", "image-to-video"],
      operationCount: 2,
      operationBadgeLabel: "2 ops",
      operationPreview: "Text To Image, Image To Video",
      countsLabel: "5 capabilities · 3 advertised ops · 2 catalog ops · 1 schema version",
    });
    expect(rows[1]).toMatchObject({
      locationLabel: "Cloud",
      statusLabel: "Degraded",
      statusTone: "warning",
    });
  });

  it("surfaces a stable provider-id fallback for a blank name", () => {
    const rows = workspaceProviderBoardRows(board({ providers: [row({ name: "  " })] }));
    expect(rows[0]?.name).toBe("local-comfyui");
  });

  it("handles missing operation ids defensively", () => {
    const rows = workspaceProviderBoardRows(board({ providers: [row({ operation_ids: undefined })] }));
    expect(rows[0]?.operationIds).toEqual([]);
    expect(rows[0]?.operationCount).toBe(0);
    expect(rows[0]?.operationBadgeLabel).toBe("0 ops");
    expect(rows[0]?.operationPreview).toBe("No advertised operations");
  });

  it("returns no rows for an undefined board", () => {
    expect(workspaceProviderBoardRows(undefined)).toEqual([]);
  });
});

describe("workspaceProviderBoardStatusBreakdown", () => {
  it("zero-fills every canonical status in contract order", () => {
    const chips = workspaceProviderBoardStatusBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(PROVIDER_STATUSES);
    expect(chips.find((chip) => chip.key === "available")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "degraded")?.count).toBe(0);
    expect(chips.find((chip) => chip.key === "unavailable")?.count).toBe(0);
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceProviderBoardStatusBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspaceProviderBoardLocationBreakdown", () => {
  it("zero-fills every canonical location in contract order", () => {
    const chips = workspaceProviderBoardLocationBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(PROVIDER_LOCATIONS);
    expect(chips.find((chip) => chip.key === "local")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "cloud")?.count).toBe(0);
    expect(chips.find((chip) => chip.key === "studio")?.count).toBe(0);
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceProviderBoardLocationBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspaceProviderBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceProviderBoardRows(board());
    expect(workspaceProviderBoardSummary(rows, 9)).toBe(
      "9 providers in scope · first: Local ComfyUI",
    );
  });

  it("handles empty and singular cases", () => {
    expect(workspaceProviderBoardSummary([], 0)).toBe("No providers on the board");
    expect(workspaceProviderBoardSummary(workspaceProviderBoardRows(board()), 1)).toBe(
      "1 provider in scope · first: Local ComfyUI",
    );
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceProviderBoardData(board())).toBe(true);
    expect(hasWorkspaceProviderBoardData(board({ total: 3, providers: [] }))).toBe(true);
    expect(hasWorkspaceProviderBoardData(board({ total: 0, providers: [] }))).toBe(false);
    expect(hasWorkspaceProviderBoardData(undefined)).toBe(false);
  });

  it("offers filter-aware empty copy", () => {
    expect(workspaceProviderBoardEmptyDescription(false, false)).toContain("appear here");
    expect(workspaceProviderBoardEmptyDescription(true, false)).toContain("match these filters");
    expect(workspaceProviderBoardEmptyDescription(false, true)).toContain("match these filters");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceProviderBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceProviderBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceProviderBoardGeneratedAtLabel(undefined)).toBe("");
  });
});

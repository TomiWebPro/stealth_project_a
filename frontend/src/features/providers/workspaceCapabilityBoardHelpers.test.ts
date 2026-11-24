import { describe, expect, it } from "vitest";
import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "../../lib/providerStats";
import { DEFAULT_WORKSPACE_CAPABILITY_BOARD_LIMIT } from "../../lib/workspaceCapabilities";
import type {
  WorkspaceCapabilityBoard,
  WorkspaceCapabilityRow,
} from "../../lib/workspaceCapabilities";
import type { CapabilityOverviewCounts } from "../../lib/types";
import {
  buildWorkspaceCapabilityBoardOptions,
  hasWorkspaceCapabilityBoardData,
  WORKSPACE_CAPABILITY_BOARD_LIMITS,
  WORKSPACE_CAPABILITY_BOARD_LOCATION_FILTERS,
  WORKSPACE_CAPABILITY_BOARD_STATUS_FILTERS,
  workspaceCapabilityBoardCountsLabel,
  workspaceCapabilityBoardEmptyDescription,
  workspaceCapabilityBoardGeneratedAtLabel,
  workspaceCapabilityBoardLocationBreakdown,
  workspaceCapabilityBoardLocationChipLabel,
  workspaceCapabilityBoardProviderIds,
  workspaceCapabilityBoardProviderPreview,
  workspaceCapabilityBoardRows,
  workspaceCapabilityBoardStatusBreakdown,
  workspaceCapabilityBoardStatusChipLabel,
  workspaceCapabilityBoardSummary,
} from "./workspaceCapabilityBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<CapabilityOverviewCounts> = {}): CapabilityOverviewCounts {
  return {
    total_providers: 3,
    available: 2,
    degraded: 1,
    unavailable: 0,
    locations: 2,
    schema_versions: 1,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceCapabilityRow> = {}): WorkspaceCapabilityRow {
  return {
    operation_id: "text-to-image",
    in_catalog: true,
    catalog_title: "Text to image",
    catalog_version: "v2",
    provider_ids: ["local-comfyui", "studio-video"],
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceCapabilityBoard> = {}): WorkspaceCapabilityBoard {
  return {
    capabilities: [row()],
    total: 1,
    by_status: [
      { status: "available", count: 3 },
      { status: "degraded", count: 1 },
    ],
    by_location: [
      { location: "local", count: 2 },
      { location: "cloud", count: 1 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("workspace capability board options and filters", () => {
  it("uses the canonical default limit when no options are set", () => {
    expect(buildWorkspaceCapabilityBoardOptions()).toEqual({
      limit: DEFAULT_WORKSPACE_CAPABILITY_BOARD_LIMIT,
    });
  });

  it("forwards only active filters plus the page size", () => {
    expect(buildWorkspaceCapabilityBoardOptions("cloud", "degraded", 50)).toEqual({
      location: "cloud",
      status: "degraded",
      limit: 50,
    });
    expect(buildWorkspaceCapabilityBoardOptions(undefined, "available", 10)).toEqual({
      status: "available",
      limit: 10,
    });
  });

  it("offers all canonical chips, starting with an unfiltered All chip", () => {
    expect(WORKSPACE_CAPABILITY_BOARD_LIMITS).toEqual([10, 20, 50]);
    expect(WORKSPACE_CAPABILITY_BOARD_LOCATION_FILTERS).toEqual([undefined, ...PROVIDER_LOCATIONS]);
    expect(WORKSPACE_CAPABILITY_BOARD_STATUS_FILTERS).toEqual([undefined, ...PROVIDER_STATUSES]);
    expect(workspaceCapabilityBoardLocationChipLabel(undefined)).toBe("All");
    expect(workspaceCapabilityBoardStatusChipLabel(undefined)).toBe("All");
    expect(workspaceCapabilityBoardLocationChipLabel("cloud")).toBe("Cloud");
    expect(workspaceCapabilityBoardStatusChipLabel("degraded")).toBe("Degraded");
  });
});

describe("workspace capability board counts and provider labels", () => {
  it("renders canonical overview counts with safe pluralization", () => {
    expect(workspaceCapabilityBoardCountsLabel(counts())).toBe(
      "3 providers · 2 available · 1 degraded · 0 unavailable · 2 locations · 1 schema version",
    );
    expect(workspaceCapabilityBoardCountsLabel()).toBe(
      "0 providers · 0 available · 0 degraded · 0 unavailable · 0 locations · 0 schema versions",
    );
  });

  it("deduplicates, trims and sorts provider ids", () => {
    expect(workspaceCapabilityBoardProviderIds(["b", "a", "b", "", "  ", 3 as unknown as string])).toEqual([
      "a",
      "b",
    ]);
    expect(workspaceCapabilityBoardProviderIds()).toEqual([]);
  });

  it("previews at most three providers with an overflow hint", () => {
    expect(workspaceCapabilityBoardProviderPreview()).toBe("Unadvertised");
    expect(workspaceCapabilityBoardProviderPreview(["z", "a"])).toBe("a, z");
    expect(workspaceCapabilityBoardProviderPreview(["d", "c", "b", "a"])).toBe(
      "a, b, c +1 more",
    );
  });
});

describe("workspaceCapabilityBoardRows", () => {
  it("returns no rows for a missing or empty board", () => {
    expect(workspaceCapabilityBoardRows()).toEqual([]);
    expect(workspaceCapabilityBoardRows(board({ capabilities: [] }))).toEqual([]);
  });

  it("maps the canonical page into render-ready rows preserving wire order", () => {
    const rows = workspaceCapabilityBoardRows(
      board({
        capabilities: [
          row(),
          row({ operation_id: "image-to-video", catalog_title: null, catalog_version: null, in_catalog: false, provider_ids: [], counts: counts({ total_providers: 1, available: 1, degraded: 0, locations: 0, schema_versions: 0 }) }),
        ],
      }),
    );
    expect(rows.map((item) => item.operationId)).toEqual(["text-to-image", "image-to-video"]);
    expect(rows[0]).toMatchObject({
      id: "text-to-image",
      title: "Text to image",
      version: "v2",
      catalogBadge: "In catalog",
      catalogTone: "info",
      providerBadge: "2 providers",
      providerPreview: "local-comfyui, studio-video",
      countsLabel: "3 providers · 2 available · 1 degraded · 0 unavailable · 2 locations · 1 schema version",
    });
    expect(rows[1]).toMatchObject({
      title: "Image to video",
      version: "—",
      catalogBadge: "Provider-only",
      catalogTone: "warning",
      providerBadge: "0 providers",
      providerPreview: "Unadvertised",
      countsLabel: "1 provider · 1 available · 0 degraded · 0 unavailable · 0 locations · 0 schema versions",
    });
  });

  it("skips malformed ids, collapses duplicates and zero-fills malformed counts", () => {
    const rows = workspaceCapabilityBoardRows(
      board({
        capabilities: [
          row({ operation_id: "", counts: undefined }),
          row(),
          row({ catalog_title: "Duplicate" }),
          row({ operation_id: "broken-counts", counts: { available: -5 } as CapabilityOverviewCounts }),
        ],
      }),
    );
    expect(rows.map((item) => item.operationId)).toEqual(["text-to-image", "broken-counts"]);
    expect(rows[1]?.countFields).toEqual({
      total_providers: 0,
      available: 0,
      degraded: 0,
      unavailable: 0,
      locations: 0,
      schema_versions: 0,
    });
  });
});

describe("workspace capability board breakdowns", () => {
  it("zero-fills every canonical status and location and reuses canonical labels", () => {
    const statuses = workspaceCapabilityBoardStatusBreakdown(board());
    expect(statuses.map((chip) => chip.key)).toEqual(PROVIDER_STATUSES);
    expect(statuses.find((chip) => chip.key === "available")).toMatchObject({
      label: "Available",
      count: 3,
      tone: "success",
    });
    expect(statuses.find((chip) => chip.key === "unavailable")?.count).toBe(0);

    const locations = workspaceCapabilityBoardLocationBreakdown(board());
    expect(locations.map((chip) => chip.key)).toEqual(PROVIDER_LOCATIONS);
    expect(locations.find((chip) => chip.key === "local")).toMatchObject({
      label: "Local",
      count: 2,
    });
    expect(locations.find((chip) => chip.key === "studio")?.count).toBe(0);
  });

  it("tolerates missing and malformed buckets", () => {
    expect(workspaceCapabilityBoardStatusBreakdown().every((chip) => chip.count === 0)).toBe(true);
    expect(
      workspaceCapabilityBoardLocationBreakdown(
        board({ by_location: [{ location: "mars" as "local", count: 9 }, null as never] }),
      ).every((chip) => chip.count === 0),
    ).toBe(true);
  });
});

describe("board availability, summary and copy", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceCapabilityBoardRows(board());
    expect(workspaceCapabilityBoardSummary(rows, 9)).toBe(
      "9 capabilities in scope · first: Text to image",
    );
    expect(workspaceCapabilityBoardSummary([], 0)).toBe("No capabilities on the board");
    expect(workspaceCapabilityBoardSummary(rows, 1)).toBe(
      "1 capability in scope · first: Text to image",
    );
  });

  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceCapabilityBoardData(board())).toBe(true);
    expect(hasWorkspaceCapabilityBoardData(board({ total: 3, capabilities: [] }))).toBe(true);
    expect(hasWorkspaceCapabilityBoardData(board({ total: 0, capabilities: [] }))).toBe(false);
    expect(hasWorkspaceCapabilityBoardData(undefined)).toBe(false);
  });

  it("offers filter-aware empty copy", () => {
    expect(workspaceCapabilityBoardEmptyDescription(false, false)).toContain("appear here");
    expect(workspaceCapabilityBoardEmptyDescription(true, false)).toContain("match these filters");
    expect(workspaceCapabilityBoardEmptyDescription(false, true)).toContain("match these filters");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceCapabilityBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceCapabilityBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceCapabilityBoardGeneratedAtLabel(undefined)).toBe("");
  });
});

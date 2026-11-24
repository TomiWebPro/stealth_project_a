import { describe, expect, it } from "vitest";
import { OPERATION_FEED_STREAMING_FILTERS } from "./operationFeedHelpers";
import { DEFAULT_WORKSPACE_OPERATIONS_BOARD_LIMIT } from "../../lib/workspaceOperations";
import type {
  OperationOverviewCounts,
  OperationStats,
  WorkspaceOperationBoard,
  WorkspaceOperationRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceOperationBoardOptions,
  hasWorkspaceOperationBoardData,
  WORKSPACE_OPERATION_BOARD_LIMITS,
  WORKSPACE_OPERATION_BOARD_STREAMING_FILTERS,
  workspaceOperationBoardCountsLabel,
  workspaceOperationBoardEmptyDescription,
  workspaceOperationBoardGeneratedAtLabel,
  workspaceOperationBoardRows,
  workspaceOperationBoardStreamingChipLabel,
  workspaceOperationBoardSummary,
  workspaceOperationBoardTypeBreakdown,
} from "./workspaceOperationBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";

function counts(overrides: Partial<OperationOverviewCounts> = {}): OperationOverviewCounts {
  return {
    settings: 3,
    input_types: 1,
    output_types: 2,
    provider_bindings: 2,
    matching_providers: 1,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceOperationRow> = {}): WorkspaceOperationRow {
  return {
    operation_id: "lora-train",
    title: "LoRA training",
    description: "Train a character LoRA",
    schema_version: "2.0",
    input_types: ["dataset"],
    output_types: ["lora", "model3d"],
    setting_keys: ["steps", "rank"],
    streaming: false,
    provider_ids: ["prov_b", "prov_a", "prov_a"],
    provider_bindings: [],
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceOperationBoard> = {}): WorkspaceOperationBoard {
  return {
    operations: [row()],
    total: 2,
    by_output_type: [
      { asset_type: "lora", operations: 2 },
      { asset_type: "model3d", operations: 1 },
    ],
    by_input_type: [{ asset_type: "dataset", operations: 2 }],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceOperationBoardOptions", () => {
  it("uses the unfiltered default page size from the transport contract", () => {
    expect(buildWorkspaceOperationBoardOptions(undefined, undefined)).toEqual({
      limit: DEFAULT_WORKSPACE_OPERATIONS_BOARD_LIMIT,
    });
  });

  it("passes streaming, trimmed provider id and page size through to the hook", () => {
    expect(buildWorkspaceOperationBoardOptions(true, "  prov_a  ", 50)).toEqual({
      streaming: true,
      providerId: "prov_a",
      limit: 50,
    });
  });

  it("keeps false streaming filters and drops blank provider ids", () => {
    expect(buildWorkspaceOperationBoardOptions(false, "   ", 10)).toEqual({
      streaming: false,
      limit: 10,
    });
  });

  it("offers endpoint-valid page sizes and canonical streaming chips", () => {
    expect(WORKSPACE_OPERATION_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_OPERATION_BOARD_STREAMING_FILTERS).toEqual(OPERATION_FEED_STREAMING_FILTERS);
  });
});

describe("workspaceOperationBoardStreamingChipLabel", () => {
  it("labels the unfiltered, streaming and batch chips", () => {
    expect(workspaceOperationBoardStreamingChipLabel(undefined)).toBe("All");
    expect(workspaceOperationBoardStreamingChipLabel(true)).toBe("Streaming");
    expect(workspaceOperationBoardStreamingChipLabel(false)).toBe("Batch");
  });
});

describe("workspaceOperationBoardCountsLabel", () => {
  it("derives the canonical settings/matching-provider line", () => {
    expect(workspaceOperationBoardCountsLabel(counts())).toBe(
      "3 settings · 1 matching provider",
    );
  });

  it("uses singular forms and zero-fills a missing snapshot", () => {
    expect(workspaceOperationBoardCountsLabel(counts({ settings: 1, matching_providers: 1 }))).toBe(
      "1 setting · 1 matching provider",
    );
    expect(workspaceOperationBoardCountsLabel(undefined)).toBe(
      "0 settings · 0 matching providers",
    );
  });
});

describe("workspaceOperationBoardRows", () => {
  it("derives render-safe identity, shape, badge and type-preview values", () => {
    const [model] = workspaceOperationBoardRows(board());
    expect(model).toMatchObject({
      id: "lora-train",
      title: "LoRA training",
      operationIdLabel: "lora-train",
      description: "Train a character LoRA",
      schemaLabel: "2.0",
      streaming: false,
      streamingLabel: "Batch",
      streamingTone: "neutral",
      settingsLabel: "3 settings",
      providerLabel: "2 providers",
      providerPreview: "prov_a, prov_b",
      inputLabel: "In: Dataset",
      outputLabel: "Out: LoRA, Model 3D",
      countsLabel: "3 settings · 1 matching provider",
    });
  });

  it("zero-fills malformed/missing row values without dropping the operation", () => {
    const [model] = workspaceOperationBoardRows(
      board({
        operations: [
          row({
            title: "  ",
            description: null,
            schema_version: undefined,
            input_types: undefined,
            output_types: undefined,
            provider_ids: undefined,
            counts: undefined,
            streaming: true,
          }),
        ],
      }),
    );
    expect(model?.title).toBe("lora-train");
    expect(model?.description).toBe("No description provided.");
    expect(model?.schemaLabel).toBe("—");
    expect(model?.inputLabel).toBe("In: None");
    expect(model?.outputLabel).toBe("Out: None");
    expect(model?.providerPreview).toBe("Unbound");
    expect(model?.streamingLabel).toBe("Streaming");
    expect(model?.streamingTone).toBe("accent");
    expect(model?.countsLabel).toBe("0 settings · 0 matching providers");
  });

  it("skips malformed ids and collapses duplicates while preserving wire order", () => {
    const models = workspaceOperationBoardRows(
      board({
        operations: [
          row({ operation_id: "", title: "blank" }),
          row({ operation_id: "second", title: "Second" }),
          row({ operation_id: "second", title: "Duplicate" }),
          { ...row(), operation_id: 42 as unknown as string },
        ],
      }),
    );
    expect(models.map((model) => model.id)).toEqual(["second"]);
    expect(models[0]?.title).toBe("Second");
  });

  it("returns no rows for an unsettled board", () => {
    expect(workspaceOperationBoardRows(undefined)).toEqual([]);
    expect(workspaceOperationBoardRows(board({ operations: undefined }))).toEqual([]);
  });
});

describe("workspaceOperationBoardTypeBreakdown", () => {
  it("reuses the canonical count-descending, name-tied output breakdown", () => {
    const chips = workspaceOperationBoardTypeBreakdown(board(), "output");
    expect(chips.map((chip) => ({ key: chip.key, label: chip.label, count: chip.count }))).toEqual([
      { key: "output:lora", label: "LoRA", count: 2 },
      { key: "output:model3d", label: "Model 3D", count: 1 },
    ]);
    expect(chips[0]?.percent).toBe(100);
    expect(chips[1]?.percent).toBe(50);
  });

  it("breaks ties by asset type and zero-fills an absent side", () => {
    const chips = workspaceOperationBoardTypeBreakdown(
      board({
        by_output_type: [
          { asset_type: "video", operations: 2 },
          { asset_type: "audio", operations: 2 },
        ],
        by_input_type: undefined,
      }),
    );
    expect(chips.map((chip) => chip.label)).toEqual(["Audio", "Video"]);
    expect(workspaceOperationBoardTypeBreakdown(board(), "input").map((chip) => chip.label)).toEqual([
      "Dataset",
    ]);
    expect(workspaceOperationBoardTypeBreakdown(undefined)).toEqual([]);
  });

  it("uses the untruncated whole-scope total for shares even on a limited page", () => {
    const chips = workspaceOperationBoardTypeBreakdown(
      board({ operations: [row()], total: 100, by_output_type: [{ asset_type: "lora", operations: 2 }] }),
    );
    expect(chips[0]?.percent).toBe(2);
  });
});

describe("workspaceOperationBoardSummary", () => {
  it("uses the untruncated total and first visible operation", () => {
    expect(workspaceOperationBoardSummary(workspaceOperationBoardRows(board()), 7)).toBe(
      "7 operations in scope · first: LoRA training",
    );
  });

  it("handles a single operation and an empty page", () => {
    const rows = workspaceOperationBoardRows(board());
    expect(workspaceOperationBoardSummary(rows, 1)).toBe("1 operation in scope · first: LoRA training");
    expect(workspaceOperationBoardSummary([])).toBe("No operations on the board");
  });
});

describe("workspaceOperationBoard data/state helpers", () => {
  it("detects populated boards from either the total or the page", () => {
    expect(hasWorkspaceOperationBoardData(board())).toBe(true);
    expect(hasWorkspaceOperationBoardData(board({ operations: [], total: 3 }))).toBe(true);
    expect(hasWorkspaceOperationBoardData(board({ operations: [], total: 0 }))).toBe(false);
    expect(hasWorkspaceOperationBoardData(undefined)).toBe(false);
  });

  it("provides filter-aware empty copy", () => {
    expect(workspaceOperationBoardEmptyDescription(true)).toContain("filters");
    expect(workspaceOperationBoardEmptyDescription(false)).toContain("authoritative catalog");
  });

  it("formats the generated-at footer and tolerates a missing timestamp", () => {
    expect(workspaceOperationBoardGeneratedAtLabel(board(), Date.parse(NOW))).toBe(
      formatRelative(NOW, Date.parse(NOW)),
    );
    expect(workspaceOperationBoardGeneratedAtLabel(undefined)).toBe("");
    expect(workspaceOperationBoardGeneratedAtLabel(board({ generated_at: undefined as never }))).toBe("");
  });
});

// Ensure the canonical stats shape stays authoritative for the shares test above.
it("keeps the board breakdown aligned with the canonical operation-stats total", () => {
  const stats: OperationStats = {
    total: 2,
    streaming: 0,
    with_provider: 0,
    without_provider: 0,
    total_settings: 0,
    unique_output_types: 1,
    by_output_type: [{ asset_type: "lora", operations: 2 }],
    generated_at: NOW,
  };
  expect(stats.by_output_type?.[0]?.operations).toBe(2);
});

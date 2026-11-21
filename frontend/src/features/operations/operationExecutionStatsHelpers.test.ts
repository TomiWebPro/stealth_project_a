import { describe, expect, it } from "vitest";
import type { OperationExecutionStats, OperationSpec } from "../../lib/types";
import {
  executionCount,
  hasOperationExecutionStatsData,
  operationExecutionGeneratedAtLabel,
  operationExecutionNewestJobLabel,
  operationExecutionOptionLabel,
  operationExecutionOutcome,
  operationExecutionStatCards,
  operationExecutionStatusRows,
  operationExecutionTitle,
} from "./operationExecutionStatsHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

function stats(overrides: Partial<OperationExecutionStats> = {}): OperationExecutionStats {
  return {
    operation_id: "text-to-image",
    total: 10,
    by_status: [
      { status: "succeeded", count: 6 },
      { status: "failed", count: 2 },
      { status: "running", count: 1 },
      { status: "queued", count: 1 },
    ],
    succeeded: 6,
    failed: 2,
    canceled: 0,
    success_rate: 0.75,
    in_flight: 2,
    completed: 8,
    average_duration_seconds: 95,
    newest_job_at: "2026-01-01T00:30:00Z",
    generated_at: "2026-01-01T00:59:00Z",
    ...overrides,
  };
}

function operation(overrides: Partial<OperationSpec> = {}): OperationSpec {
  return {
    id: "text-to-image",
    title: "Text to Image",
    description: "Generate an image from a prompt",
    schema_version: "1.0.0",
    input: { asset_types: ["dataset"] },
    output: { asset_types: ["image"] },
    settings: [],
    streaming: false,
    ...overrides,
  };
}

describe("executionCount", () => {
  it("zero-fills missing, negative and non-finite values", () => {
    expect(executionCount(5)).toBe(5);
    expect(executionCount(0)).toBe(0);
    expect(executionCount(undefined)).toBe(0);
    expect(executionCount(null)).toBe(0);
    expect(executionCount(-1)).toBe(0);
    expect(executionCount(Number.NaN)).toBe(0);
  });
});

describe("operationExecutionOptionLabel / operationExecutionTitle", () => {
  it("formats picker labels using the canonical operation option helper", () => {
    expect(operationExecutionOptionLabel(operation())).toBe(
      "Text to Image · text-to-image",
    );
    expect(operationExecutionOptionLabel(operation({ title: "  " }))).toBe(
      "Untitled operation · text-to-image",
    );
  });

  it("humanizes the operation id for the header and handles empty ids", () => {
    expect(operationExecutionTitle("text-to-image")).toBe("Text To Image");
    expect(operationExecutionTitle("lora_train")).toBe("Lora Train");
    expect(operationExecutionTitle("  ")).toBe("Unknown operation");
    expect(operationExecutionTitle(undefined)).toBe("Unknown operation");
  });
});

describe("operationExecutionStatCards", () => {
  it("derives the five counters in a stable order", () => {
    const cards = operationExecutionStatCards(stats());
    expect(cards.map((card) => card.key)).toEqual([
      "total",
      "in_flight",
      "completed",
      "success_rate",
      "avg_duration",
    ]);
    expect(cards.map((card) => card.value)).toEqual(["10", "2", "8", "75%", "1m 35s"]);
  });

  it("is zero-filled and render-safe without a snapshot", () => {
    const cards = operationExecutionStatCards(undefined);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "0", "—", "—"]);
  });

  it("uses em dashes for absent optional metrics", () => {
    const cards = operationExecutionStatCards(
      stats({ success_rate: undefined, average_duration_seconds: null }),
    );
    expect(cards[3]?.value).toBe("—");
    expect(cards[4]?.value).toBe("—");
  });
});

describe("operationExecutionStatusRows", () => {
  it("zero-fills all five canonical statuses in display order", () => {
    const rows = operationExecutionStatusRows(stats());
    expect(rows.map((row) => row.status)).toEqual([
      "queued",
      "running",
      "succeeded",
      "failed",
      "canceled",
    ]);
    expect(rows.map((row) => row.count)).toEqual([1, 1, 6, 2, 0]);
    expect(rows.map((row) => row.tone)).toEqual([
      "neutral",
      "info",
      "success",
      "danger",
      "neutral",
    ]);
    expect(rows.find((row) => row.status === "succeeded")?.percent).toBe(60);
    expect(rows.find((row) => row.status === "canceled")?.fraction).toBe(0);
  });

  it("returns all-zero rows for a missing or empty snapshot", () => {
    for (const input of [undefined, stats({ by_status: [] })]) {
      const rows = operationExecutionStatusRows(input);
      expect(rows).toHaveLength(5);
      expect(rows.every((row) => row.count === 0 && row.fraction === 0)).toBe(true);
    }
  });

  it("ignores malformed buckets and clamps out-of-range counts", () => {
    const rows = operationExecutionStatusRows(
      stats({
        by_status: [
          { status: "succeeded", count: Number.NaN },
          { status: "running", count: 5 },
        ],
      }),
    );
    expect(rows.find((row) => row.status === "succeeded")?.count).toBe(0);
    expect(rows.find((row) => row.status === "running")?.fraction).toBe(1);
  });
});

describe("operationExecutionOutcome", () => {
  it("tones outcomes by the failure balance", () => {
    expect(operationExecutionOutcome(stats()).tone).toBe("warning");
    expect(operationExecutionOutcome(stats({ failed: 0, succeeded: 4 })).tone).toBe("success");
    expect(operationExecutionOutcome(stats({ failed: 5, succeeded: 1 })).tone).toBe("danger");
    expect(operationExecutionOutcome(stats({ succeeded: 0, failed: 0 })).tone).toBe("neutral");
  });

  it("zero-fills missing outcomes", () => {
    expect(operationExecutionOutcome(undefined)).toEqual({
      succeeded: 0,
      failed: 0,
      canceled: 0,
      tone: "neutral",
    });
  });
});

describe("hasOperationExecutionStatsData", () => {
  it("detects populated, zero-filled and missing snapshots", () => {
    expect(hasOperationExecutionStatsData(stats())).toBe(true);
    expect(
      hasOperationExecutionStatsData(
        stats({ total: 0, in_flight: 0, completed: 0, by_status: [] }),
      ),
    ).toBe(false);
    expect(hasOperationExecutionStatsData(undefined)).toBe(false);
  });
});

describe("recency labels", () => {
  it("derives relative newest-job and generated-at labels", () => {
    expect(operationExecutionNewestJobLabel(stats(), NOW)).toBe("30 minutes ago");
    expect(operationExecutionGeneratedAtLabel(stats(), NOW)).toBe("1 minute ago");
  });

  it("returns an empty string when timestamps are absent", () => {
    expect(
      operationExecutionNewestJobLabel(stats({ newest_job_at: null }), NOW),
    ).toBe("");
    expect(operationExecutionGeneratedAtLabel(undefined, NOW)).toBe("");
  });
});

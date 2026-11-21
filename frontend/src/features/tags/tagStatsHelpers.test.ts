import { describe, expect, it } from "vitest";
import type { TagStats } from "../../lib/types";
import {
  hasTagStatsData,
  tagProjectRows,
  tagStatsAverageLabel,
  tagStatsCards,
  tagStatsGeneratedAtLabel,
  tagStatsMostUsedHint,
  tagStatsProjectLabel,
  tagStatsRelativeLabel,
  tagStatsTagLabel,
} from "./tagStatsHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const populated: TagStats = {
  total_tags: 4,
  tagged_assets: 6,
  total_assignments: 12,
  average_tags_per_asset: 2,
  most_used_tag: "character",
  most_used_count: 5,
  by_project: [
    {
      project_id: "11111111-1111-4111-8111-111111111111",
      tags: 3,
      tagged_assets: 4,
      assignments: 7,
    },
    {
      project_id: "22222222-2222-4222-8222-222222222222",
      tags: 2,
      tagged_assets: 2,
      assignments: 5,
    },
  ],
  generated_at: "2026-01-01T00:59:30Z",
};

const empty: TagStats = {
  total_tags: 0,
  tagged_assets: 0,
  total_assignments: 0,
  most_used_count: 0,
  by_project: [],
  generated_at: "2026-01-01T00:00:00Z",
};

describe("tagStatsCards", () => {
  it("returns zero-filled cards for an unsettled query", () => {
    const cards = tagStatsCards();
    expect(cards.map((card) => card.key)).toEqual(["tags", "assets", "assignments", "most-used"]);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "0", "—"]);
    expect(cards[3]?.hint).toBe("No tags in scope");
  });

  it("derives counters and the most-used tag from a populated snapshot", () => {
    const cards = tagStatsCards(populated);
    expect(cards.map((card) => card.value)).toEqual(["4", "6", "12", "#character"]);
    expect(cards[3]?.hint).toBe("5 tagged assets");
  });

  it("pluralizes a single-asset most-used hint", () => {
    expect(tagStatsMostUsedHint({ ...populated, most_used_count: 1 })).toBe("1 tagged asset");
  });

  it("labels tags with a hash prefix", () => {
    expect(tagStatsTagLabel("env")).toBe("#env");
    expect(tagStatsTagLabel(null)).toBe("—");
  });
});

describe("tagStatsAverageLabel", () => {
  it("formats an average to two decimals", () => {
    expect(tagStatsAverageLabel(populated)).toBe("2.00 tags/asset");
    expect(tagStatsAverageLabel({ ...populated, average_tags_per_asset: 2.345 })).toBe(
      "2.35 tags/asset",
    );
  });

  it("falls back for a missing or invalid average", () => {
    expect(tagStatsAverageLabel(empty)).toBe("—");
    expect(tagStatsAverageLabel({ ...populated, average_tags_per_asset: Number.NaN })).toBe("—");
  });
});

describe("tagProjectRows", () => {
  it("sorts by descending assignments then project id and derives shares", () => {
    const rows = tagProjectRows(populated);
    expect(rows.map((row) => row.projectId)).toEqual([
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
    ]);
    expect(rows[0]).toMatchObject({ tags: 3, taggedAssets: 4, assignments: 7, percent: 58 });
    expect(rows[1]).toMatchObject({ assignments: 5, percent: 42 });
  });

  it("breaks assignment ties on project id", () => {
    const rows = tagProjectRows({
      ...populated,
      by_project: [
        { project_id: "b", tags: 1, tagged_assets: 1, assignments: 3 },
        { project_id: "a", tags: 1, tagged_assets: 1, assignments: 3 },
      ],
    });
    expect(rows.map((row) => row.projectId)).toEqual(["a", "b"]);
  });

  it("produces friendly short labels and zero fractions when there are no assignments", () => {
    const rows = tagProjectRows({ ...empty, by_project: populated.by_project });
    expect(rows[0]?.label).toBe("11111111…");
    expect(rows[0]?.fraction).toBe(0);
    expect(tagStatsProjectLabel("short")).toBe("short");
    expect(tagStatsProjectLabel("")).toBe("Unknown");
  });

  it("skips malformed rows and tolerates an unsettled query", () => {
    expect(tagProjectRows()).toEqual([]);
    const rows = tagProjectRows({
      ...populated,
      by_project: [
        ...(populated.by_project ?? []),
        { project_id: "x", tags: 0, tagged_assets: 0, assignments: Number.NaN },
      ],
    });
    expect(rows).toHaveLength(2);
  });
});

describe("hasTagStatsData", () => {
  it("is false for an unsettled or empty snapshot", () => {
    expect(hasTagStatsData()).toBe(false);
    expect(hasTagStatsData(empty)).toBe(false);
  });

  it("is true when any tag counter is positive", () => {
    expect(hasTagStatsData(populated)).toBe(true);
    expect(hasTagStatsData({ ...empty, total_tags: 1 })).toBe(true);
    expect(hasTagStatsData({ ...empty, tagged_assets: 1 })).toBe(true);
    expect(hasTagStatsData({ ...empty, total_assignments: 1 })).toBe(true);
  });
});

describe("tagStatsRelativeLabel / tagStatsGeneratedAtLabel", () => {
  it("formats seconds, minutes, hours and days", () => {
    expect(tagStatsRelativeLabel("2026-01-01T00:59:55Z", NOW)).toBe("5s ago");
    expect(tagStatsRelativeLabel("2026-01-01T00:58:00Z", NOW)).toBe("2m ago");
    expect(tagStatsRelativeLabel("2026-01-01T00:00:00Z", NOW)).toBe("1h ago");
    expect(tagStatsRelativeLabel("2025-12-30T00:00:00Z", NOW)).toBe("2d ago");
  });

  it("returns empty or raw values for missing/invalid timestamps", () => {
    expect(tagStatsRelativeLabel(null, NOW)).toBe("");
    expect(tagStatsRelativeLabel("not-a-date", NOW)).toBe("not-a-date");
  });

  it("derives the generated-at footer label", () => {
    expect(tagStatsGeneratedAtLabel(populated, NOW)).toBe("30s ago");
    expect(tagStatsGeneratedAtLabel(undefined, NOW)).toBe("");
  });
});

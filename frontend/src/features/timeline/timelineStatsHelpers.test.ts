import { describe, expect, it } from "vitest";
import type { TimelineStats } from "../../lib/types";
import {
  hasTimelineStatsData,
  isTimelineKindCount,
  newestTimelineEntryLabel,
  shortTimelineProjectId,
  timelineKindStatRows,
  timelineProjectStatRows,
  timelineStatsCards,
  timelineStatsGeneratedAtLabel,
  timelineStatsRelativeLabel,
  TIMELINE_STAT_KIND_ORDER,
} from "./timelineStatsHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const PROJECT_A = "11111111-1111-4111-8111-111111111111";
const PROJECT_B = "22222222-2222-4222-8222-222222222222";

const populated: TimelineStats = {
  total_entries: 10,
  total_projects: 2,
  by_kind: [
    { kind: "project", count: 1 },
    { kind: "asset", count: 4 },
    { kind: "job", count: 3 },
    { kind: "message", count: 2 },
  ],
  by_project: [
    { project_id: PROJECT_A, entries: 7 },
    { project_id: PROJECT_B, entries: 3 },
  ],
  newest_entry_at: "2026-01-01T00:45:00Z",
  generated_at: "2026-01-01T00:59:30Z",
};

const empty: TimelineStats = {
  total_entries: 0,
  total_projects: 0,
  by_kind: TIMELINE_STAT_KIND_ORDER.map((kind) => ({ kind, count: 0 })),
  by_project: [],
  newest_entry_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("timeline stats formatters", () => {
  it("shortens long project ids and keeps short ones intact", () => {
    expect(shortTimelineProjectId(PROJECT_A)).toBe("11111111…");
    expect(shortTimelineProjectId("short")).toBe("short");
  });

  it("formats relative labels safely for missing and invalid timestamps", () => {
    expect(timelineStatsRelativeLabel(null)).toBe("");
    expect(timelineStatsRelativeLabel(undefined)).toBe("");
    expect(timelineStatsRelativeLabel("not-a-date", NOW)).toBe("not-a-date");
    expect(timelineStatsRelativeLabel("2026-01-01T00:30:00Z", NOW)).toBe("30 minutes ago");
    expect(newestTimelineEntryLabel(populated, NOW)).toBe("15 minutes ago");
    expect(newestTimelineEntryLabel(empty, NOW)).toBe("");
  });

  it("derives four headline cards including active-kind and newest signals", () => {
    const cards = timelineStatsCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["entries", "projects", "latest", "kinds"]);
    expect(cards[0]?.value).toBe("10");
    expect(cards[1]?.value).toBe("2");
    expect(cards[2]?.value).toBe("15 minutes ago");
    expect(cards[3]?.value).toBe("4");
  });

  it("returns zeroed cards for an undefined snapshot", () => {
    const cards = timelineStatsCards(undefined, NOW);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "—", "0"]);
  });

  it("zero-fills all seven kinds in canonical order with shares", () => {
    const rows = timelineKindStatRows(populated);
    expect(rows.map((row) => row.kind)).toEqual([...TIMELINE_STAT_KIND_ORDER]);
    expect(rows).toHaveLength(7);
    const asset = rows.find((row) => row.kind === "asset");
    expect(asset?.count).toBe(4);
    expect(asset?.label).toBe("Asset");
    expect(asset?.percent).toBe(40);
    expect(asset?.fraction).toBeCloseTo(0.4);
    const absent = rows.find((row) => row.kind === "upload");
    expect(absent?.count).toBe(0);
    expect(absent?.percent).toBe(0);
    expect(absent?.fraction).toBe(0);
  });

  it("keeps by_kind shares at zero for an empty or missing snapshot", () => {
    for (const rows of [timelineKindStatRows(empty), timelineKindStatRows(undefined)]) {
      expect(rows).toHaveLength(7);
      expect(rows.every((row) => row.count === 0 && row.percent === 0 && row.fraction === 0)).toBe(
        true,
      );
    }
  });

  it("projects per-project rows in the backend order with friendly names and shares", () => {
    const rows = timelineProjectStatRows(populated, {
      [PROJECT_A]: "Alpha Film",
      [PROJECT_B]: "Beta Spot",
    });
    expect(rows.map((row) => row.projectId)).toEqual([PROJECT_A, PROJECT_B]);
    expect(rows[0]?.label).toBe("Alpha Film");
    expect(rows[0]?.entries).toBe(7);
    expect(rows[0]?.percent).toBe(70);
    expect(rows[1]?.label).toBe("Beta Spot");
    expect(rows[1]?.percent).toBe(30);
  });

  it("falls back to a short id for unknown project names", () => {
    const rows = timelineProjectStatRows(populated);
    expect(rows[0]?.label).toBe("11111111…");
  });

  it("re-sorts per-project rows defensively and ignores malformed entries", () => {
    const rows = timelineProjectStatRows({
      ...populated,
      by_project: [
        { project_id: PROJECT_B, entries: 2 },
        { project_id: PROJECT_A, entries: 9 },
      ],
    });
    expect(rows.map((row) => row.projectId)).toEqual([PROJECT_A, PROJECT_B]);
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasTimelineStatsData(populated)).toBe(true);
    expect(hasTimelineStatsData(empty)).toBe(false);
    expect(hasTimelineStatsData(undefined)).toBe(false);
    expect(timelineStatsGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(timelineStatsGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("narrows well-formed kind counts only", () => {
    expect(isTimelineKindCount({ kind: "job", count: 3 })).toBe(true);
    expect(isTimelineKindCount({ kind: "job", count: Number.NaN })).toBe(false);
    expect(isTimelineKindCount(null)).toBe(false);
    expect(isTimelineKindCount({ kind: 5, count: 1 })).toBe(false);
  });
});

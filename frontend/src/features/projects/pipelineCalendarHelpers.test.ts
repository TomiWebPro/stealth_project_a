import { describe, expect, it } from "vitest";
import type { PipelineCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  PIPELINE_CALENDAR_KIND_FILTERS,
  PIPELINE_CALENDAR_LIMITS,
  buildPipelineCalendarOptions,
  calendarCellColor,
  hasPipelineCalendarData,
  pipelineCalendarDayRows,
  pipelineCalendarGeneratedAtLabel,
  pipelineCalendarHeadlineCards,
  pipelineCalendarHeatmapWeeks,
  pipelineCalendarKindChipLabel,
  pipelineCalendarKindRows,
} from "./pipelineCalendarHelpers";
import { pipelineKindTone } from "./pipelineStatsHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: PipelineCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_kind: [
        { kind: "training", count: 2 },
        { kind: "splat", count: 2 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_kind: [{ kind: "shot", count: 2 }],
    },
  ],
  total: 2,
  total_chains: 6,
  by_kind: [
    { kind: "training", count: 2 },
    { kind: "shot", count: 2 },
    { kind: "splat", count: 2 },
  ],
  newest_chain_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: PipelineCalendar = {
  days: [],
  total: 0,
  total_chains: 0,
  by_kind: [],
  newest_chain_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("pipeline calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = pipelineCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "chains", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(pipelineCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills training/shot/splat kind rows in canonical order with shares and tones", () => {
    const rows = pipelineCalendarKindRows(populated);
    expect(rows.map((row) => row.kind)).toEqual(["training", "shot", "splat"]);
    expect(rows[0]?.label).toBe("Training");
    expect(rows[0]?.chains).toBe(2);
    expect(rows[0]?.percent).toBe(33);
    expect(rows[0]?.fraction).toBeCloseTo(2 / 6);
    expect(rows[0]?.tone).toBe(pipelineKindTone("training"));
    expect(pipelineCalendarKindRows(undefined).every((row) => row.chains === 0)).toBe(true);
  });

  it("projects newest-first active days with per-kind stacked segments", () => {
    const rows = pipelineCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.kind)).toEqual(["training", "splat"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.kind)).toEqual(["shot"]);
  });

  it("ignores malformed days and non-positive kind buckets", () => {
    const rows = pipelineCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_kind: [{ kind: "training", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = pipelineCalendarHeatmapWeeks(populated, NOW);
    expect(weeks).toHaveLength(12);
    expect(weeks.every((week) => week.cells.length === 7)).toBe(true);
    expect(weeks[0]?.cells[0]?.date).toBe("2025-10-26");
    expect(weeks[0]?.cells[0]?.monthLabel).toBe("Oct");
    const lastWeek = weeks[weeks.length - 1];
    expect(lastWeek?.cells[6]?.date).toBe("2026-01-17");
    const todayCell = lastWeek?.cells.find((cell) => cell.date === "2026-01-15");
    expect(todayCell?.isToday).toBe(true);
    expect(todayCell?.count).toBe(4);
    expect(todayCell?.intensity).toBe(4);
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 chains");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single chain cell", () => {
    const lastWeek = pipelineCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_chains: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 chain",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasPipelineCalendarData(populated)).toBe(true);
    expect(hasPipelineCalendarData(empty)).toBe(false);
    expect(hasPipelineCalendarData(undefined)).toBe(false);
    expect(pipelineCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(pipelineCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(PIPELINE_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(PIPELINE_CALENDAR_KIND_FILTERS).toEqual([undefined, "training", "shot", "splat"]);
    expect(pipelineCalendarKindChipLabel(undefined)).toBe("All");
    expect(pipelineCalendarKindChipLabel("shot")).toBe("Shot");
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("builds hook options from project/kind scopes and page size", () => {
    expect(
      buildPipelineCalendarOptions("11111111-1111-4111-8111-111111111111", "training", 7),
    ).toEqual({
      projectId: "11111111-1111-4111-8111-111111111111",
      kind: "training",
      limit: 7,
    });
    expect(buildPipelineCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
  });
});

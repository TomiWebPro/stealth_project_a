import { describe, expect, it } from "vitest";
import type { OrchestrationCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  ORCHESTRATION_CALENDAR_KIND_FILTERS,
  ORCHESTRATION_CALENDAR_LIMITS,
  buildOrchestrationCalendarOptions,
  calendarCellColor,
  hasOrchestrationCalendarData,
  orchestrationCalendarDayRows,
  orchestrationCalendarGeneratedAtLabel,
  orchestrationCalendarHeadlineCards,
  orchestrationCalendarHeatmapWeeks,
  orchestrationCalendarKindChipLabel,
  orchestrationCalendarKindLabel,
  orchestrationCalendarKindRows,
} from "./orchestrationCalendarHelpers";
import { orchestrationFeedKindTone } from "./orchestrationFeedHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: OrchestrationCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_kind: [
        { kind: "plan", count: 3 },
        { kind: "run", count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_kind: [{ kind: "run", count: 2 }],
    },
  ],
  total: 2,
  total_items: 6,
  by_kind: [
    { kind: "plan", count: 3 },
    { kind: "run", count: 3 },
  ],
  newest_item_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: OrchestrationCalendar = {
  days: [],
  total: 0,
  total_items: 0,
  by_kind: [],
  newest_item_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("orchestration calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = orchestrationCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "items", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(orchestrationCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills plan/run rows in canonical order with shares and tones", () => {
    const rows = orchestrationCalendarKindRows(populated);
    expect(rows.map((row) => row.kind)).toEqual(["plan", "run"]);
    expect(rows[0]?.label).toBe("Plan");
    expect(rows[0]?.count).toBe(3);
    expect(rows[0]?.percent).toBe(50);
    expect(rows[0]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.tone).toBe(orchestrationFeedKindTone("plan"));
    expect(rows[1]?.count).toBe(3);
    expect(orchestrationCalendarKindRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("projects newest-first active days with per-kind stacked segments", () => {
    const rows = orchestrationCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.kind)).toEqual(["plan", "run"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.kind)).toEqual(["run"]);
  });

  it("ignores malformed days and non-positive kind buckets", () => {
    const rows = orchestrationCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_kind: [{ kind: "plan", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = orchestrationCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 items");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single item cell", () => {
    const lastWeek = orchestrationCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_items: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 item",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasOrchestrationCalendarData(populated)).toBe(true);
    expect(hasOrchestrationCalendarData(empty)).toBe(false);
    expect(hasOrchestrationCalendarData(undefined)).toBe(false);
    expect(orchestrationCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(orchestrationCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(ORCHESTRATION_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("exposes canonical plan/run filter chips with human-readable labels", () => {
    expect(ORCHESTRATION_CALENDAR_KIND_FILTERS).toEqual([undefined, "plan", "run"]);
    expect(orchestrationCalendarKindChipLabel(undefined)).toBe("All");
    expect(orchestrationCalendarKindChipLabel("plan")).toBe("Plans");
    expect(orchestrationCalendarKindLabel("plan")).toBe("Plan");
    expect(orchestrationCalendarKindLabel("run")).toBe("Run");
  });

  it("builds hook options from project/kind/page filters", () => {
    expect(buildOrchestrationCalendarOptions("project-1", "run", 7)).toEqual({
      projectId: "project-1",
      kind: "run",
      limit: 7,
    });
    expect(buildOrchestrationCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
    expect(buildOrchestrationCalendarOptions("project-1", undefined, 90)).toEqual({
      projectId: "project-1",
      limit: 90,
    });
  });
});

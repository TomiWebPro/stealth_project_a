import { describe, expect, it } from "vitest";
import type { LineageCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  LINEAGE_CALENDAR_LIMITS,
  buildLineageCalendarOptions,
  calendarCellColor,
  hasLineageCalendarData,
  lineageCalendarDayRows,
  lineageCalendarGeneratedAtLabel,
  lineageCalendarHeadlineCards,
  lineageCalendarHeatmapWeeks,
  lineageCalendarTypeRows,
  lineageTypeTone,
} from "./lineageCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: LineageCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_type: [
        { type: "derived_from", count: 3 },
        { type: "uses_input", count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_type: [{ type: "uses_input", count: 2 }],
    },
  ],
  total: 2,
  total_relationships: 7,
  by_type: [
    { type: "derived_from", count: 4 },
    { type: "uses_input", count: 2 },
    { type: "duplicate_of", count: 1 },
  ],
  newest_relationship_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: LineageCalendar = {
  days: [],
  total: 0,
  total_relationships: 0,
  by_type: [],
  newest_relationship_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("lineage calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest-link signals", () => {
    const cards = lineageCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "relationships", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("7");
    expect(cards[1]?.hint).toBe("Typed asset links");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(lineageCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills the five canonical relationship types in order with shares and tones", () => {
    const rows = lineageCalendarTypeRows(populated);
    expect(rows.map((row) => row.type)).toEqual([
      "derived_from", "variant_of", "uses_input", "related_to", "duplicate_of",
    ]);
    expect(rows[0]?.label).toBe("Derived from");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.tone).toBe(lineageTypeTone("derived_from"));
    expect(rows[2]?.count).toBe(2);
    expect(rows[4]?.count).toBe(1);
    expect(rows[0]?.percent).toBe(57);
    expect(rows[0]?.fraction).toBeCloseTo(4 / 7);
    expect(lineageCalendarTypeRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("appends non-canonical relationship types without dropping data", () => {
    const rows = lineageCalendarTypeRows({
      ...empty,
      total_relationships: 1,
      by_type: [{ type: "custom_link" as never, count: 1 }],
    });
    expect(rows).toHaveLength(6);
    expect(rows[5]?.type).toBe("custom_link");
    expect(rows[5]?.count).toBe(1);
  });

  it("projects newest-first active days with per-type stacked segments", () => {
    const rows = lineageCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBe(1);
    expect(rows[0]?.segments.map((segment) => segment.type)).toEqual([
      "derived_from", "uses_input",
    ]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[1]?.segments[0]?.type).toBe("uses_input");
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
  });

  it("tolerates malformed day/type buckets without throwing", () => {
    const malformed: LineageCalendar = {
      ...empty,
      days: [
        { date: "not-a-day", count: 3 },
        { date: "2026-01-10", count: Number.NaN },
        { date: "2026-01-09", count: 2, by_type: [{ type: "derived_from", count: -1 }] },
      ],
      by_type: [{ type: "derived_from", count: Number.NaN }],
    };
    const rows = lineageCalendarDayRows(malformed, NOW);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-09");
    expect(rows[0]?.segments).toEqual([]);
    expect(lineageCalendarTypeRows(malformed).every((row) => row.count === 0)).toBe(true);
    expect(lineageCalendarHeadlineCards(malformed, NOW)[2]?.value).toBe("2");
  });

  it("builds a 12-week Sunday-first heatmap with today/future flags and month labels", () => {
    const weeks = lineageCalendarHeatmapWeeks(populated, NOW, 2);
    expect(weeks).toHaveLength(2);
    const allCells = weeks.flatMap((week) => week.cells);
    expect(allCells).toHaveLength(14);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
    const today = allCells.find((cell) => cell.date === "2026-01-15");
    expect(today?.isToday).toBe(true);
    expect(today?.count).toBe(4);
    expect(today?.ariaLabel).toBe("Jan 15, 2026: 4 relationships");
    expect(allCells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(weeks[0]?.cells[0]?.monthLabel).toBe("Jan");
  });

  it("colours heatmap cells by intensity", () => {
    const weeks = lineageCalendarHeatmapWeeks(populated, NOW, 1);
    const today = weeks[0]?.cells.find((cell) => cell.date === "2026-01-15");
    expect(calendarCellColor(0)).not.toBe(calendarCellColor(4));
    expect(today?.intensity).toBeGreaterThan(0);
  });

  it("builds hook options with only the supplied scope", () => {
    expect(buildLineageCalendarOptions(undefined, 7)).toEqual({ limit: 7 });
    expect(buildLineageCalendarOptions("p1", 30)).toEqual({ projectId: "p1", limit: 30 });
    expect(LINEAGE_CALENDAR_LIMITS).toEqual([7, 30, 90]);
  });

  it("detects populated versus empty snapshots", () => {
    expect(hasLineageCalendarData(populated)).toBe(true);
    expect(hasLineageCalendarData(empty)).toBe(false);
    expect(hasLineageCalendarData(undefined)).toBe(false);
  });

  it("derives a compact generated-at label", () => {
    expect(lineageCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(lineageCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
  });
});

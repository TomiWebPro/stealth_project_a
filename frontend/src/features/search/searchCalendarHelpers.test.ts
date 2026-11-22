import { describe, expect, it } from "vitest";
import type { SearchCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  SEARCH_CALENDAR_KIND_FILTERS,
  SEARCH_CALENDAR_LIMITS,
  buildSearchCalendarOptions,
  calendarCellColor,
  hasSearchCalendarData,
  searchCalendarDayRows,
  searchCalendarGeneratedAtLabel,
  searchCalendarHeadlineCards,
  searchCalendarHeatmapWeeks,
  searchCalendarKindChipLabel,
  searchCalendarKindRows,
} from "./searchCalendarHelpers";
import { searchKindTone } from "./searchStatsHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: SearchCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_kind: [
        { kind: "project", count: 2 },
        { kind: "conversation", count: 2 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_kind: [{ kind: "asset", count: 2 }],
    },
  ],
  total: 2,
  total_documents: 6,
  by_kind: [
    { kind: "project", count: 2 },
    { kind: "asset", count: 2 },
    { kind: "conversation", count: 2 },
  ],
  newest_document_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: SearchCalendar = {
  days: [],
  total: 0,
  total_documents: 0,
  by_kind: [],
  newest_document_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("search calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = searchCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "documents", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(searchCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills project/asset/conversation kind rows in canonical order with shares and tones", () => {
    const rows = searchCalendarKindRows(populated);
    expect(rows.map((row) => row.kind)).toEqual(["project", "asset", "conversation"]);
    expect(rows.map((row) => row.label)).toEqual(["Project", "Asset", "Conversation"]);
    expect(rows[0]?.documents).toBe(2);
    expect(rows[0]?.percent).toBe(33);
    expect(rows[0]?.fraction).toBeCloseTo(2 / 6);
    expect(rows[0]?.tone).toBe(searchKindTone("project"));
    expect(searchCalendarKindRows(undefined).every((row) => row.documents === 0)).toBe(true);
  });

  it("projects newest-first active days with per-kind stacked segments", () => {
    const rows = searchCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.kind)).toEqual(["project", "conversation"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.kind)).toEqual(["asset"]);
  });

  it("ignores malformed days and non-positive kind buckets", () => {
    const rows = searchCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_kind: [{ kind: "project", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = searchCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 documents");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single document cell", () => {
    const lastWeek = searchCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_documents: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 document",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasSearchCalendarData(populated)).toBe(true);
    expect(hasSearchCalendarData(empty)).toBe(false);
    expect(hasSearchCalendarData(undefined)).toBe(false);
    expect(searchCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(searchCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(SEARCH_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(SEARCH_CALENDAR_KIND_FILTERS).toEqual([undefined, "project", "asset", "conversation"]);
    expect(searchCalendarKindChipLabel(undefined)).toBe("All");
    expect(searchCalendarKindChipLabel("asset")).toBe("Asset");
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("builds hook options from project/kind scopes and page size", () => {
    expect(
      buildSearchCalendarOptions("11111111-1111-4111-8111-111111111111", "conversation", 7),
    ).toEqual({
      projectId: "11111111-1111-4111-8111-111111111111",
      kind: "conversation",
      limit: 7,
    });
    expect(buildSearchCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
  });
});

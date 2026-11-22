import { describe, expect, it } from "vitest";
import type { EventCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  EVENT_CALENDAR_LIMITS,
  EVENT_CALENDAR_TYPE_FILTERS,
  buildEventCalendarOptions,
  calendarCellColor,
  eventCalendarDayRows,
  eventCalendarGeneratedAtLabel,
  eventCalendarHeadlineCards,
  eventCalendarHeatmapWeeks,
  eventCalendarTypeChipLabel,
  eventCalendarTypeRows,
  hasEventCalendarData,
} from "./eventCalendarHelpers";
import { eventFeedTone } from "./eventFeedHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: EventCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_type: [
        { type: "status", count: 3 },
        { type: "error", count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_type: [{ type: "progress", count: 2 }],
    },
  ],
  total: 2,
  total_events: 6,
  by_type: [
    { type: "status", count: 3 },
    { type: "progress", count: 2 },
    { type: "error", count: 1 },
  ],
  newest_event_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: EventCalendar = {
  days: [],
  total: 0,
  total_events: 0,
  by_type: [],
  newest_event_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("event calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = eventCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "events", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(eventCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills status/progress/intermediate/result/error/log rows in canonical order with shares and tones", () => {
    const rows = eventCalendarTypeRows(populated);
    expect(rows.map((row) => row.type)).toEqual([
      "status", "progress", "intermediate", "result", "error", "log",
    ]);
    expect(rows[0]?.label).toBe("Status");
    expect(rows[0]?.count).toBe(3);
    expect(rows[0]?.percent).toBe(50);
    expect(rows[0]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.tone).toBe(eventFeedTone("status"));
    expect(rows[1]?.count).toBe(2);
    expect(rows[2]?.count).toBe(0);
    expect(rows[4]?.count).toBe(1);
    expect(eventCalendarTypeRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("projects newest-first active days with per-type stacked segments", () => {
    const rows = eventCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.type)).toEqual(["status", "error"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.type)).toEqual(["progress"]);
  });

  it("ignores malformed days and non-positive type buckets", () => {
    const rows = eventCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_type: [{ type: "log", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = eventCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 events");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single event cell", () => {
    const lastWeek = eventCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_events: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 event",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasEventCalendarData(populated)).toBe(true);
    expect(hasEventCalendarData(empty)).toBe(false);
    expect(hasEventCalendarData(undefined)).toBe(false);
    expect(eventCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(eventCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(EVENT_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("exposes canonical event-type filter chips with human-readable labels", () => {
    expect(EVENT_CALENDAR_TYPE_FILTERS).toEqual([
      undefined, "status", "progress", "intermediate", "result", "error", "log",
    ]);
    expect(eventCalendarTypeChipLabel(undefined)).toBe("All");
    expect(eventCalendarTypeChipLabel("error")).toBe("Error");
  });

  it("builds hook options from project/type/page filters", () => {
    expect(buildEventCalendarOptions("project-1", "error", 7)).toEqual({
      projectId: "project-1",
      type: "error",
      limit: 7,
    });
    expect(buildEventCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
    expect(buildEventCalendarOptions("project-1", undefined, 90)).toEqual({
      projectId: "project-1",
      limit: 90,
    });
  });
});

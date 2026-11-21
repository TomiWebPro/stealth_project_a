import { describe, expect, it } from "vitest";
import { ACTIVITY_STAT_KINDS } from "../../lib/activityStats";
import type { ActivityCalendar } from "../../lib/types";
import {
  ACTIVITY_CALENDAR_LIMITS,
  CALENDAR_WEEKDAY_LABELS,
  calendarCellColor,
  calendarDateLabel,
  calendarDayRows,
  calendarGeneratedAtLabel,
  calendarHeadlineCards,
  calendarHeatmapWeeks,
  calendarIntensity,
  calendarKindRows,
  calendarRelativeLabel,
  hasActivityCalendarData,
} from "./activityCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: ActivityCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_kind: [
        { kind: "asset", count: 3 },
        { kind: "job", count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_kind: [{ kind: "comment", count: 2 }],
    },
  ],
  total: 2,
  total_events: 6,
  by_kind: [
    { kind: "asset", count: 3 },
    { kind: "job", count: 1 },
    { kind: "comment", count: 2 },
  ],
  newest_event_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: ActivityCalendar = {
  days: [],
  total: 0,
  total_events: 0,
  by_kind: ACTIVITY_STAT_KINDS.map((kind) => ({ kind, count: 0 })),
  newest_event_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("activity calendar formatters", () => {
  it("formats UTC day labels and tolerates malformed input", () => {
    expect(calendarDateLabel("2026-01-15")).toBe("Jan 15, 2026");
    expect(calendarDateLabel("not-a-day")).toBe("");
    expect(calendarDateLabel("")).toBe("");
  });

  it("formats relative labels safely for missing and invalid timestamps", () => {
    expect(calendarRelativeLabel(null)).toBe("");
    expect(calendarRelativeLabel("not-a-date", NOW)).toBe("not-a-date");
    expect(calendarRelativeLabel("2026-01-15T11:00:00Z", NOW)).toBe("1 hour ago");
  });

  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = calendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "events", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(calendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills all four canonical kinds in order with shares and shared tones", () => {
    const rows = calendarKindRows(populated);
    expect(rows.map((row) => row.kind)).toEqual([...ACTIVITY_STAT_KINDS]);
    expect(rows).toHaveLength(4);
    const asset = rows.find((row) => row.kind === "asset");
    expect(asset?.count).toBe(3);
    expect(asset?.label).toBe("Asset");
    expect(asset?.tone).toBe("accent");
    expect(asset?.percent).toBe(50);
    expect(asset?.fraction).toBeCloseTo(0.5);
    const publish = rows.find((row) => row.kind === "publish");
    expect(publish?.count).toBe(0);
    expect(publish?.percent).toBe(0);
  });

  it("projects newest-first active days with per-kind stacked segments", () => {
    const rows = calendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.kind)).toEqual(["asset", "job"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.kind)).toEqual(["comment"]);
  });

  it("ignores malformed days and non-positive kind buckets", () => {
    const rows = calendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_kind: [{ kind: "job", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("buckets day intensity relative to the busiest day", () => {
    expect(calendarIntensity(0, 8)).toBe(0);
    expect(calendarIntensity(2, 8)).toBe(1);
    expect(calendarIntensity(4, 8)).toBe(2);
    expect(calendarIntensity(6, 8)).toBe(3);
    expect(calendarIntensity(8, 8)).toBe(4);
    expect(calendarIntensity(4, 0)).toBe(0);
    expect(calendarCellColor(0)).toBeTruthy();
    expect(calendarCellColor(4)).toBeTruthy();
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = calendarHeatmapWeeks(populated, NOW);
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
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasActivityCalendarData(populated)).toBe(true);
    expect(hasActivityCalendarData(empty)).toBe(false);
    expect(hasActivityCalendarData(undefined)).toBe(false);
    expect(calendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(calendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(ACTIVITY_CALENDAR_LIMITS).toEqual([7, 30, 90]);
  });
});

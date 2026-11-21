import { describe, expect, it } from "vitest";
import type { VersionCalendar } from "../../lib/types";
import {
  VERSION_CALENDAR_LIMITS,
  CALENDAR_WEEKDAY_LABELS,
  buildVersionCalendarOptions,
  calendarCellColor,
  hasVersionCalendarData,
  versionCalendarDayRows,
  versionCalendarGeneratedAtLabel,
  versionCalendarHeadlineCards,
  versionCalendarHeatmapWeeks,
  versionCalendarVersionRows,
  versionCalendarVersionTone,
} from "./versionCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: VersionCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_version: [
        { version: 1, count: 3 },
        { version: 2, count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_version: [{ version: 1, count: 2 }],
    },
  ],
  total: 2,
  total_versions: 6,
  by_version: [
    { version: 1, count: 5 },
    { version: 2, count: 1 },
  ],
  newest_version_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: VersionCalendar = {
  days: [],
  total: 0,
  total_versions: 0,
  by_version: [],
  newest_version_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("version calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = versionCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "versions", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(versionCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills version rows ascending with shares and deterministic tones", () => {
    const rows = versionCalendarVersionRows(populated);
    expect(rows.map((row) => row.version)).toEqual([1, 2]);
    expect(rows[0]?.label).toBe("v1");
    expect(rows[0]?.count).toBe(5);
    expect(rows[0]?.percent).toBe(83);
    expect(rows[0]?.fraction).toBeCloseTo(5 / 6);
    expect(rows[0]?.tone).toBe("info");
    expect(rows[1]?.tone).toBe("accent");
    expect(versionCalendarVersionRows(undefined)).toEqual([]);
  });

  it("assigns stable tones to version numbers and guards invalid values", () => {
    expect(versionCalendarVersionTone(1)).toBe("info");
    expect(versionCalendarVersionTone(2)).toBe("accent");
    expect(versionCalendarVersionTone(7)).toBe("info");
    expect(versionCalendarVersionTone(0)).toBe("neutral");
    expect(versionCalendarVersionTone(Number.NaN)).toBe("neutral");
  });

  it("projects newest-first active days with per-version stacked segments", () => {
    const rows = versionCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.version)).toEqual([1, 2]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.version)).toEqual([1]);
  });

  it("ignores malformed days and non-positive version buckets", () => {
    const rows = versionCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_version: [{ version: 1, count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = versionCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 versions");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasVersionCalendarData(populated)).toBe(true);
    expect(hasVersionCalendarData(empty)).toBe(false);
    expect(hasVersionCalendarData(undefined)).toBe(false);
    expect(versionCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(versionCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(VERSION_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("builds hook options from project/page filters", () => {
    expect(buildVersionCalendarOptions("project-1", 7)).toEqual({
      projectId: "project-1",
      limit: 7,
    });
    expect(buildVersionCalendarOptions(undefined, 30)).toEqual({ limit: 30 });
  });
});

import { describe, expect, it } from "vitest";
import type { CommentCalendar } from "../../lib/types";
import {
  COMMENT_CALENDAR_LIMITS,
  CALENDAR_WEEKDAY_LABELS,
  buildCommentCalendarOptions,
  calendarCellColor,
  commentCalendarDayRows,
  commentCalendarGeneratedAtLabel,
  commentCalendarHeadlineCards,
  commentCalendarHeatmapWeeks,
  commentCalendarReferenceRows,
  hasCommentCalendarData,
} from "./commentCalendarHelpers";
import { COMMENT_REFERENCE_TONES } from "./commentStatsHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: CommentCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_reference: [
        { reference: "asset", count: 3 },
        { reference: "project", count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_reference: [{ reference: "asset", count: 2 }],
    },
  ],
  total: 2,
  total_comments: 6,
  by_reference: [
    { reference: "asset", count: 5 },
    { reference: "project", count: 1 },
  ],
  newest_comment_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: CommentCalendar = {
  days: [],
  total: 0,
  total_comments: 0,
  by_reference: [],
  newest_comment_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("comment calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = commentCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "comments", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(commentCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills asset/project reference rows in canonical order with shares and tones", () => {
    const rows = commentCalendarReferenceRows(populated);
    expect(rows.map((row) => row.reference)).toEqual(["asset", "project"]);
    expect(rows[0]?.label).toBe("Asset references");
    expect(rows[0]?.count).toBe(5);
    expect(rows[0]?.percent).toBe(83);
    expect(rows[0]?.fraction).toBeCloseTo(5 / 6);
    expect(rows[0]?.tone).toBe(COMMENT_REFERENCE_TONES.asset);
    expect(rows[1]?.label).toBe("Project-level");
    expect(rows[1]?.count).toBe(1);
    expect(commentCalendarReferenceRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("projects newest-first active days with per-reference stacked segments", () => {
    const rows = commentCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.reference)).toEqual(["asset", "project"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.reference)).toEqual(["asset"]);
  });

  it("ignores malformed days and non-positive reference buckets", () => {
    const rows = commentCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_reference: [{ reference: "asset", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = commentCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 comments");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasCommentCalendarData(populated)).toBe(true);
    expect(hasCommentCalendarData(empty)).toBe(false);
    expect(hasCommentCalendarData(undefined)).toBe(false);
    expect(commentCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(commentCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(COMMENT_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("builds hook options from project/page filters", () => {
    expect(buildCommentCalendarOptions("project-1", 7)).toEqual({
      projectId: "project-1",
      limit: 7,
    });
    expect(buildCommentCalendarOptions(undefined, 30)).toEqual({ limit: 30 });
  });
});

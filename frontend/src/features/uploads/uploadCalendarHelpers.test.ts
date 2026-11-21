import { describe, expect, it } from "vitest";
import type { UploadCalendar } from "../../lib/types";
import { uploadStatusTone } from "./uploadStatsHelpers";
import {
  UPLOAD_CALENDAR_LIMITS,
  CALENDAR_WEEKDAY_LABELS,
  SEGMENT_TONE_INTENSITY,
  buildUploadCalendarOptions,
  calendarCellColor,
  hasUploadCalendarData,
  uploadCalendarDayRows,
  uploadCalendarGeneratedAtLabel,
  uploadCalendarHeadlineCards,
  uploadCalendarHeatmapWeeks,
  uploadCalendarStatusRows,
} from "./uploadCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: UploadCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_status: [
        { status: "pending", count: 1 },
        { status: "complete", count: 3 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_status: [{ status: "complete", count: 2 }],
    },
  ],
  total: 2,
  total_uploads: 6,
  by_status: [
    { status: "pending", count: 2 },
    { status: "complete", count: 4 },
  ],
  newest_upload_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: UploadCalendar = {
  days: [],
  total: 0,
  total_uploads: 0,
  by_status: [],
  newest_upload_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("upload calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = uploadCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "uploads", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(uploadCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills per-status rows in canonical order with shares and tones", () => {
    const rows = uploadCalendarStatusRows(populated);
    expect(rows.map((row) => row.status)).toEqual(["pending", "complete"]);
    const pending = rows[0];
    const complete = rows[1];
    expect(pending?.label).toBe("Pending");
    expect(pending?.count).toBe(2);
    expect(pending?.percent).toBe(33);
    expect(pending?.fraction).toBeCloseTo(2 / 6);
    expect(pending?.tone).toBe(uploadStatusTone("pending"));
    expect(complete?.count).toBe(4);
    expect(complete?.percent).toBe(67);
    expect(complete?.tone).toBe(uploadStatusTone("complete"));
    expect(uploadCalendarStatusRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("projects newest-first active days with per-status stacked segments", () => {
    const rows = uploadCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.status)).toEqual(["pending", "complete"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.25);
    expect(rows[0]?.segments[1]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.status)).toEqual(["complete"]);
  });

  it("ignores malformed days and non-positive status buckets", () => {
    const rows = uploadCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_status: [{ status: "pending", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = uploadCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 tickets");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasUploadCalendarData(populated)).toBe(true);
    expect(hasUploadCalendarData(empty)).toBe(false);
    expect(hasUploadCalendarData(undefined)).toBe(false);
    expect(uploadCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(uploadCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(UPLOAD_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(calendarCellColor(0)).toBeTruthy();
    expect(SEGMENT_TONE_INTENSITY.success).toBe(4);
  });

  it("builds hook options from project/page filters", () => {
    expect(buildUploadCalendarOptions("project-1", 7)).toEqual({
      projectId: "project-1",
      limit: 7,
    });
    expect(buildUploadCalendarOptions(undefined, 30)).toEqual({ limit: 30 });
  });
});

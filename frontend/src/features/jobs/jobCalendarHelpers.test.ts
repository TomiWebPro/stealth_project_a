import { describe, expect, it } from "vitest";
import { JOB_STATUSES } from "../../lib/jobStats";
import type { JobCalendar } from "../../lib/types";
import {
  buildJobCalendarOptions,
  CALENDAR_WEEKDAY_LABELS,
  calendarCellColor,
  calendarDateLabel,
  calendarDayRows,
  calendarGeneratedAtLabel,
  calendarHeadlineCards,
  calendarHeatmapWeeks,
  calendarIntensity,
  calendarRelativeLabel,
  calendarStatusRows,
  hasJobCalendarData,
  JOB_CALENDAR_LIMITS,
  JOB_CALENDAR_STATUS_FILTERS,
  jobCalendarStatusChipLabel,
} from "./jobCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: JobCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_status: [
        { status: "running", count: 3 },
        { status: "succeeded", count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_status: [{ status: "failed", count: 2 }],
    },
  ],
  total: 2,
  total_jobs: 6,
  by_status: [
    { status: "running", count: 3 },
    { status: "succeeded", count: 1 },
    { status: "failed", count: 2 },
  ],
  newest_job_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: JobCalendar = {
  days: [],
  total: 0,
  total_jobs: 0,
  by_status: JOB_STATUSES.map((status) => ({ status, count: 0 })),
  newest_job_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("job calendar formatters", () => {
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
    expect(cards.map((card) => card.key)).toEqual(["days", "jobs", "busiest", "newest"]);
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

  it("zero-fills all five canonical statuses in order with shares and shared tones", () => {
    const rows = calendarStatusRows(populated);
    expect(rows.map((row) => row.status)).toEqual([...JOB_STATUSES]);
    expect(rows).toHaveLength(5);
    const running = rows.find((row) => row.status === "running");
    expect(running?.count).toBe(3);
    expect(running?.label).toBe("Running");
    expect(running?.tone).toBe("info");
    expect(running?.percent).toBe(50);
    expect(running?.fraction).toBeCloseTo(0.5);
    const queued = rows.find((row) => row.status === "queued");
    expect(queued?.count).toBe(0);
    expect(queued?.percent).toBe(0);
  });

  it("projects newest-first active days with per-status stacked segments", () => {
    const rows = calendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.status)).toEqual(["running", "succeeded"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.status)).toEqual(["failed"]);
  });

  it("ignores malformed days and non-positive status buckets", () => {
    const rows = calendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_status: [{ status: "queued", count: 0 }] },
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
    expect(hasJobCalendarData(populated)).toBe(true);
    expect(hasJobCalendarData(empty)).toBe(false);
    expect(hasJobCalendarData(undefined)).toBe(false);
    expect(calendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(calendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(JOB_CALENDAR_LIMITS).toEqual([7, 30, 90]);
  });

  it("builds hook options from project/status/page filters and shares status chips", () => {
    expect(buildJobCalendarOptions("project-1", "failed", 7)).toEqual({
      projectId: "project-1",
      status: "failed",
      limit: 7,
    });
    expect(buildJobCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
    expect(JOB_CALENDAR_STATUS_FILTERS).toEqual([
      undefined, "queued", "running", "succeeded", "failed", "canceled",
    ]);
    expect(jobCalendarStatusChipLabel(undefined)).toBe("All");
    expect(jobCalendarStatusChipLabel("running")).toBe("Running");
  });
});

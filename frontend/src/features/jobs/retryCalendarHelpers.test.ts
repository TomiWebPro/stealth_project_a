import { describe, expect, it } from "vitest";
import type { RetryCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  RETRY_CALENDAR_LIMITS,
  buildRetryCalendarOptions,
  calendarCellColor,
  hasRetryCalendarData,
  retryCalendarDayRows,
  retryCalendarGeneratedAtLabel,
  retryCalendarHeadlineCards,
  retryCalendarHeatmapWeeks,
  retryCalendarStatusRows,
} from "./retryCalendarHelpers";
import { jobStatusTone } from "./helpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: RetryCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_status: [
        { status: "failed", jobs: 3 },
        { status: "succeeded", jobs: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_status: [{ status: "queued", jobs: 2 }],
    },
  ],
  total: 2,
  total_jobs: 6,
  total_retries: 9,
  by_status: [
    { status: "queued", jobs: 2 },
    { status: "failed", jobs: 3 },
    { status: "succeeded", jobs: 1 },
  ],
  newest_retry_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: RetryCalendar = {
  days: [],
  total: 0,
  total_jobs: 0,
  total_retries: 0,
  by_status: [],
  newest_retry_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("retry calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = retryCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "jobs", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[1]?.hint).toBe("9 accepted retries");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(retryCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills queued/running/succeeded/failed/canceled rows in canonical order with shares and tones", () => {
    const rows = retryCalendarStatusRows(populated);
    expect(rows.map((row) => row.status)).toEqual([
      "queued", "running", "succeeded", "failed", "canceled",
    ]);
    expect(rows[0]?.label).toBe("Queued");
    expect(rows[0]?.jobs).toBe(2);
    expect(rows[0]?.tone).toBe(jobStatusTone("queued"));
    expect(rows[2]?.jobs).toBe(1);
    expect(rows[3]?.jobs).toBe(3);
    expect(rows[3]?.percent).toBe(50);
    expect(rows[3]?.fraction).toBeCloseTo(0.5);
    expect(retryCalendarStatusRows(undefined).every((row) => row.jobs === 0)).toBe(true);
  });

  it("projects newest-first active days with per-status stacked segments", () => {
    const rows = retryCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBe(1);
    expect(rows[0]?.segments.map((segment) => segment.status)).toEqual(["succeeded", "failed"]);
    expect(rows[0]?.segments[1]?.fraction).toBeCloseTo(0.75);
    expect(rows[1]?.segments[0]?.status).toBe("queued");
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
  });

  it("tolerates malformed day/status buckets without throwing", () => {
    const malformed: RetryCalendar = {
      ...empty,
      days: [
        { date: "not-a-day", count: 3 },
        { date: "2026-01-10", count: Number.NaN },
        { date: "2026-01-09", count: 2, by_status: [{ status: "failed", jobs: -1 }] },
      ],
      by_status: [{ status: "failed", jobs: Number.NaN }],
    };
    const rows = retryCalendarDayRows(malformed, NOW);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-09");
    expect(rows[0]?.segments).toEqual([]);
    expect(retryCalendarStatusRows(malformed).every((row) => row.jobs === 0)).toBe(true);
    expect(retryCalendarHeadlineCards(malformed, NOW)[2]?.value).toBe("2");
  });

  it("builds a 12-week Sunday-first heatmap with today/future flags and month labels", () => {
    const weeks = retryCalendarHeatmapWeeks(populated, NOW, 2);
    expect(weeks).toHaveLength(2);
    const allCells = weeks.flatMap((week) => week.cells);
    expect(allCells).toHaveLength(14);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
    const today = allCells.find((cell) => cell.date === "2026-01-15");
    expect(today?.isToday).toBe(true);
    expect(today?.count).toBe(4);
    expect(allCells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(weeks[0]?.cells[0]?.monthLabel).toBe("Jan");
  });

  it("colours heatmap cells by intensity", () => {
    const weeks = retryCalendarHeatmapWeeks(populated, NOW, 1);
    const today = weeks[0]?.cells.find((cell) => cell.date === "2026-01-15");
    expect(calendarCellColor(0)).not.toBe(calendarCellColor(4));
    expect(today?.intensity).toBeGreaterThan(0);
  });

  it("builds hook options with only the supplied scope", () => {
    expect(buildRetryCalendarOptions(undefined, 7)).toEqual({ limit: 7 });
    expect(buildRetryCalendarOptions("p1", 30)).toEqual({ projectId: "p1", limit: 30 });
    expect(RETRY_CALENDAR_LIMITS).toEqual([7, 30, 90]);
  });

  it("detects populated versus empty snapshots", () => {
    expect(hasRetryCalendarData(populated)).toBe(true);
    expect(hasRetryCalendarData(empty)).toBe(false);
    expect(hasRetryCalendarData(undefined)).toBe(false);
  });

  it("derives a compact generated-at label", () => {
    expect(retryCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(retryCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
  });
});

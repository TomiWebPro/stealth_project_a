import { describe, expect, it } from "vitest";
import type { PublishCalendar } from "../../lib/types";
import { assetTypeTone } from "./helpers";
import {
  PUBLISH_CALENDAR_LIMITS,
  CALENDAR_WEEKDAY_LABELS,
  buildPublishCalendarOptions,
  calendarCellColor,
  hasPublishCalendarData,
  publishCalendarDayRows,
  publishCalendarGeneratedAtLabel,
  publishCalendarHeadlineCards,
  publishCalendarHeatmapWeeks,
  publishCalendarTypeRows,
} from "./publishCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: PublishCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_type: [
        { type: "image", count: 3 },
        { type: "video", count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_type: [{ type: "image", count: 2 }],
    },
  ],
  total: 2,
  total_published: 6,
  by_type: [
    { type: "image", count: 5 },
    { type: "video", count: 1 },
  ],
  newest_published_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: PublishCalendar = {
  days: [],
  total: 0,
  total_published: 0,
  by_type: [],
  newest_published_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("publish calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = publishCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "published", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(publishCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills per-type rows in canonical order with shares and tones", () => {
    const rows = publishCalendarTypeRows(populated);
    expect(rows.map((row) => row.type)).toEqual([
      "image", "video", "audio", "model3d", "splat", "texture", "dataset", "lora", "scene", "resource",
    ]);
    const image = rows[0];
    const video = rows[1];
    const audio = rows[2];
    expect(image?.label).toBe("Image");
    expect(image?.count).toBe(5);
    expect(image?.percent).toBe(83);
    expect(image?.fraction).toBeCloseTo(5 / 6);
    expect(image?.tone).toBe(assetTypeTone("image"));
    expect(video?.count).toBe(1);
    expect(audio?.count).toBe(0);
    expect(audio?.fraction).toBe(0);
    expect(publishCalendarTypeRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("projects newest-first active days with per-type stacked segments", () => {
    const rows = publishCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.type)).toEqual(["image", "video"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.type)).toEqual(["image"]);
  });

  it("ignores malformed days and non-positive type buckets", () => {
    const rows = publishCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_type: [{ type: "image", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = publishCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 publishes");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasPublishCalendarData(populated)).toBe(true);
    expect(hasPublishCalendarData(empty)).toBe(false);
    expect(hasPublishCalendarData(undefined)).toBe(false);
    expect(publishCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(publishCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(PUBLISH_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("builds hook options from project/page filters", () => {
    expect(buildPublishCalendarOptions("project-1", 7)).toEqual({
      projectId: "project-1",
      limit: 7,
    });
    expect(buildPublishCalendarOptions(undefined, 30)).toEqual({ limit: 30 });
  });
});

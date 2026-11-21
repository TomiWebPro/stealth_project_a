import { describe, expect, it } from "vitest";
import { ASSET_TYPES } from "../../lib/assetStats";
import type { AssetCalendar } from "../../lib/types";
import {
  ASSET_CALENDAR_LIMITS,
  ASSET_CALENDAR_TYPE_FILTERS,
  CALENDAR_WEEKDAY_LABELS,
  assetCalendarDayRows,
  assetCalendarGeneratedAtLabel,
  assetCalendarHeadlineCards,
  assetCalendarHeatmapWeeks,
  assetCalendarTypeChipLabel,
  assetCalendarTypeRows,
  buildAssetCalendarOptions,
  calendarCellColor,
  calendarDateLabel,
  calendarIntensity,
  calendarRelativeLabel,
  hasAssetCalendarData,
} from "./assetCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: AssetCalendar = {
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
      by_type: [{ type: "lora", count: 2 }],
    },
  ],
  total: 2,
  total_assets: 6,
  by_type: [
    { type: "image", count: 3 },
    { type: "video", count: 1 },
    { type: "lora", count: 2 },
  ],
  newest_asset_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: AssetCalendar = {
  days: [],
  total: 0,
  total_assets: 0,
  by_type: ASSET_TYPES.map((type) => ({ type, count: 0 })),
  newest_asset_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("asset calendar formatters", () => {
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
    const cards = assetCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "assets", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(assetCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills all ten canonical asset types in order with shares and shared tones", () => {
    const rows = assetCalendarTypeRows(populated);
    expect(rows.map((row) => row.type)).toEqual([...ASSET_TYPES]);
    expect(rows).toHaveLength(10);
    const image = rows.find((row) => row.type === "image");
    expect(image?.count).toBe(3);
    expect(image?.label).toBe("Image");
    expect(image?.tone).toBe("info");
    expect(image?.percent).toBe(50);
    expect(image?.fraction).toBeCloseTo(0.5);
    const resource = rows.find((row) => row.type === "resource");
    expect(resource?.count).toBe(0);
    expect(resource?.percent).toBe(0);
  });

  it("projects newest-first active days with per-type stacked segments", () => {
    const rows = assetCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.type)).toEqual(["image", "video"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.type)).toEqual(["lora"]);
  });

  it("ignores malformed days and non-positive type buckets", () => {
    const rows = assetCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_type: [{ type: "scene", count: 0 }] },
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
    const weeks = assetCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 assets");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasAssetCalendarData(populated)).toBe(true);
    expect(hasAssetCalendarData(empty)).toBe(false);
    expect(hasAssetCalendarData(undefined)).toBe(false);
    expect(assetCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(assetCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(ASSET_CALENDAR_LIMITS).toEqual([7, 30, 90]);
  });

  it("builds hook options from project/type/page filters and shares type chips", () => {
    expect(buildAssetCalendarOptions("project-1", "video", 7)).toEqual({
      projectId: "project-1",
      type: "video",
      limit: 7,
    });
    expect(buildAssetCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
    expect(ASSET_CALENDAR_TYPE_FILTERS).toEqual([undefined, ...ASSET_TYPES]);
    expect(assetCalendarTypeChipLabel(undefined)).toBe("All");
    expect(assetCalendarTypeChipLabel("model3d")).toBe("Model 3D");
  });
});

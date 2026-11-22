import { describe, expect, it } from "vitest";
import type { ExtensionCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  EXTENSION_CALENDAR_LIMITS,
  EXTENSION_CALENDAR_STATUS_FILTERS,
  EXTENSION_CALENDAR_TYPE_FILTERS,
  buildExtensionCalendarOptions,
  calendarCellColor,
  extensionCalendarDayRows,
  extensionCalendarGeneratedAtLabel,
  extensionCalendarHeadlineCards,
  extensionCalendarHeatmapWeeks,
  extensionCalendarStatusFilterLabel,
  extensionCalendarTypeFilterLabel,
  extensionCalendarTypeRows,
  hasExtensionCalendarData,
} from "./extensionCalendarHelpers";
import { extensionFeedTypeTone } from "./extensionFeedHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: ExtensionCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_type: [
        { type: "capability", count: 2 },
        { type: "ui", count: 2 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_type: [{ type: "provider", count: 2 }],
    },
  ],
  total: 2,
  total_extensions: 6,
  by_type: [
    { type: "capability", count: 2 },
    { type: "ui", count: 2 },
    { type: "provider", count: 2 },
  ],
  newest_extension_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: ExtensionCalendar = {
  days: [],
  total: 0,
  total_extensions: 0,
  by_type: [],
  newest_extension_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("extension calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest-install signals", () => {
    const cards = extensionCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "installations", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(extensionCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills capability/ui/provider/runtime/bundle type rows in canonical order with shares and tones", () => {
    const rows = extensionCalendarTypeRows(populated);
    expect(rows.map((row) => row.type)).toEqual(["capability", "ui", "provider", "runtime", "bundle"]);
    expect(rows[0]?.label).toBe("Capability");
    expect(rows[0]?.count).toBe(2);
    expect(rows[3]?.count).toBe(0);
    expect(rows[0]?.percent).toBe(33);
    expect(rows[0]?.fraction).toBeCloseTo(2 / 6);
    expect(rows[0]?.tone).toBe(extensionFeedTypeTone("capability"));
    expect(extensionCalendarTypeRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("projects newest-first active days with per-type stacked segments", () => {
    const rows = extensionCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.type)).toEqual(["capability", "ui"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.type)).toEqual(["provider"]);
  });

  it("ignores malformed days and non-positive type buckets", () => {
    const rows = extensionCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_type: [{ type: "ui", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = extensionCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 installations");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single installation cell", () => {
    const lastWeek = extensionCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_extensions: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 installation",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasExtensionCalendarData(populated)).toBe(true);
    expect(hasExtensionCalendarData(empty)).toBe(false);
    expect(hasExtensionCalendarData(undefined)).toBe(false);
    expect(extensionCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(extensionCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(EXTENSION_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(EXTENSION_CALENDAR_TYPE_FILTERS).toEqual([
      undefined, "capability", "ui", "provider", "runtime", "bundle",
    ]);
    expect(EXTENSION_CALENDAR_STATUS_FILTERS).toEqual([
      undefined, "installed", "enabled", "disabled", "update_available",
    ]);
    expect(extensionCalendarTypeFilterLabel(undefined)).toBe("All");
    expect(extensionCalendarTypeFilterLabel("capability")).toBe("Capability");
    expect(extensionCalendarStatusFilterLabel(undefined)).toBe("All");
    expect(extensionCalendarStatusFilterLabel("enabled")).toBe("Enabled");
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("builds hook options from type/status scopes and page size", () => {
    expect(buildExtensionCalendarOptions("capability", "enabled", 7)).toEqual({
      type: "capability",
      status: "enabled",
      limit: 7,
    });
    expect(buildExtensionCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
  });
});

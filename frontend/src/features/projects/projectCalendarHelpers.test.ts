import { describe, expect, it } from "vitest";
import type { ProjectCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  PROJECT_CALENDAR_LIFECYCLE_FILTERS,
  PROJECT_CALENDAR_LIMITS,
  SEGMENT_TONE_INTENSITY,
  buildProjectCalendarOptions,
  calendarCellColor,
  hasProjectCalendarData,
  projectCalendarDayRows,
  projectCalendarGeneratedAtLabel,
  projectCalendarHeadlineCards,
  projectCalendarHeatmapWeeks,
  projectCalendarLifecycleChipLabel,
  projectCalendarLifecycleRows,
} from "./projectCalendarHelpers";
import { projectFeedLifecycleTone } from "./projectFeedHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: ProjectCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_lifecycle: [
        { lifecycle: "active", count: 3 },
        { lifecycle: "archived", count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_lifecycle: [{ lifecycle: "archived", count: 2 }],
    },
  ],
  total: 2,
  total_projects: 6,
  by_lifecycle: [
    { lifecycle: "active", count: 3 },
    { lifecycle: "archived", count: 3 },
  ],
  newest_project_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: ProjectCalendar = {
  days: [],
  total: 0,
  total_projects: 0,
  by_lifecycle: [],
  newest_project_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("project calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = projectCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "projects", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(projectCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills active/archived rows in canonical order with shares and tones", () => {
    const rows = projectCalendarLifecycleRows(populated);
    expect(rows.map((row) => row.lifecycle)).toEqual(["active", "archived"]);
    expect(rows[0]?.label).toBe("Active");
    expect(rows[0]?.count).toBe(3);
    expect(rows[0]?.percent).toBe(50);
    expect(rows[0]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.tone).toBe(projectFeedLifecycleTone("active"));
    expect(rows[1]?.label).toBe("Archived");
    expect(rows[1]?.tone).toBe(projectFeedLifecycleTone("archived"));
    expect(projectCalendarLifecycleRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("tolerates malformed lifecycle buckets when deriving the legend", () => {
    const rows = projectCalendarLifecycleRows({
      ...populated,
      by_lifecycle: [
        { lifecycle: "active", count: 2 },
        { lifecycle: "unknown" as "active", count: 99 },
        { lifecycle: "archived", count: -1 },
      ],
    });
    expect(rows.map((row) => row.count)).toEqual([2, 0]);
  });

  it("projects newest-first active days with per-lifecycle stacked segments", () => {
    const rows = projectCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.lifecycle)).toEqual(["active", "archived"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.lifecycle)).toEqual(["archived"]);
  });

  it("ignores malformed days and non-positive lifecycle buckets", () => {
    const rows = projectCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_lifecycle: [{ lifecycle: "active", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = projectCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 projects");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single project cell", () => {
    const lastWeek = projectCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_projects: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 project",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasProjectCalendarData(populated)).toBe(true);
    expect(hasProjectCalendarData(empty)).toBe(false);
    expect(hasProjectCalendarData(undefined)).toBe(false);
    expect(projectCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(projectCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(PROJECT_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(calendarCellColor(0)).toBeTruthy();
    expect(SEGMENT_TONE_INTENSITY.success).toBeGreaterThan(0);
  });

  it("exposes canonical lifecycle filter chips with human-readable labels", () => {
    expect(PROJECT_CALENDAR_LIFECYCLE_FILTERS).toEqual([undefined, "active", "archived"]);
    expect(projectCalendarLifecycleChipLabel(undefined)).toBe("All");
    expect(projectCalendarLifecycleChipLabel("active")).toBe("Active");
    expect(projectCalendarLifecycleChipLabel("archived")).toBe("Archived");
  });

  it("builds hook options from org/lifecycle/page filters", () => {
    expect(buildProjectCalendarOptions("org-1", "archived", 7)).toEqual({
      orgId: "org-1",
      lifecycle: "archived",
      limit: 7,
    });
    expect(buildProjectCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
    expect(buildProjectCalendarOptions("org-1", undefined, 90)).toEqual({
      orgId: "org-1",
      limit: 90,
    });
  });
});

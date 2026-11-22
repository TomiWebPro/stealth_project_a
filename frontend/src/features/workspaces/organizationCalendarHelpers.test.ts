import { describe, expect, it } from "vitest";
import type { OrganizationCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  ORGANIZATION_CALENDAR_LIMITS,
  buildOrganizationCalendarOptions,
  calendarCellColor,
  hasOrganizationCalendarData,
  organizationActivityLabel,
  organizationActivityTone,
  organizationCalendarActivityRows,
  organizationCalendarDayRows,
  organizationCalendarGeneratedAtLabel,
  organizationCalendarHeadlineCards,
  organizationCalendarHeatmapWeeks,
  SEGMENT_TONE_INTENSITY,
} from "./organizationCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: OrganizationCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_activity: [
        { activity: "active", organizations: 3 },
        { activity: "empty", organizations: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_activity: [{ activity: "empty", organizations: 2 }],
    },
  ],
  total: 2,
  total_organizations: 6,
  by_activity: [
    { activity: "active", organizations: 3 },
    { activity: "empty", organizations: 3 },
  ],
  newest_organization_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: OrganizationCalendar = {
  days: [],
  total: 0,
  total_organizations: 0,
  by_activity: [
    { activity: "active", organizations: 0 },
    { activity: "empty", organizations: 0 },
  ],
  newest_organization_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("organization calendar helpers", () => {
  it("labels and tones adoption buckets canonically", () => {
    expect(organizationActivityLabel("active")).toBe("Active");
    expect(organizationActivityLabel("empty")).toBe("Empty");
    expect(organizationActivityTone("active")).toBe("success");
    expect(organizationActivityTone("empty")).toBe("neutral");
  });

  it("offers page-size chips and builds hook options from the selected size", () => {
    expect(ORGANIZATION_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(buildOrganizationCalendarOptions(7)).toEqual({ limit: 7 });
    expect(buildOrganizationCalendarOptions(90)).toEqual({ limit: 90 });
  });

  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = organizationCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "organizations", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zero-filled headline cards for missing snapshots", () => {
    const cards = organizationCalendarHeadlineCards(undefined, NOW);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "—", "—"]);
  });

  it("derives a zero-filled adoption legend with shares", () => {
    const rows = organizationCalendarActivityRows(populated);
    expect(rows.map((row) => [row.activity, row.organizations, row.percent])).toEqual([
      ["active", 3, 50],
      ["empty", 3, 50],
    ]);
    const zeroed = organizationCalendarActivityRows(empty);
    expect(zeroed.every((row) => row.organizations === 0 && row.fraction === 0)).toBe(true);
    expect(organizationCalendarActivityRows(undefined).map((row) => row.organizations)).toEqual([0, 0]);
  });

  it("merges duplicate activity buckets defensively", () => {
    const rows = organizationCalendarActivityRows({
      ...empty,
      by_activity: [
        { activity: "active", organizations: 2 },
        { activity: "active", organizations: 1 },
      ],
    });
    expect(rows[0]?.organizations).toBe(3);
    expect(rows[1]?.organizations).toBe(0);
  });

  it("derives newest-first day rows with stacked per-activity segments", () => {
    const rows = organizationCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBe(1);
    expect(rows[0]?.segments.map((segment) => [segment.activity, segment.organizations])).toEqual([
      ["active", 3],
      ["empty", 1],
    ]);
    expect(rows[1]?.fraction).toBe(0.5);
    expect(rows[1]?.segments.map((segment) => segment.activity)).toEqual(["empty"]);
  });

  it("skips malformed days and tolerates missing snapshots in day rows", () => {
    const rows = organizationCalendarDayRows(
      {
        ...populated,
        days: [
          { date: "bad-date", count: 2 },
          { date: "2026-01-13", count: Number.NaN },
          { date: "2026-01-12", count: 1 },
        ],
      },
      NOW,
    );
    expect(rows.map((row) => row.date)).toEqual(["2026-01-12"]);
    expect(organizationCalendarDayRows(undefined, NOW)).toEqual([]);
  });

  it("builds a Sunday-first heatmap with today/future markers and month labels", () => {
    const weeks = organizationCalendarHeatmapWeeks(populated, NOW, 2);
    expect(weeks).toHaveLength(2);
    expect(weeks[0]?.cells).toHaveLength(7);
    expect(CALENDAR_WEEKDAY_LABELS).toEqual(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
    const todayCell = weeks.flatMap((week) => week.cells).find((cell) => cell.date === "2026-01-15");
    expect(todayCell?.count).toBe(4);
    expect(todayCell?.intensity).toBe(4);
    expect(todayCell?.isToday).toBe(true);
    expect(todayCell?.isFuture).toBe(false);
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 organizations");
    const futureCell = weeks.flatMap((week) => week.cells).find((cell) => cell.date === "2026-01-17");
    expect(futureCell?.isFuture).toBe(true);
    expect(futureCell?.intensity).toBe(0);
    expect(organizationCalendarHeatmapWeeks(undefined, NOW, 1)[0]?.cells.every((c) => c.count === 0)).toBe(true);
  });

  it("detects data and renders a generated-at footer label", () => {
    expect(hasOrganizationCalendarData(populated)).toBe(true);
    expect(hasOrganizationCalendarData(empty)).toBe(false);
    expect(hasOrganizationCalendarData(undefined)).toBe(false);
    expect(organizationCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(organizationCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("reuses the shared heatmap palette for segment tones", () => {
    expect(SEGMENT_TONE_INTENSITY.success).toBe(4);
    expect(SEGMENT_TONE_INTENSITY.neutral).toBe(1);
    expect(calendarCellColor(0)).not.toBe(calendarCellColor(4));
  });
});

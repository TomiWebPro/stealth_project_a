import { describe, expect, it } from "vitest";
import type { CollaborationCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  COLLABORATION_CALENDAR_LIMITS,
  COLLABORATION_CALENDAR_SIGNAL_FILTERS,
  buildCollaborationCalendarOptions,
  calendarCellColor,
  collaborationCalendarDayRows,
  collaborationCalendarGeneratedAtLabel,
  collaborationCalendarHeadlineCards,
  collaborationCalendarHeatmapWeeks,
  collaborationCalendarKindRows,
  collaborationCalendarSignalChipLabel,
  hasCollaborationCalendarData,
} from "./collaborationCalendarHelpers";
import { collaborationSignalTone } from "./collaborationFeedHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: CollaborationCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_kind: [
        { kind: "presence", count: 2 },
        { kind: "comment", count: 2 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_kind: [{ kind: "comment", count: 2 }],
    },
  ],
  total: 2,
  total_signals: 6,
  by_kind: [
    { kind: "presence", count: 3 },
    { kind: "comment", count: 3 },
  ],
  newest_signal_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: CollaborationCalendar = {
  days: [],
  total: 0,
  total_signals: 0,
  by_kind: [],
  newest_signal_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("collaboration calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = collaborationCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "signals", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(collaborationCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills presence/comment kind rows in canonical order with shares and tones", () => {
    const rows = collaborationCalendarKindRows(populated);
    expect(rows.map((row) => row.kind)).toEqual(["presence", "comment"]);
    expect(rows.map((row) => row.label)).toEqual(["Presence", "Comment"]);
    expect(rows[0]?.count).toBe(3);
    expect(rows[0]?.percent).toBe(50);
    expect(rows[0]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.tone).toBe(collaborationSignalTone("presence"));
    expect(collaborationCalendarKindRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("ignores negative and non-numeric kind buckets defensively", () => {
    const rows = collaborationCalendarKindRows({
      ...populated,
      by_kind: [
        { kind: "presence", count: -5 },
        { kind: "comment", count: Number.NaN },
      ],
    });
    expect(rows.every((row) => row.count === 0)).toBe(true);
  });

  it("projects newest-first active days with per-kind stacked segments", () => {
    const rows = collaborationCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.kind)).toEqual(["presence", "comment"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.kind)).toEqual(["comment"]);
  });

  it("ignores malformed days and non-positive kind buckets", () => {
    const rows = collaborationCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_kind: [{ kind: "presence", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = collaborationCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 signals");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single signal cell", () => {
    const lastWeek = collaborationCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_signals: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 signal",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasCollaborationCalendarData(populated)).toBe(true);
    expect(hasCollaborationCalendarData(empty)).toBe(false);
    expect(hasCollaborationCalendarData(undefined)).toBe(false);
    expect(collaborationCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(collaborationCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(COLLABORATION_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(COLLABORATION_CALENDAR_SIGNAL_FILTERS).toEqual([undefined, "presence", "comment"]);
    expect(collaborationCalendarSignalChipLabel(undefined)).toBe("All");
    expect(collaborationCalendarSignalChipLabel("comment")).toBe("Comment");
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("builds hook options from project/signal scopes and page size", () => {
    expect(
      buildCollaborationCalendarOptions("11111111-1111-4111-8111-111111111111", "comment", 7),
    ).toEqual({
      projectId: "11111111-1111-4111-8111-111111111111",
      signal: "comment",
      limit: 7,
    });
    expect(buildCollaborationCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
  });
});

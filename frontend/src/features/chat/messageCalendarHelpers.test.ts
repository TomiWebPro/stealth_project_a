import { describe, expect, it } from "vitest";
import type { MessageCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  MESSAGE_CALENDAR_LIMITS,
  MESSAGE_CALENDAR_ROLE_FILTERS,
  buildMessageCalendarOptions,
  calendarCellColor,
  hasMessageCalendarData,
  messageCalendarDayRows,
  messageCalendarGeneratedAtLabel,
  messageCalendarHeadlineCards,
  messageCalendarHeatmapWeeks,
  messageCalendarRoleRows,
  messageRoleFilterLabel,
} from "./messageCalendarHelpers";
import { MESSAGE_ROLE_TONES } from "./conversationStatsHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: MessageCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_role: [
        { role: "user", count: 3 },
        { role: "assistant", count: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_role: [{ role: "user", count: 2 }],
    },
  ],
  total: 2,
  total_messages: 6,
  by_role: [
    { role: "user", count: 5 },
    { role: "assistant", count: 1 },
  ],
  newest_message_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: MessageCalendar = {
  days: [],
  total: 0,
  total_messages: 0,
  by_role: [],
  newest_message_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("message calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = messageCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "messages", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(messageCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills system/user/assistant/tool role rows in canonical order with shares and tones", () => {
    const rows = messageCalendarRoleRows(populated);
    expect(rows.map((row) => row.role)).toEqual(["system", "user", "assistant", "tool"]);
    expect(rows[0]?.count).toBe(0);
    expect(rows[1]?.label).toBe("User");
    expect(rows[1]?.count).toBe(5);
    expect(rows[1]?.percent).toBe(83);
    expect(rows[1]?.fraction).toBeCloseTo(5 / 6);
    expect(rows[1]?.tone).toBe(MESSAGE_ROLE_TONES.user);
    expect(rows[2]?.count).toBe(1);
    expect(messageCalendarRoleRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("projects newest-first active days with per-role stacked segments", () => {
    const rows = messageCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.role)).toEqual(["user", "assistant"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.role)).toEqual(["user"]);
  });

  it("ignores malformed days and non-positive role buckets", () => {
    const rows = messageCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_role: [{ role: "user", count: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = messageCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 messages");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single message cell", () => {
    const lastWeek = messageCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_messages: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 message",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasMessageCalendarData(populated)).toBe(true);
    expect(hasMessageCalendarData(empty)).toBe(false);
    expect(hasMessageCalendarData(undefined)).toBe(false);
    expect(messageCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(messageCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(MESSAGE_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("exposes canonical role filter chips with human-readable labels", () => {
    expect(MESSAGE_CALENDAR_ROLE_FILTERS).toEqual(["all", "system", "user", "assistant", "tool"]);
    expect(messageRoleFilterLabel("all")).toBe("All");
    expect(messageRoleFilterLabel("assistant")).toBe("Assistant");
  });

  it("builds hook options from conversation/project/role/page filters", () => {
    expect(buildMessageCalendarOptions("conv-1", "project-1", "user", 7)).toEqual({
      conversationId: "conv-1",
      projectId: "project-1",
      role: "user",
      limit: 7,
    });
    expect(buildMessageCalendarOptions(undefined, "project-1", "all", 30)).toEqual({
      projectId: "project-1",
      limit: 30,
    });
    expect(buildMessageCalendarOptions(undefined, undefined, "all", 90)).toEqual({ limit: 90 });
  });
});

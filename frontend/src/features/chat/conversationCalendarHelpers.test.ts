import { describe, expect, it } from "vitest";
import type { ConversationCalendar } from "../../lib/types";
import {
  CONVERSATION_CALENDAR_LIMITS,
  CALENDAR_WEEKDAY_LABELS,
  buildConversationCalendarOptions,
  calendarCellColor,
  conversationCalendarDayRows,
  conversationCalendarGeneratedAtLabel,
  conversationCalendarHeadlineCards,
  conversationCalendarHeatmapWeeks,
  conversationCalendarRoleRows,
  hasConversationCalendarData,
} from "./conversationCalendarHelpers";
import { MESSAGE_ROLE_TONES } from "./conversationStatsHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: ConversationCalendar = {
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
  total_conversations: 6,
  by_role: [
    { role: "user", count: 5 },
    { role: "assistant", count: 1 },
  ],
  newest_conversation_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: ConversationCalendar = {
  days: [],
  total: 0,
  total_conversations: 0,
  by_role: [],
  newest_conversation_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("conversation calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = conversationCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "conversations", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(conversationCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills system/user/assistant/tool role rows in canonical order with shares and tones", () => {
    const rows = conversationCalendarRoleRows(populated);
    expect(rows.map((row) => row.role)).toEqual(["system", "user", "assistant", "tool"]);
    expect(rows[0]?.count).toBe(0);
    expect(rows[1]?.label).toBe("User");
    expect(rows[1]?.count).toBe(5);
    expect(rows[1]?.percent).toBe(83);
    expect(rows[1]?.fraction).toBeCloseTo(5 / 6);
    expect(rows[1]?.tone).toBe(MESSAGE_ROLE_TONES.user);
    expect(rows[2]?.count).toBe(1);
    expect(conversationCalendarRoleRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("projects newest-first active days with per-role stacked segments", () => {
    const rows = conversationCalendarDayRows(populated, NOW);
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
    const rows = conversationCalendarDayRows({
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
    const weeks = conversationCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 conversations");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single conversation cell", () => {
    const lastWeek = conversationCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_conversations: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 conversation",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasConversationCalendarData(populated)).toBe(true);
    expect(hasConversationCalendarData(empty)).toBe(false);
    expect(hasConversationCalendarData(undefined)).toBe(false);
    expect(conversationCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(conversationCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(CONVERSATION_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("builds hook options from project/page filters", () => {
    expect(buildConversationCalendarOptions("project-1", 7)).toEqual({
      projectId: "project-1",
      limit: 7,
    });
    expect(buildConversationCalendarOptions(undefined, 30)).toEqual({ limit: 30 });
  });
});

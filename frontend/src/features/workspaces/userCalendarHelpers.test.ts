import { describe, expect, it } from "vitest";
import type { UserCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  SEGMENT_TONE_INTENSITY,
  USER_CALENDAR_LIMITS,
  buildUserCalendarOptions,
  calendarCellColor,
  hasUserCalendarData,
  userAvatarLabel,
  userAvatarTone,
  userCalendarAvatarRows,
  userCalendarDayRows,
  userCalendarGeneratedAtLabel,
  userCalendarHeadlineCards,
  userCalendarHeatmapWeeks,
} from "./userCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: UserCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_avatar: [
        { avatar: "with_avatar", users: 3 },
        { avatar: "without_avatar", users: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_avatar: [{ avatar: "without_avatar", users: 2 }],
    },
  ],
  total: 2,
  total_users: 6,
  total_memberships: 9,
  with_avatar: 3,
  by_avatar: [
    { avatar: "with_avatar", users: 3 },
    { avatar: "without_avatar", users: 3 },
  ],
  newest_user_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: UserCalendar = {
  days: [],
  total: 0,
  total_users: 0,
  total_memberships: 0,
  with_avatar: 0,
  by_avatar: [
    { avatar: "with_avatar", users: 0 },
    { avatar: "without_avatar", users: 0 },
  ],
  newest_user_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("user calendar helpers", () => {
  it("labels and tones avatar buckets canonically", () => {
    expect(userAvatarLabel("with_avatar")).toBe("With avatar");
    expect(userAvatarLabel("without_avatar")).toBe("Without avatar");
    expect(userAvatarTone("with_avatar")).toBe("success");
    expect(userAvatarTone("without_avatar")).toBe("neutral");
  });

  it("offers page-size chips and builds hook options with an optional org scope", () => {
    expect(USER_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(buildUserCalendarOptions(7)).toEqual({ limit: 7 });
    expect(buildUserCalendarOptions(90)).toEqual({ limit: 90 });
    expect(buildUserCalendarOptions(30, "org-1")).toEqual({ limit: 30, orgId: "org-1" });
  });

  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = userCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "accounts", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[1]?.hint).toBe("9 memberships in scope");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zero-filled headline cards for missing snapshots", () => {
    const cards = userCalendarHeadlineCards(undefined, NOW);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "—", "—"]);
    expect(cards[1]?.hint).toBe("0 memberships in scope");
  });

  it("derives a zero-filled avatar-coverage legend with shares", () => {
    const rows = userCalendarAvatarRows(populated);
    expect(rows.map((row) => [row.avatar, row.users, row.percent])).toEqual([
      ["with_avatar", 3, 50],
      ["without_avatar", 3, 50],
    ]);
    const zeroed = userCalendarAvatarRows(empty);
    expect(zeroed.every((row) => row.users === 0 && row.fraction === 0)).toBe(true);
    expect(userCalendarAvatarRows(undefined).map((row) => row.users)).toEqual([0, 0]);
  });

  it("merges duplicate avatar buckets defensively", () => {
    const rows = userCalendarAvatarRows({
      ...empty,
      by_avatar: [
        { avatar: "with_avatar", users: 2 },
        { avatar: "with_avatar", users: 1 },
      ],
    });
    expect(rows[0]?.users).toBe(3);
    expect(rows[1]?.users).toBe(0);
  });

  it("derives newest-first day rows with stacked per-avatar segments", () => {
    const rows = userCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBe(1);
    expect(rows[0]?.segments.map((segment) => [segment.avatar, segment.users])).toEqual([
      ["with_avatar", 3],
      ["without_avatar", 1],
    ]);
    expect(rows[1]?.fraction).toBe(0.5);
    expect(rows[1]?.segments.map((segment) => segment.avatar)).toEqual(["without_avatar"]);
  });

  it("skips malformed days and tolerates missing snapshots in day rows", () => {
    const rows = userCalendarDayRows(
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
    expect(userCalendarDayRows(undefined, NOW)).toEqual([]);
  });

  it("builds a Sunday-first heatmap with today/future markers and month labels", () => {
    const weeks = userCalendarHeatmapWeeks(populated, NOW, 2);
    expect(weeks).toHaveLength(2);
    expect(weeks[0]?.cells).toHaveLength(7);
    expect(CALENDAR_WEEKDAY_LABELS).toEqual(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
    const todayCell = weeks.flatMap((week) => week.cells).find((cell) => cell.date === "2026-01-15");
    expect(todayCell?.count).toBe(4);
    expect(todayCell?.intensity).toBe(4);
    expect(todayCell?.isToday).toBe(true);
    expect(todayCell?.isFuture).toBe(false);
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 accounts");
    const singular = userCalendarHeatmapWeeks(
      { ...populated, days: [{ date: "2026-01-15", count: 1 }] },
      NOW,
      1,
    );
    expect(singular[0]?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 account",
    );
    const futureCell = weeks.flatMap((week) => week.cells).find((cell) => cell.date === "2026-01-17");
    expect(futureCell?.isFuture).toBe(true);
    expect(futureCell?.intensity).toBe(0);
    expect(userCalendarHeatmapWeeks(undefined, NOW, 1)[0]?.cells.every((c) => c.count === 0)).toBe(true);
  });

  it("detects data and renders a generated-at footer label", () => {
    expect(hasUserCalendarData(populated)).toBe(true);
    expect(hasUserCalendarData(empty)).toBe(false);
    expect(hasUserCalendarData(undefined)).toBe(false);
    expect(userCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(userCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("reuses the shared heatmap palette for segment tones", () => {
    expect(SEGMENT_TONE_INTENSITY.success).toBe(4);
    expect(SEGMENT_TONE_INTENSITY.neutral).toBe(1);
    expect(calendarCellColor(0)).not.toBe(calendarCellColor(4));
  });
});

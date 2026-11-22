import { describe, expect, it } from "vitest";
import type { MembershipCalendar } from "../../lib/types";
import {
  CALENDAR_WEEKDAY_LABELS,
  MEMBERSHIP_CALENDAR_LIMITS,
  MEMBERSHIP_CALENDAR_ROLE_FILTERS,
  buildMembershipCalendarOptions,
  calendarCellColor,
  hasMembershipCalendarData,
  membershipCalendarDayRows,
  membershipCalendarGeneratedAtLabel,
  membershipCalendarHeadlineCards,
  membershipCalendarHeatmapWeeks,
  membershipCalendarRoleFilterLabel,
  membershipCalendarRoleRows,
} from "./membershipCalendarHelpers";
import { membershipFeedRole } from "./membershipFeedHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const populated: MembershipCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_role: [
        { role: "owner", members: 2 },
        { role: "member", members: 2 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_role: [{ role: "admin", members: 2 }],
    },
  ],
  total: 2,
  total_memberships: 6,
  by_role: [
    { role: "owner", members: 2 },
    { role: "admin", members: 2 },
    { role: "member", members: 2 },
  ],
  newest_membership_at: "2026-01-15T11:30:00Z",
  generated_at: "2026-01-15T11:59:30Z",
};

const empty: MembershipCalendar = {
  days: [],
  total: 0,
  total_memberships: 0,
  by_role: [],
  newest_membership_at: null,
  generated_at: "2026-01-15T12:00:00Z",
};

describe("membership calendar helpers", () => {
  it("derives headline cards including active-day, busiest-day and newest signals", () => {
    const cards = membershipCalendarHeadlineCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "memberships", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("2");
    expect(cards[1]?.value).toBe("6");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("30 minutes ago");
  });

  it("returns zeroed headline cards for a missing snapshot", () => {
    expect(membershipCalendarHeadlineCards(undefined, NOW).map((card) => card.value)).toEqual([
      "0", "0", "—", "—",
    ]);
  });

  it("zero-fills owner/admin/member/viewer role rows in canonical order with shares and tones", () => {
    const rows = membershipCalendarRoleRows(populated);
    expect(rows.map((row) => row.role)).toEqual(["owner", "admin", "member", "viewer"]);
    expect(rows[0]?.label).toBe("Owner");
    expect(rows[0]?.members).toBe(2);
    expect(rows[3]?.members).toBe(0);
    expect(rows[0]?.percent).toBe(33);
    expect(rows[0]?.fraction).toBeCloseTo(2 / 6);
    expect(rows[0]?.tone).toBe(membershipFeedRole("owner").tone);
    expect(membershipCalendarRoleRows(undefined).every((row) => row.members === 0)).toBe(true);
  });

  it("projects newest-first active days with per-role stacked segments", () => {
    const rows = membershipCalendarDayRows(populated, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14"]);
    expect(rows[0]?.dateLabel).toBe("Jan 15, 2026");
    expect(rows[0]?.count).toBe(4);
    expect(rows[0]?.fraction).toBeCloseTo(1);
    expect(rows[1]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments.map((segment) => segment.role)).toEqual(["owner", "member"]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.5);
    expect(rows[0]?.segments[0]?.color).toBeTruthy();
    expect(rows[1]?.segments.map((segment) => segment.role)).toEqual(["admin"]);
  });

  it("ignores malformed days and non-positive role buckets", () => {
    const rows = membershipCalendarDayRows({
      ...populated,
      days: [
        { date: "bad", count: 99 },
        { date: "2026-01-13", count: 1, by_role: [{ role: "owner", members: 0 }] },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.date).toBe("2026-01-13");
    expect(rows[0]?.segments).toEqual([]);
  });

  it("builds a Sunday-first 12-week heatmap ending with the current week", () => {
    const weeks = membershipCalendarHeatmapWeeks(populated, NOW);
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
    expect(todayCell?.ariaLabel).toBe("Jan 15, 2026: 4 memberships");
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-16")?.isFuture).toBe(true);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-14")?.intensity).toBe(2);
    expect(CALENDAR_WEEKDAY_LABELS).toHaveLength(7);
  });

  it("uses a singular label for a single membership cell", () => {
    const lastWeek = membershipCalendarHeatmapWeeks(
      { ...empty, days: [{ date: "2026-01-15", count: 1 }], total: 1, total_memberships: 1 },
      NOW,
    ).at(-1);
    expect(lastWeek?.cells.find((cell) => cell.date === "2026-01-15")?.ariaLabel).toBe(
      "Jan 15, 2026: 1 membership",
    );
  });

  it("detects empty snapshots and parses the generated-at footer", () => {
    expect(hasMembershipCalendarData(populated)).toBe(true);
    expect(hasMembershipCalendarData(empty)).toBe(false);
    expect(hasMembershipCalendarData(undefined)).toBe(false);
    expect(membershipCalendarGeneratedAtLabel(populated, NOW)).toBe("30 seconds ago");
    expect(membershipCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(MEMBERSHIP_CALENDAR_LIMITS).toEqual([7, 30, 90]);
    expect(MEMBERSHIP_CALENDAR_ROLE_FILTERS).toEqual([undefined, "owner", "admin", "member", "viewer"]);
    expect(membershipCalendarRoleFilterLabel(undefined)).toBe("All roles");
    expect(membershipCalendarRoleFilterLabel("owner")).toBe("Owner");
    expect(calendarCellColor(0)).toBeTruthy();
  });

  it("builds hook options from org/role scopes and page size", () => {
    expect(
      buildMembershipCalendarOptions("11111111-1111-4111-8111-111111111111", "admin", 7),
    ).toEqual({
      orgId: "11111111-1111-4111-8111-111111111111",
      role: "admin",
      limit: 7,
    });
    expect(buildMembershipCalendarOptions(undefined, undefined, 30)).toEqual({ limit: 30 });
  });
});

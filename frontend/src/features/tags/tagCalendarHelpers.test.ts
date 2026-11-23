import { describe, expect, it } from "vitest";
import type { TagCalendar } from "../../lib/types";
import {
  TAG_CALENDAR_LIMITS,
  buildTagCalendarOptions,
  hasTagCalendarData,
  tagCalendarDayRows,
  tagCalendarGeneratedAtLabel,
  tagCalendarHeadlineCards,
  tagCalendarHeatmapWeeks,
  tagCalendarProjectLabel,
  tagCalendarProjectRows,
} from "./tagCalendarHelpers";

const NOW = Date.parse("2026-01-15T12:00:00Z");

const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";

const calendar: TagCalendar = {
  days: [
    {
      date: "2026-01-15",
      count: 4,
      by_project: [
        { project_id: P1, tags: 3 },
        { project_id: P2, tags: 1 },
      ],
    },
    {
      date: "2026-01-14",
      count: 2,
      by_project: [
        { project_id: P1, tags: 1 },
        { project_id: P2, tags: 1 },
      ],
    },
    { date: "2025-12-20", count: 1, by_project: [{ project_id: P2, tags: 1 }] },
    { date: "not-a-day", count: 9 },
  ],
  total: 3,
  total_tags: 7,
  by_project: [
    { project_id: P1, tags: 4 },
    { project_id: P2, tags: 3 },
  ],
  newest_tag_at: "2026-01-15T09:00:00Z",
  generated_at: "2026-01-15T11:00:00Z",
};

describe("buildTagCalendarOptions", () => {
  it("omits the project scope when unscoped and includes it otherwise", () => {
    expect(buildTagCalendarOptions(undefined, 30)).toEqual({ limit: 30 });
    expect(buildTagCalendarOptions(P1, 7)).toEqual({ projectId: P1, limit: 7 });
  });
});

describe("page-size constants", () => {
  it("offers three page sizes", () => {
    expect(TAG_CALENDAR_LIMITS).toEqual([7, 30, 90]);
  });
});

describe("tagCalendarProjectLabel", () => {
  it("shortens long ids and falls back for missing values", () => {
    expect(tagCalendarProjectLabel(P1)).toBe("11111111…");
    expect(tagCalendarProjectLabel("short")).toBe("short");
    expect(tagCalendarProjectLabel(undefined)).toBe("Unknown");
    expect(tagCalendarProjectLabel("")).toBe("Unknown");
  });
});

describe("tagCalendarHeadlineCards", () => {
  it("derives whole-scope cards with busiest-day and newest-tag signals", () => {
    const cards = tagCalendarHeadlineCards(calendar, NOW);
    expect(cards.map((card) => card.key)).toEqual(["days", "tags", "busiest", "newest"]);
    expect(cards[0]?.value).toBe("3");
    expect(cards[1]?.value).toBe("7");
    expect(cards[2]?.value).toBe("4");
    expect(cards[3]?.value).toBe("3 hours ago");
  });

  it("returns zero-filled, render-safe values for a missing snapshot", () => {
    const cards = tagCalendarHeadlineCards(undefined, NOW);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "—", "—"]);
  });

  it("skips malformed days when computing the busiest day", () => {
    const cards = tagCalendarHeadlineCards(
      { ...calendar, days: [{ date: "nope", count: 99 }] },
      NOW,
    );
    expect(cards[0]?.value).toBe("3");
    expect(cards[2]?.value).toBe("—");
  });
});

describe("tagCalendarProjectRows", () => {
  it("returns whole-scope per-project rows sorted by tags then id", () => {
    const rows = tagCalendarProjectRows(calendar);
    expect(rows.map((row) => row.projectId)).toEqual([P1, P2]);
    expect(rows.map((row) => row.tags)).toEqual([4, 3]);
    expect(rows[0]?.label).toBe("11111111…");
    expect(rows[0]?.percent).toBe(57);
    expect(rows[1]?.percent).toBe(43);
    expect(rows[0]?.color).toMatch(/^rgba\(/);
  });

  it("deduplicates repeated buckets and tolerates a missing snapshot", () => {
    const rows = tagCalendarProjectRows({
      ...calendar,
      by_project: [
        { project_id: P1, tags: 1 },
        { project_id: P1, tags: 2 },
        { project_id: "", tags: 5 },
        { project_id: P2, tags: Number.NaN },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ projectId: P1, tags: 3 });
    expect(tagCalendarProjectRows(undefined)).toEqual([]);
  });
});

describe("tagCalendarDayRows", () => {
  it("maps active days with stacked per-project segments, skipping malformed data", () => {
    const rows = tagCalendarDayRows(calendar, NOW);
    expect(rows.map((row) => row.date)).toEqual(["2026-01-15", "2026-01-14", "2025-12-20"]);
    expect(rows[0]).toMatchObject({ count: 4, dateLabel: "Jan 15, 2026", fraction: 1 });
    expect(rows[0]?.segments.map((segment) => segment.projectId)).toEqual([P1, P2]);
    expect(rows[0]?.segments[0]?.fraction).toBeCloseTo(0.75);
    expect(rows[2]?.fraction).toBeCloseTo(0.25);
  });

  it("returns no rows when there are no valid active days", () => {
    expect(tagCalendarDayRows(undefined, NOW)).toEqual([]);
    expect(tagCalendarDayRows({ ...calendar, days: undefined }, NOW)).toEqual([]);
  });

  it("produces segments with render-safe colours and tones", () => {
    const [row] = tagCalendarDayRows(calendar, NOW);
    for (const segment of row?.segments ?? []) {
      expect(segment.color).toMatch(/^rgba\(/);
      expect(["neutral", "accent", "success", "warning", "danger", "info"]).toContain(segment.tone);
    }
  });
});

describe("tagCalendarHeatmapWeeks", () => {
  it("builds 12 Sunday-first weeks ending with the current week", () => {
    const weeks = tagCalendarHeatmapWeeks(calendar, NOW, 2);
    expect(weeks).toHaveLength(2);
    expect(weeks[0]?.cells).toHaveLength(7);
    const allCells = weeks.flatMap((week) => week.cells);
    const jan15 = allCells.find((cell) => cell.date === "2026-01-15");
    expect(jan15).toMatchObject({ count: 4, intensity: 4, isToday: true, isFuture: false });
    expect(allCells.find((cell) => cell.date === "2025-12-20")).toBeUndefined();
  });

  it("marks future days as zero-intensity and tolerates a missing snapshot", () => {
    const weeks = tagCalendarHeatmapWeeks(undefined, NOW, 1);
    const allCells = weeks.flatMap((week) => week.cells);
    expect(allCells.every((cell) => cell.count === 0 && cell.intensity === 0)).toBe(true);
    expect(allCells.find((cell) => cell.isFuture)?.intensity).toBe(0);
  });
});

describe("hasTagCalendarData", () => {
  it("detects populated and empty snapshots", () => {
    expect(hasTagCalendarData(calendar)).toBe(true);
    expect(hasTagCalendarData({ ...calendar, total: 0, total_tags: 0 })).toBe(false);
    expect(hasTagCalendarData(undefined)).toBe(false);
  });
});

describe("tagCalendarGeneratedAtLabel", () => {
  it("formats the generated-at timestamp and tolerates missing values", () => {
    expect(tagCalendarGeneratedAtLabel(calendar, NOW)).toBe("1 hour ago");
    expect(tagCalendarGeneratedAtLabel(undefined, NOW)).toBe("");
  });
});

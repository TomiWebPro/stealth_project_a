import { describe, expect, it } from "vitest";
import { WORKSPACE_CALENDAR_DOMAINS } from "../../lib/workspaceCalendar";
import type {
  WorkspaceCalendar,
  WorkspaceCalendarDay,
  WorkspaceCalendarDomain,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceCalendarOptions,
  hasWorkspaceCalendarData,
  WORKSPACE_CALENDAR_DAY_LIMITS,
  WORKSPACE_CALENDAR_DEFAULT_DAYS,
  WORKSPACE_CALENDAR_DOMAIN_FILTERS,
  WORKSPACE_CALENDAR_WEEKDAY_LABELS,
  workspaceCalendarCards,
  workspaceCalendarCellColor,
  workspaceCalendarDateLabel,
  workspaceCalendarDayRows,
  workspaceCalendarDomainChipLabel,
  workspaceCalendarDomainLabel,
  workspaceCalendarDomainRows,
  workspaceCalendarDomainTone,
  workspaceCalendarEmptyDescription,
  workspaceCalendarGeneratedAtLabel,
  workspaceCalendarHeatmapWeeks,
  workspaceCalendarIntensity,
  workspaceCalendarRelativeLabel,
} from "./workspaceCalendarHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const PROJECT_ID = "11111111-1111-4111-8111-111111111111";

function day(overrides: Partial<WorkspaceCalendarDay> = {}): WorkspaceCalendarDay {
  return {
    date: "2026-11-25",
    count: 8,
    by_domain: [
      { domain: "job", count: 5 },
      { domain: "asset", count: 3 },
    ],
    ...overrides,
  };
}

function calendar(overrides: Partial<WorkspaceCalendar> = {}): WorkspaceCalendar {
  return {
    days: [day()],
    total: 2,
    total_events: 12,
    by_domain: [
      { domain: "job", count: 8 },
      { domain: "asset", count: 4 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("workspaceCalendar domain metadata", () => {
  it("exposes all 23 domains in canonical order plus the all-domains sentinel", () => {
    expect(WORKSPACE_CALENDAR_DOMAINS).toHaveLength(23);
    expect(WORKSPACE_CALENDAR_DOMAIN_FILTERS[0]).toBeUndefined();
    expect(WORKSPACE_CALENDAR_DOMAIN_FILTERS.slice(1)).toEqual([...WORKSPACE_CALENDAR_DOMAINS]);
  });

  it("labels and tones every canonical domain and falls back for unknown values", () => {
    for (const domain of WORKSPACE_CALENDAR_DOMAINS) {
      expect(workspaceCalendarDomainLabel(domain)).not.toBe("Other");
      expect(workspaceCalendarDomainTone(domain)).toBeTruthy();
    }
    expect(workspaceCalendarDomainLabel("bogus" as WorkspaceCalendarDomain)).toBe("Other");
    expect(workspaceCalendarDomainTone("bogus" as WorkspaceCalendarDomain)).toBe("neutral");
    expect(workspaceCalendarDomainChipLabel(undefined)).toBe("All domains");
    expect(workspaceCalendarDomainChipLabel("job")).toBe("Jobs");
  });

  it("keeps page-size chips inside the endpoint day bound", () => {
    expect(WORKSPACE_CALENDAR_DAY_LIMITS).toEqual([7, 30, 90]);
    expect(WORKSPACE_CALENDAR_DEFAULT_DAYS).toBe(30);
    expect(WORKSPACE_CALENDAR_DAY_LIMITS.every((value) => value >= 1 && value <= 365)).toBe(true);
  });
});

describe("buildWorkspaceCalendarOptions", () => {
  it("omits the domain/project sentinels and defaults the day page", () => {
    expect(buildWorkspaceCalendarOptions(undefined, undefined)).toEqual({
      days: WORKSPACE_CALENDAR_DEFAULT_DAYS,
    });
  });

  it("includes a trimmed project id, a domain filter and an explicit day page", () => {
    expect(buildWorkspaceCalendarOptions("job", `  ${PROJECT_ID}  `, 7)).toEqual({
      domain: "job",
      projectId: PROJECT_ID,
      days: 7,
    });
  });

  it("drops whitespace-only project ids", () => {
    expect(buildWorkspaceCalendarOptions(undefined, "   ", 90)).toEqual({ days: 90 });
  });
});

describe("workspaceCalendarCards", () => {
  it("derives whole-scope counts, busiest day and active-domain coverage", () => {
    const cards = workspaceCalendarCards(calendar({ by_domain: [
      { domain: "job", count: 8 },
      { domain: "asset", count: 4 },
      { domain: "user", count: 0 },
    ] }));
    expect(cards.map((card) => [card.key, card.value])).toEqual([
      ["days", "2"],
      ["events", "12"],
      ["busiest", "8"],
      ["domains", "2/23"],
    ]);
    expect(cards[1]?.hint).toContain("Whole-scope");
  });

  it("returns zero-filled, render-safe cards for undefined and empty snapshots", () => {
    expect(workspaceCalendarCards(undefined).map((card) => card.value)).toEqual([
      "0", "0", "—", "0/23",
    ]);
    expect(workspaceCalendarCards(calendar({ days: [], total: 0, total_events: 0, by_domain: [] }))[2]?.value).toBe("—");
  });
});

describe("workspaceCalendarDomainRows", () => {
  it("zero-fills every canonical domain in deterministic order with shares", () => {
    const rows = workspaceCalendarDomainRows(calendar());
    expect(rows).toHaveLength(23);
    expect(rows.map((row) => row.domain)).toEqual([...WORKSPACE_CALENDAR_DOMAINS]);
    expect(rows.find((row) => row.domain === "job")).toMatchObject({ count: 8, percent: 67 });
    expect(rows.find((row) => row.domain === "asset")).toMatchObject({ count: 4, percent: 33 });
    expect(rows.filter((row) => row.count === 0)).toHaveLength(21);
    expect(rows.reduce((sum, row) => sum + row.count, 0)).toBe(12);
  });

  it("ignores malformed buckets and tolerates an undefined snapshot", () => {
    const rows = workspaceCalendarDomainRows(calendar({ by_domain: [
      { domain: "job", count: 6 },
      { domain: "bogus" as WorkspaceCalendarDomain, count: 99 },
      { domain: "asset", count: Number.NaN },
    ] }));
    expect(rows.find((row) => row.domain === "job")?.count).toBe(6);
    expect(rows.reduce((sum, row) => sum + row.count, 0)).toBe(6);
    expect(workspaceCalendarDomainRows(undefined).every((row) => row.count === 0 && row.fraction === 0)).toBe(true);
  });
});

describe("workspaceCalendarDayRows", () => {
  it("builds newest-first rows with canonical per-domain stacked segments", () => {
    const rows = workspaceCalendarDayRows(calendar({ days: [
      day({ date: "2026-11-25", count: 12, by_domain: [{ domain: "asset", count: 4 }, { domain: "job", count: 8 }] }),
      day({ date: "2026-11-24", count: 4, by_domain: [{ domain: "job", count: 4 }] }),
    ] }), NOW_MS);
    expect(rows.map((row) => row.date)).toEqual(["2026-11-25", "2026-11-24"]);
    expect(rows[0]?.dateLabel).toBe("Nov 25, 2026");
    expect(rows[0]?.relativeTime).toBe("12 hours ago");
    expect(rows[0]?.fraction).toBe(1);
    expect(rows[1]?.fraction).toBeCloseTo(4 / 12);
    const segments = rows[0]?.segments ?? [];
    expect(segments.map((segment) => segment.domain)).toEqual(["asset", "job"]);
    expect(segments[1]?.fraction).toBeCloseTo(8 / 12);
    expect(segments[1]?.color).toBeTruthy();
  });

  it("skips malformed days and tolerates an undefined snapshot", () => {
    const rows = workspaceCalendarDayRows(calendar({ days: [
      day({ date: "not-a-day", count: 5 }),
      day({ date: "2026-11-25", count: 2, by_domain: [] }),
    ] }), NOW_MS);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.segments).toEqual([]);
    expect(workspaceCalendarDayRows(undefined, NOW_MS)).toEqual([]);
  });
});

describe("heatmap intensity and colour", () => {
  it("buckets 0..4 intensity relative to the busiest day", () => {
    expect(workspaceCalendarIntensity(0, 10)).toBe(0);
    expect(workspaceCalendarIntensity(-2, 10)).toBe(0);
    expect(workspaceCalendarIntensity(2, 10)).toBe(1);
    expect(workspaceCalendarIntensity(5, 10)).toBe(2);
    expect(workspaceCalendarIntensity(7, 10)).toBe(3);
    expect(workspaceCalendarIntensity(8, 10)).toBe(4);
    expect(workspaceCalendarIntensity(10, 10)).toBe(4);
    expect(workspaceCalendarIntensity(5, 0)).toBe(0);
    expect(workspaceCalendarIntensity(Number.NaN, 10)).toBe(0);
  });

  it("maps intensity buckets onto the palette and clamps out-of-range values", () => {
    expect(workspaceCalendarCellColor(0)).toContain("surface-raised");
    expect(workspaceCalendarCellColor(4)).toBe("rgba(16, 185, 129, 1)");
    expect(workspaceCalendarCellColor(99)).toBe(workspaceCalendarCellColor(4));
    expect(workspaceCalendarCellColor(-3)).toBe(workspaceCalendarCellColor(0));
  });
});

describe("workspaceCalendarHeatmapWeeks", () => {
  it("builds Sunday-first weeks with month labels, today/future flags and activity counts", () => {
    const weeks = workspaceCalendarHeatmapWeeks(calendar({ days: [
      day({ date: "2026-11-25", count: 8 }),
      day({ date: "2026-11-23", count: 2 }),
    ] }), NOW_MS, 2);
    expect(weeks).toHaveLength(2);
    expect(weeks.every((week) => week.cells.length === 7)).toBe(true);
    const all = weeks.flatMap((week) => week.cells);
    const today = all.find((cell) => cell.date === "2026-11-25");
    expect(today).toMatchObject({ count: 8, isToday: true, isFuture: false, intensity: 4 });
    expect(today?.ariaLabel).toBe("Nov 25, 2026: 8 events");
    expect(all.find((cell) => cell.date === "2026-11-23")?.count).toBe(2);
    expect(all.some((cell) => cell.isFuture && cell.intensity === 0)).toBe(true);
    expect(weeks.some((week) => week.cells.some((cell) => cell.monthLabel === "Nov"))).toBe(true);
  });

  it("exposes the Sunday-first weekday column labels", () => {
    expect(WORKSPACE_CALENDAR_WEEKDAY_LABELS).toEqual(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  });
});

describe("workspaceCalendar state helpers", () => {
  it("detects populated, empty and missing snapshots", () => {
    expect(hasWorkspaceCalendarData(calendar())).toBe(true);
    expect(hasWorkspaceCalendarData(calendar({ total: 0, total_events: 0 }))).toBe(false);
    expect(hasWorkspaceCalendarData(undefined)).toBe(false);
  });

  it("formats dates, relative times and the generated-at footer defensively", () => {
    expect(workspaceCalendarDateLabel("2026-11-25")).toBe("Nov 25, 2026");
    expect(workspaceCalendarDateLabel("bad")).toBe("");
    expect(workspaceCalendarRelativeLabel(null)).toBe("");
    expect(workspaceCalendarRelativeLabel(NOW, NOW_MS)).toBe(formatRelative(NOW, NOW_MS));
    expect(workspaceCalendarGeneratedAtLabel(calendar(), NOW_MS)).toBe(formatRelative(NOW, NOW_MS));
    expect(workspaceCalendarGeneratedAtLabel(undefined)).toBe("");
  });

  it("scopes the empty-state copy to the active domain and project", () => {
    expect(workspaceCalendarEmptyDescription()).toContain("across the workspace");
    expect(workspaceCalendarEmptyDescription("job", true)).toContain("for jobs");
    expect(workspaceCalendarEmptyDescription("job", true)).toContain("in this project");
  });
});

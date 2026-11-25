import { describe, expect, it } from "vitest";
import { WORKSPACE_DOMAINS, type WorkspaceDomain } from "../../lib/workspaceDomains";
import type {
  WorkspaceWeekday,
  WorkspaceWeekdayCount,
  WorkspaceWeekdayEntry,
  WorkspaceWeekdays,
} from "../../lib/types";
import {
  DEFAULT_WORKSPACE_WEEKDAY_WINDOW,
  WORKSPACE_WEEKDAY_DOMAINS,
  WORKSPACE_WEEKDAY_ORDER,
} from "../../lib/workspaceWeekdays";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceWeekdaysOptions,
  hasWorkspaceWeekdaysData,
  isWorkspaceWeekday,
  normalizeWorkspaceWeekdayWindow,
  WORKSPACE_WEEKDAY_FILTERS,
  WORKSPACE_WEEKDAY_LABELS,
  WORKSPACE_WEEKDAY_NAMES,
  WORKSPACE_WEEKDAY_SHORT_NAMES,
  WORKSPACE_WEEKDAY_WINDOWS,
  workspaceWeekdayLabel,
  workspaceWeekdayShortLabel,
  workspaceWeekdaysActiveDaysLabel,
  workspaceWeekdaysCards,
  workspaceWeekdaysCountLabel,
  workspaceWeekdaysDistribution,
  workspaceWeekdaysDomainChipLabel,
  workspaceWeekdaysEmptyDescription,
  workspaceWeekdaysGeneratedAtLabel,
  workspaceWeekdaysRows,
  workspaceWeekdaysScopeChips,
  workspaceWeekdaysSummary,
  workspaceWeekdaysTopDomains,
  workspaceWeekdaysWindowChipLabel,
} from "./workspaceWeekdaysHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function buckets(counts: readonly number[]): WorkspaceWeekdayCount[] {
  return WORKSPACE_WEEKDAY_ORDER.map((weekday, index) => ({ weekday, count: counts[index] ?? 0 }));
}

function profile(
  domain: WorkspaceDomain,
  counts: readonly number[],
  activeDays: number,
  peak: WorkspaceWeekday | null,
): WorkspaceWeekdayEntry {
  return { domain, by_weekday: buckets(counts), active_days: activeDays, peak_weekday: peak };
}

function snapshot(overrides: Partial<WorkspaceWeekdays> = {}): WorkspaceWeekdays {
  return {
    weekdays: [
      profile("asset", [2, 4, 0, 6, 1, 0, 3], 5, "thu"),
      profile("job", [8, 0, 2, 0, 0, 4, 0], 4, "mon"),
      profile("tag", [0, 0, 0, 0, 0, 0, 0], 0, null),
      profile("conversation", [4, 4, 0, 0, 0, 0, 0], 2, "mon"),
      profile("user", [1, 0, 0, 0, 0, 0, 0], 1, "mon"),
    ],
    total_records: 39,
    busiest_weekday: "mon",
    generated_at: NOW,
    ...overrides,
  };
}

describe("workspace weekday vocabulary and query options", () => {
  it("reuses the canonical 23-domain vocabulary exactly once", () => {
    expect(Object.keys(WORKSPACE_WEEKDAY_LABELS).slice().sort()).toEqual(WORKSPACE_DOMAINS.slice().sort());
    expect(new Set(Object.values(WORKSPACE_WEEKDAY_LABELS)).size).toBe(WORKSPACE_DOMAINS.length);
    expect(WORKSPACE_WEEKDAY_DOMAINS).toEqual(WORKSPACE_DOMAINS);
    expect(WORKSPACE_WEEKDAY_FILTERS).toHaveLength(WORKSPACE_DOMAINS.length + 1);
    expect(WORKSPACE_WEEKDAY_FILTERS[0]).toBeUndefined();
    expect(WORKSPACE_WEEKDAY_FILTERS.slice(1)).toEqual(WORKSPACE_DOMAINS);
    expect(workspaceWeekdaysDomainChipLabel(undefined)).toBe("All domains");
    expect(workspaceWeekdaysDomainChipLabel("conversation")).toBe("Conversations");
  });

  it("labels the complete Monday-first weekday vocabulary", () => {
    expect(WORKSPACE_WEEKDAY_ORDER).toEqual(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);
    expect(Object.keys(WORKSPACE_WEEKDAY_NAMES)).toEqual([...WORKSPACE_WEEKDAY_ORDER]);
    expect(Object.keys(WORKSPACE_WEEKDAY_SHORT_NAMES)).toEqual([...WORKSPACE_WEEKDAY_ORDER]);
    expect(workspaceWeekdayLabel("wed")).toBe("Wednesday");
    expect(workspaceWeekdayShortLabel("sun")).toBe("Sun");
    expect(workspaceWeekdayLabel(null)).toBe("No activity");
    expect(workspaceWeekdayShortLabel(undefined)).toBe("—");
  });

  it("normalizes non-finite, fractional and out-of-range windows", () => {
    expect(normalizeWorkspaceWeekdayWindow(undefined)).toBe(DEFAULT_WORKSPACE_WEEKDAY_WINDOW);
    expect(normalizeWorkspaceWeekdayWindow(Number.NaN)).toBe(90);
    expect(normalizeWorkspaceWeekdayWindow(12.9)).toBe(12);
    expect(normalizeWorkspaceWeekdayWindow(-4)).toBe(1);
    expect(normalizeWorkspaceWeekdayWindow(999)).toBe(365);
    expect(workspaceWeekdaysWindowChipLabel(7)).toBe("7d");
    expect(workspaceWeekdaysWindowChipLabel(0)).toBe("1d");
    expect(WORKSPACE_WEEKDAY_WINDOWS).toEqual([7, 14, 30, 60, 90, 180, 365]);
  });

  it("builds bounded hook options, trimming scopes and omitting blanks", () => {
    expect(buildWorkspaceWeekdaysOptions(undefined, undefined, 90)).toEqual({ window: 90 });
    expect(
      buildWorkspaceWeekdaysOptions("job", "  aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa  ", 14),
    ).toEqual({ domain: "job", projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", window: 14 });
    expect(buildWorkspaceWeekdaysOptions("asset", "   ", 999)).toEqual({ domain: "asset", window: 365 });
    expect(buildWorkspaceWeekdaysOptions(undefined, undefined, -3).window).toBe(1);
  });

  it("formats counts safely and keeps the canonical active-day wording", () => {
    expect(workspaceWeekdaysCountLabel(undefined)).toBe("0");
    expect(workspaceWeekdaysCountLabel(-2)).toBe("0");
    expect(workspaceWeekdaysCountLabel(1.5)).toBe("0");
    expect(workspaceWeekdaysCountLabel(1234567)).toBe("1,234,567");
    expect(workspaceWeekdaysActiveDaysLabel(1)).toBe("1 day");
    expect(workspaceWeekdaysActiveDaysLabel(11)).toBe("11 days");
  });

  it("recognizes only canonical weekday values", () => {
    expect(isWorkspaceWeekday("mon")).toBe(true);
    expect(isWorkspaceWeekday("sun")).toBe(true);
    expect(isWorkspaceWeekday("monday")).toBe(false);
    expect(isWorkspaceWeekday(null)).toBe(false);
    expect(isWorkspaceWeekday(1)).toBe(false);
  });
});

describe("workspaceWeekdaysRows", () => {
  it("zero-fills every canonical domain when the payload is missing", () => {
    const rows = workspaceWeekdaysRows(undefined);
    expect(rows.map((row) => row.domain)).toEqual(WORKSPACE_DOMAINS);
    expect(rows).toHaveLength(23);
    expect(
      rows.every(
        (row) =>
          !row.active &&
          row.totalRecords === 0 &&
          row.totalRecordsLabel === "0" &&
          row.peakWeekday === null &&
          row.peakWeekdayLabel === "No activity" &&
          row.activeDaysLabel === "0 days" &&
          row.barWidth === "0%" &&
          row.buckets.length === 7 &&
          row.buckets.every((bucket) => bucket.count === 0 && !bucket.isPeak),
      ),
    ).toBe(true);
  });

  it("maps weighted buckets, canonical peaks, labels and domain shares", () => {
    const rows = workspaceWeekdaysRows(snapshot());
    const asset = rows.find((row) => row.domain === "asset");
    const job = rows.find((row) => row.domain === "job");
    expect(asset).toMatchObject({
      label: "Assets",
      totalRecords: 16,
      totalRecordsLabel: "16",
      peakWeekday: "thu",
      peakWeekdayLabel: "Thursday",
      activeDays: 5,
      activeDaysLabel: "5 days",
      summaryLabel: "16 records · 5 days",
      tone: "accent",
      active: true,
      barWidth: "41%",
    });
    expect(asset?.buckets.map((bucket) => bucket.count)).toEqual([2, 4, 0, 6, 1, 0, 3]);
    expect(asset?.buckets[3]).toMatchObject({ weekday: "thu", countLabel: "6", isPeak: true });
    expect(asset?.recordsShare).toBeCloseTo(16 / 39, 6);
    expect(job).toMatchObject({ tone: "info", totalRecords: 14, barWidth: "36%" });
    expect(rows.find((row) => row.domain === "conversation")?.barWidth).toBe("21%");
    expect(rows.find((row) => row.domain === "user")?.barWidth).toBe("3%");
  });

  it("ignores unknown, malformed and duplicate profiles without inflating totals", () => {
    const dir = snapshot({
      weekdays: [
        profile("asset", [2, 4, 0, 6, 1, 0, 3], 5, "thu"),
        profile("asset", [99, 99, 99, 99, 99, 99, 99], 99, "sun"),
        profile("bogus" as WorkspaceDomain, [50, 50, 50, 50, 50, 50, 50], 7, "mon"),
        {
          domain: "job",
          by_weekday: [
            { weekday: "mon", count: 3 },
            { weekday: "mon", count: 90 },
            { weekday: "tue", count: -1 },
            { weekday: "bogus", count: 80 },
          ],
          active_days: -4,
          peak_weekday: "tue",
        } as unknown as WorkspaceWeekdayEntry,
      ],
    });
    const rows = workspaceWeekdaysRows(dir);
    expect(rows.find((row) => row.domain === "asset")).toMatchObject({
      totalRecords: 16,
      activeDays: 5,
      peakWeekday: "thu",
    });
    expect(rows.find((row) => row.domain === "job")).toMatchObject({
      totalRecords: 3,
      activeDays: 0,
      peakWeekday: "mon",
      active: true,
    });
    expect(rows.reduce((sum, row) => sum + row.totalRecords, 0)).toBe(19);
  });

  it("repairs a missing or inconsistent peak from the rendered counts", () => {
    const rows = workspaceWeekdaysRows(
      snapshot({
        weekdays: [
          { domain: "asset", by_weekday: buckets([1, 2, 0, 5, 0, 0, 0]), active_days: 3 },
          profile("job", [4, 4, 0, 0, 0, 0, 0], 2, "sun"),
        ],
      }),
    );
    expect(rows.find((row) => row.domain === "asset")?.peakWeekday).toBe("thu");
    expect(rows.find((row) => row.domain === "job")?.peakWeekday).toBe("mon");
  });

  it("renders a zero-filled directory without division by zero", () => {
    const rows = workspaceWeekdaysRows(snapshot({ weekdays: [], total_records: 0, busiest_weekday: null }));
    expect(rows.every((row) => row.recordsShare === 0 && row.barWidth === "0%" && row.tone === "neutral")).toBe(true);
  });
});

describe("workspaceWeekdaysTopDomains", () => {
  it("orders active domains by records, active days and canonical id", () => {
    expect(workspaceWeekdaysTopDomains(snapshot()).map((row) => row.domain)).toEqual([
      "asset",
      "job",
      "conversation",
      "user",
    ]);
  });

  it("breaks equal-record ties on active days then domain id", () => {
    const dir = snapshot({
      weekdays: [
        profile("user", [2, 0, 0, 0, 0, 0, 0], 1, "mon"),
        profile("asset", [2, 0, 0, 0, 0, 0, 0], 2, "mon"),
        profile("comment", [2, 0, 0, 0, 0, 0, 0], 2, "mon"),
      ],
    });
    expect(workspaceWeekdaysTopDomains(dir).map((row) => row.domain)).toEqual(["asset", "comment", "user"]);
  });

  it("is empty for a missing payload", () => {
    expect(workspaceWeekdaysTopDomains(undefined)).toEqual([]);
  });
});

describe("workspaceWeekdaysDistribution", () => {
  it("aggregates seven Monday-first weighted bars with shares and a canonical peak", () => {
    const rows = workspaceWeekdaysDistribution(snapshot());
    expect(rows.map((row) => row.weekday)).toEqual([...WORKSPACE_WEEKDAY_ORDER]);
    expect(rows.map((row) => row.count)).toEqual([15, 8, 2, 6, 1, 4, 3]);
    expect(rows.map((row) => row.countLabel)).toEqual(["15", "8", "2", "6", "1", "4", "3"]);
    expect(rows.map((row) => row.isPeak)).toEqual([true, false, false, false, false, false, false]);
    expect(rows[0]?.barWidth).toBe("38%");
    expect(rows.reduce((sum, row) => sum + row.count, 0)).toBe(39);
  });

  it("zero-fills safely with no data", () => {
    const rows = workspaceWeekdaysDistribution(undefined);
    expect(rows.map((row) => row.count)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(rows.every((row) => row.share === 0 && row.barWidth === "0%" && !row.isPeak)).toBe(true);
  });

  it("chooses Monday when weekday totals tie", () => {
    const rows = workspaceWeekdaysDistribution(
      snapshot({ weekdays: [profile("asset", [4, 4, 0, 0, 0, 0, 0], 2, "mon")] }),
    );
    expect(rows.filter((row) => row.isPeak).map((row) => row.weekday)).toEqual(["mon"]);
  });
});

describe("workspaceWeekdaysCards", () => {
  it("derives four render-ready summary cards", () => {
    const cards = workspaceWeekdaysCards(snapshot());
    expect(cards.map((card) => card.key)).toEqual(["records", "active", "busiest", "days"]);
    expect(cards[0]).toMatchObject({ label: "Window records", value: "39" });
    expect(cards[1]).toMatchObject({ label: "Active domains", value: "4 / 23" });
    expect(cards[2]).toMatchObject({ label: "Busiest weekday", value: "Monday" });
    expect(cards[3]).toMatchObject({ label: "Active days", value: "12" });
  });

  it("is render-safe with no data", () => {
    expect(workspaceWeekdaysCards(undefined).map((card) => card.value)).toEqual([
      "0",
      "0 / 23",
      "No activity",
      "0",
    ]);
  });
});

describe("presence, summary and empty copy", () => {
  it("detects populated, empty and missing directories", () => {
    expect(hasWorkspaceWeekdaysData(snapshot())).toBe(true);
    expect(hasWorkspaceWeekdaysData(snapshot({ weekdays: [], total_records: 0, busiest_weekday: null }))).toBe(false);
    expect(hasWorkspaceWeekdaysData(undefined)).toBe(false);
    expect(hasWorkspaceWeekdaysData(snapshot({ total_records: 0, busiest_weekday: null }))).toBe(true);
  });

  it("summarizes authoritative totals, visible scope and normalized window", () => {
    expect(workspaceWeekdaysSummary(snapshot(), "job", true, 7)).toBe(
      "39 records · Jobs · one project · last 7d",
    );
    expect(workspaceWeekdaysSummary(undefined, undefined, false, 999)).toBe(
      "0 records · All domains · all projects · last 365d",
    );
  });

  it("describes empty states for domain and project scopes", () => {
    expect(workspaceWeekdaysEmptyDescription("asset", true)).toContain("in this project");
    expect(workspaceWeekdaysEmptyDescription(undefined, false)).toContain("across the workspace");
    expect(workspaceWeekdaysEmptyDescription("asset", false)).toContain("assets domain");
  });
});

describe("workspaceWeekdaysGeneratedAtLabel", () => {
  it("formats the timestamp relative to the supplied clock", () => {
    expect(workspaceWeekdaysGeneratedAtLabel(snapshot(), NOW_MS)).toBe(formatRelative(NOW, NOW_MS));
  });

  it("returns an empty string when no timestamp is present", () => {
    expect(workspaceWeekdaysGeneratedAtLabel(undefined)).toBe("");
    expect(workspaceWeekdaysGeneratedAtLabel(snapshot({ generated_at: undefined as never }))).toBe("");
  });
});

describe("workspaceWeekdaysScopeChips", () => {
  it("offers all-projects plus deduplicated named scopes with id fallbacks", () => {
    expect(
      workspaceWeekdaysScopeChips([
        { id: "a", name: " Alpha " } as never,
        { id: "a", name: "Duplicate" } as never,
        { id: "b", name: "   " } as never,
        { id: "" } as never,
      ]),
    ).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
      { key: "a", label: "Alpha", projectId: "a" },
      { key: "b", label: "b", projectId: "b" },
    ]);
  });

  it("is safe with a missing project list", () => {
    expect(workspaceWeekdaysScopeChips(undefined)).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
    ]);
  });
});

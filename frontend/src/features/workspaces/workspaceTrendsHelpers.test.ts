import { describe, expect, it } from "vitest";
import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import { WORKSPACE_DOMAINS } from "../../lib/workspaceDomains";
import type { WorkspaceTrend, WorkspaceTrendEntry, WorkspaceTrends } from "../../lib/workspaceTrends";
import { DEFAULT_WORKSPACE_TREND_WINDOW } from "../../lib/workspaceTrends";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceTrendsOptions,
  hasWorkspaceTrendsData,
  normalizeWorkspaceTrendWindow,
  WORKSPACE_TREND_FILTERS,
  WORKSPACE_TREND_LABELS,
  WORKSPACE_TREND_WINDOWS,
  workspaceTrendArrow,
  workspaceTrendLabel,
  workspaceTrendsCards,
  workspaceTrendsChangeLabel,
  workspaceTrendsCountLabel,
  workspaceTrendsDomainChipLabel,
  workspaceTrendsEmptyDescription,
  workspaceTrendsGeneratedAtLabel,
  workspaceTrendsRows,
  workspaceTrendsScopeChips,
  workspaceTrendsSummary,
  workspaceTrendsTrendingDomains,
  workspaceTrendsWindowChipLabel,
  workspaceTrendTone,
} from "./workspaceTrendsHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function trend(
  domain: WorkspaceDomain,
  recent_count: number,
  prior_count: number,
  direction: WorkspaceTrend,
  change_percent: number,
): WorkspaceTrendEntry {
  return { domain, recent_count, prior_count, trend: direction, change_percent };
}

function snapshot(overrides: Partial<WorkspaceTrends> = {}): WorkspaceTrends {
  return {
    trends: [
      trend("asset", 12, 8, "up", 50),
      trend("job", 4, 9, "down", -55.6),
      trend("tag", 3, 0, "new", 0),
      trend("project", 0, 0, "inactive", 0),
    ],
    total_recent: 19,
    total_prior: 17,
    trending_up: 2,
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceTrendsOptions", () => {
  it("uses the bounded default window with no filters", () => {
    expect(buildWorkspaceTrendsOptions(undefined, undefined, DEFAULT_WORKSPACE_TREND_WINDOW)).toEqual({
      window: DEFAULT_WORKSPACE_TREND_WINDOW,
    });
  });

  it("passes a domain, a trimmed project scope and a bounded window through to the hook", () => {
    expect(
      buildWorkspaceTrendsOptions("job", "  aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa  ", 14),
    ).toEqual({ domain: "job", projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", window: 14 });
  });

  it("omits a blank project scope and clamps an out-of-range window", () => {
    expect(buildWorkspaceTrendsOptions("asset", "   ", 999)).toEqual({ domain: "asset", window: 90 });
    expect(buildWorkspaceTrendsOptions(undefined, undefined, -3).window).toBe(1);
  });
});

describe("window and canonical vocabulary helpers", () => {
  it("normalizes non-finite and fractional windows", () => {
    expect(normalizeWorkspaceTrendWindow(undefined)).toBe(DEFAULT_WORKSPACE_TREND_WINDOW);
    expect(normalizeWorkspaceTrendWindow(Number.NaN)).toBe(DEFAULT_WORKSPACE_TREND_WINDOW);
    expect(normalizeWorkspaceTrendWindow(12.9)).toBe(12);
    expect(workspaceTrendsWindowChipLabel(7)).toBe("7d");
    expect(WORKSPACE_TREND_WINDOWS).toEqual([7, 14, 30, 60, 90]);
  });

  it("labels every canonical domain exactly once", () => {
    expect(Object.keys(WORKSPACE_TREND_LABELS).slice().sort()).toEqual(WORKSPACE_DOMAINS.slice().sort());
    expect(new Set(Object.values(WORKSPACE_TREND_LABELS)).size).toBe(WORKSPACE_DOMAINS.length);
  });

  it("offers an all-trends chip plus one chip per canonical domain", () => {
    expect(WORKSPACE_TREND_FILTERS.length).toBe(WORKSPACE_DOMAINS.length + 1);
    expect(WORKSPACE_TREND_FILTERS[0]).toBeUndefined();
    expect(WORKSPACE_TREND_FILTERS.slice(1)).toEqual(WORKSPACE_DOMAINS);
    expect(workspaceTrendsDomainChipLabel(undefined)).toBe("All domains");
    expect(workspaceTrendsDomainChipLabel("conversation")).toBe("Conversations");
  });

  it("zero-fills invalid counts and separates thousands", () => {
    expect(workspaceTrendsCountLabel(undefined)).toBe("0");
    expect(workspaceTrendsCountLabel(-3)).toBe("0");
    expect(workspaceTrendsCountLabel(1.5)).toBe("0");
    expect(workspaceTrendsCountLabel(1234567)).toBe("1,234,567");
  });
});

describe("trend display models", () => {
  it("maps each canonical direction to a label, tone and arrow", () => {
    expect(workspaceTrendLabel("up")).toBe("Up");
    expect(workspaceTrendTone("up")).toBe("success");
    expect(workspaceTrendArrow("up")).toBe("↑");
    expect(workspaceTrendTone("down")).toBe("danger");
    expect(workspaceTrendArrow("down")).toBe("↓");
    expect(workspaceTrendTone("new")).toBe("info");
    expect(workspaceTrendArrow("new")).toBe("↑");
    expect(workspaceTrendArrow("flat")).toBe("→");
    expect(workspaceTrendArrow("inactive")).toBe("—");
  });

  it("is render-safe for an unknown direction", () => {
    expect(workspaceTrendLabel(undefined)).toBe("Unknown");
    expect(workspaceTrendLabel("bogus" as WorkspaceTrend)).toBe("Unknown");
    expect(workspaceTrendTone("bogus" as WorkspaceTrend)).toBe("neutral");
    expect(workspaceTrendArrow("bogus" as WorkspaceTrend)).toBe("—");
  });

  it("formats signed 1-decimal change percentages and avoids negative zero", () => {
    expect(workspaceTrendsChangeLabel(50)).toBe("+50%");
    expect(workspaceTrendsChangeLabel(-55.6)).toBe("-55.6%");
    expect(workspaceTrendsChangeLabel(0)).toBe("0%");
    expect(workspaceTrendsChangeLabel(-0.01)).toBe("0%");
    expect(workspaceTrendsChangeLabel(undefined)).toBe("0%");
    expect(workspaceTrendsChangeLabel(Number.NaN)).toBe("0%");
  });
});

describe("workspaceTrendsRows", () => {
  it("zero-fills all 23 canonical domains in order when data is missing", () => {
    const rows = workspaceTrendsRows(undefined);
    expect(rows.map((row) => row.domain)).toEqual(WORKSPACE_DOMAINS);
    expect(rows.every((row) => !row.active && row.barWidth === "0%" && row.trendLabel === "Unknown")).toBe(true);
  });

  it("maps populated entries and derives shares, bars and trend badges", () => {
    const rows = workspaceTrendsRows(snapshot());
    const asset = rows.find((row) => row.domain === "asset");
    const job = rows.find((row) => row.domain === "job");
    expect(asset).toMatchObject({
      label: "Assets",
      recentCount: 12,
      recentCountLabel: "12",
      priorCount: 8,
      priorCountLabel: "8",
      trend: "up",
      trendLabel: "Up",
      trendTone: "success",
      trendArrow: "↑",
      changePercentLabel: "+50%",
      active: true,
    });
    expect(job).toMatchObject({ trend: "down", trendTone: "danger", changePercentLabel: "-55.6%" });
    expect(asset?.recentShare).toBeCloseTo(12 / 19, 6);
    expect(asset?.barWidth).toBe("63%");
    expect(job?.barWidth).toBe("21%");
  });

  it("ignores unknown, malformed and duplicate entries without inflating buckets", () => {
    const dir = snapshot({
      trends: [
        trend("asset", 12, 8, "up", 50),
        trend("asset", 999, 999, "down", -1),
        trend("bogus" as WorkspaceDomain, 50, 50, "up", 1),
        { domain: "job", recent_count: -4, prior_count: -2, trend: "up", change_percent: 1 } as WorkspaceTrendEntry,
        { domain: "tag", recent_count: 2, prior_count: 0, trend: "bogus", change_percent: Number.NaN } as never,
      ],
    });
    const rows = workspaceTrendsRows(dir);
    expect(rows.find((row) => row.domain === "asset")).toMatchObject({
      recentCount: 12,
      priorCount: 8,
      trend: "up",
    });
    expect(rows.find((row) => row.domain === "job")).toMatchObject({
      recentCount: 0,
      active: false,
    });
    expect(rows.find((row) => row.domain === "tag")).toMatchObject({
      recentCount: 2,
      trendLabel: "Unknown",
      changePercentLabel: "0%",
      active: true,
    });
    expect(rows.reduce((sum, row) => sum + row.recentCount, 0)).toBe(14);
  });

  it("renders an empty directory safely with no division by zero", () => {
    const rows = workspaceTrendsRows(snapshot({ trends: [], total_recent: 0, total_prior: 0 }));
    expect(rows.every((row) => row.recentShare === 0 && row.barWidth === "0%")).toBe(true);
  });

  it("reads prior-only activity as active but with a zero recent bar", () => {
    const rows = workspaceTrendsRows(snapshot({ trends: [trend("tag", 0, 5, "down", -100)] }));
    expect(rows.find((row) => row.domain === "tag")).toMatchObject({
      active: true,
      recentCount: 0,
      priorCount: 5,
      trendTone: "danger",
      barWidth: "0%",
    });
  });
});

describe("workspaceTrendsTrendingDomains", () => {
  it("returns only trending-up domains, biggest gain first, with an id tie-break", () => {
    const rows = workspaceTrendsTrendingDomains(
      snapshot({
        trends: [
          trend("user", 5, 1, "up", 20),
          trend("asset", 10, 2, "up", 20),
          trend("job", 4, 9, "down", -55),
          trend("tag", 3, 0, "new", 0),
        ],
      }),
    );
    expect(rows.map((row) => row.domain)).toEqual(["asset", "user"]);
  });

  it("is empty for a missing payload", () => {
    expect(workspaceTrendsTrendingDomains(undefined)).toEqual([]);
  });
});

describe("workspaceTrendsCards", () => {
  it("derives four render-ready summary cards", () => {
    const cards = workspaceTrendsCards(snapshot());
    expect(cards.map((card) => card.key)).toEqual(["recent", "prior", "up", "net"]);
    expect(cards[0]).toMatchObject({ label: "Recent records", value: "19" });
    expect(cards[1]).toMatchObject({ label: "Prior records", value: "17" });
    expect(cards[2]).toMatchObject({ label: "Trending up", value: "2" });
    expect(cards[3]).toMatchObject({ label: "Net change", value: "+11.8%" });
  });

  it("is render-safe with no data", () => {
    const cards = workspaceTrendsCards(undefined);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "0", "0%"]);
  });
});

describe("presence, summary and empty copy", () => {
  it("detects populated, empty and missing directories", () => {
    expect(hasWorkspaceTrendsData(snapshot())).toBe(true);
    expect(
      hasWorkspaceTrendsData(snapshot({ trends: [], total_recent: 0, total_prior: 0 })),
    ).toBe(false);
    expect(hasWorkspaceTrendsData(undefined)).toBe(false);
    expect(hasWorkspaceTrendsData(snapshot({ total_recent: 0, total_prior: 0 }))).toBe(true);
  });

  it("summarizes the visible scope, authoritative totals and window", () => {
    expect(workspaceTrendsSummary(snapshot(), "job", true, 7)).toBe(
      "19 recent records · Jobs · one project · last 7d",
    );
    expect(workspaceTrendsSummary(undefined, undefined, false, 30)).toBe(
      "0 recent records · All domains · all projects · last 30d",
    );
  });

  it("describes the empty state for domain and project scopes", () => {
    expect(workspaceTrendsEmptyDescription("asset", true)).toContain("in this project");
    expect(workspaceTrendsEmptyDescription(undefined, false)).toContain("across the workspace");
    expect(workspaceTrendsEmptyDescription("asset", false)).toContain("assets domain");
  });
});

describe("workspaceTrendsGeneratedAtLabel", () => {
  it("formats a timestamp relative to the supplied clock", () => {
    expect(workspaceTrendsGeneratedAtLabel(snapshot({ generated_at: NOW }), NOW_MS)).toBe(
      formatRelative(NOW, NOW_MS),
    );
  });

  it("returns an empty string when no timestamp is present", () => {
    expect(workspaceTrendsGeneratedAtLabel(undefined)).toBe("");
    expect(workspaceTrendsGeneratedAtLabel(snapshot({ generated_at: undefined as never }))).toBe("");
  });
});

describe("workspaceTrendsScopeChips", () => {
  it("offers an all-projects chip plus deduplicated project chips with name fallbacks", () => {
    const chips = workspaceTrendsScopeChips([
      { id: "a", name: " Alpha " } as never,
      { id: "a", name: "Duplicate" } as never,
      { id: "b", name: "   " } as never,
      { id: "" } as never,
    ]);
    expect(chips).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
      { key: "a", label: "Alpha", projectId: "a" },
      { key: "b", label: "b", projectId: "b" },
    ]);
  });

  it("is safe with a missing project list", () => {
    expect(workspaceTrendsScopeChips(undefined)).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
    ]);
  });
});

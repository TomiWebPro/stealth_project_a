import { describe, expect, it } from "vitest";
import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import type { WorkspaceFeedEntry, WorkspaceFeeds } from "../../lib/workspaceFeeds";
import { WORKSPACE_DOMAINS } from "../../lib/workspaceDomains";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceFeedsOptions,
  hasWorkspaceFeedsData,
  WORKSPACE_FEED_FILTERS,
  WORKSPACE_FEED_LABELS,
  workspaceFeedsCards,
  workspaceFeedsCountLabel,
  workspaceFeedsDayLabel,
  workspaceFeedsDomainChipLabel,
  workspaceFeedsEmptyDescription,
  workspaceFeedsGeneratedAtLabel,
  workspaceFeedsRows,
  workspaceFeedsScopeChips,
  workspaceFeedsSummary,
  workspaceFeedsTopFeeds,
} from "./workspaceFeedsHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function feed(
  domain: WorkspaceDomain,
  total: number,
  newest_day: string | null,
): WorkspaceFeedEntry {
  return { domain, total, newest_day };
}

function directory(overrides: Partial<WorkspaceFeeds> = {}): WorkspaceFeeds {
  return {
    feeds: [feed("asset", 12, "2026-11-24"), feed("job", 5, "2026-11-22"), feed("project", 1, "2026-11-20")],
    total_items: 18,
    latest_day: "2026-11-24",
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceFeedsOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspaceFeedsOptions(undefined, undefined)).toEqual({});
  });

  it("passes a domain and a trimmed project scope through to the hook", () => {
    expect(
      buildWorkspaceFeedsOptions("job", "  aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa  "),
    ).toEqual({ domain: "job", projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" });
  });

  it("omits a blank project scope", () => {
    expect(buildWorkspaceFeedsOptions("asset", "   ")).toEqual({ domain: "asset" });
  });
});

describe("canonical vocabulary helpers", () => {
  it("labels every canonical domain exactly once", () => {
    expect(Object.keys(WORKSPACE_FEED_LABELS).slice().sort()).toEqual(WORKSPACE_DOMAINS.slice().sort());
    expect(new Set(Object.values(WORKSPACE_FEED_LABELS)).size).toBe(WORKSPACE_DOMAINS.length);
  });

  it("offers an all-feeds chip plus one chip per canonical domain", () => {
    expect(WORKSPACE_FEED_FILTERS.length).toBe(WORKSPACE_DOMAINS.length + 1);
    expect(WORKSPACE_FEED_FILTERS[0]).toBeUndefined();
    expect(WORKSPACE_FEED_FILTERS.slice(1)).toEqual(WORKSPACE_DOMAINS);
  });

  it("labels the all-feeds chip and a concrete domain", () => {
    expect(workspaceFeedsDomainChipLabel(undefined)).toBe("All domains");
    expect(workspaceFeedsDomainChipLabel("conversation")).toBe("Conversations");
  });
});

describe("count and day formatting", () => {
  it("zero-fills invalid counts and separates thousands", () => {
    expect(workspaceFeedsCountLabel(undefined)).toBe("0");
    expect(workspaceFeedsCountLabel(-3)).toBe("0");
    expect(workspaceFeedsCountLabel(1.5)).toBe("0");
    expect(workspaceFeedsCountLabel(1234567)).toBe("1,234,567");
  });

  it("formats absolute UTC days and handles missing/invalid values", () => {
    expect(workspaceFeedsDayLabel("2026-11-24")).toBe("Nov 24, 2026");
    expect(workspaceFeedsDayLabel(null)).toBe("No activity");
    expect(workspaceFeedsDayLabel(undefined)).toBe("No activity");
    expect(workspaceFeedsDayLabel("not-a-date")).toBe("No activity");
  });
});

describe("workspaceFeedsRows", () => {
  it("zero-fills all 23 canonical domains in order when data is missing", () => {
    const rows = workspaceFeedsRows(undefined);
    expect(rows.map((row) => row.domain)).toEqual(WORKSPACE_DOMAINS);
    expect(rows.every((row) => row.total === 0 && row.newestDay === null)).toBe(true);
    expect(rows.every((row) => !row.active && row.barWidth === "0%")).toBe(true);
  });

  it("maps populated entries and derives shares and pre-rounded bar widths", () => {
    const rows = workspaceFeedsRows(directory());
    const asset = rows.find((row) => row.domain === "asset");
    const job = rows.find((row) => row.domain === "job");
    expect(asset).toMatchObject({
      label: "Assets",
      total: 12,
      totalLabel: "12",
      newestDay: "2026-11-24",
      active: true,
      tone: "accent",
    });
    expect(job).toMatchObject({ total: 5, tone: "info" });
    expect(asset?.totalShare).toBeCloseTo(12 / 18, 6);
    expect(asset?.barWidth).toBe("67%");
    expect(job?.barWidth).toBe("28%");
  });

  it("ignores unknown, malformed and duplicate entries without inflating buckets", () => {
    const dir = directory({
      feeds: [
        feed("asset", 12, "2026-11-24"),
        feed("asset", 999, "2026-11-25"),
        feed("bogus" as WorkspaceDomain, 50, "2026-11-25"),
        { domain: "job", total: -4, newest_day: "nonsense" } as WorkspaceFeedEntry,
        { domain: "tag", total: 2 } as WorkspaceFeedEntry,
      ],
    });
    const rows = workspaceFeedsRows(dir);
    expect(rows.find((row) => row.domain === "asset")).toMatchObject({
      total: 12,
      newestDay: "2026-11-24",
    });
    expect(rows.find((row) => row.domain === "job")).toMatchObject({
      total: 0,
      newestDay: null,
      active: false,
    });
    expect(rows.find((row) => row.domain === "tag")).toMatchObject({
      total: 2,
      active: true,
    });
    expect(rows.reduce((sum, row) => sum + row.total, 0)).toBe(14);
  });

  it("marks a recency-only feed active with a zero total bar", () => {
    const rows = workspaceFeedsRows(directory({ feeds: [{ domain: "tag", total: 0, newest_day: "2026-11-25" }] }));
    const tag = rows.find((row) => row.domain === "tag");
    expect(tag).toMatchObject({ active: true, total: 0, newestDayLabel: "Nov 25, 2026", barWidth: "0%" });
  });

  it("renders an empty directory safely with no division by zero", () => {
    const rows = workspaceFeedsRows(directory({ feeds: [], total_items: 0 }));
    expect(rows.every((row) => row.totalShare === 0 && row.barWidth === "0%")).toBe(true);
  });
});

describe("workspaceFeedsTopFeeds", () => {
  it("returns active feeds only, largest first, ties broken by recency then domain id", () => {
    const rows = workspaceFeedsTopFeeds(
      directory({
        feeds: [
          feed("user", 5, "2026-11-01"),
          feed("asset", 5, "2026-11-09"),
          feed("job", 0, "2026-11-02"),
          feed("tag", 1, "2026-11-03"),
        ],
      }),
    );
    expect(rows.map((row) => row.domain)).toEqual(["asset", "user", "tag", "job"]);
  });

  it("is empty for a missing payload", () => {
    expect(workspaceFeedsTopFeeds(undefined)).toEqual([]);
  });
});

describe("workspaceFeedsCards", () => {
  it("derives four render-ready summary cards", () => {
    const cards = workspaceFeedsCards(directory());
    expect(cards.map((card) => card.key)).toEqual(["items", "active", "top", "latest"]);
    expect(cards[0]).toMatchObject({ label: "Indexed feed items", value: "18" });
    expect(cards[1]?.value).toBe(`3 / ${WORKSPACE_DOMAINS.length}`);
    expect(cards[2]).toMatchObject({ label: "Largest feed", value: "Assets" });
    expect(cards[2]?.hint).toContain("12 items");
    expect(cards[3]).toMatchObject({ label: "Latest activity", value: "Nov 24, 2026" });
  });

  it("is render-safe with no data", () => {
    const cards = workspaceFeedsCards(undefined);
    expect(cards[0]?.value).toBe("0");
    expect(cards[1]?.value).toBe(`0 / ${WORKSPACE_DOMAINS.length}`);
    expect(cards[2]?.value).toBe("—");
    expect(cards[2]?.hint).toBe("No feed data yet");
    expect(cards[3]?.value).toBe("No activity");
  });
});

describe("presence, summary and empty copy", () => {
  it("detects populated, empty and missing directories", () => {
    expect(hasWorkspaceFeedsData(directory())).toBe(true);
    expect(
      hasWorkspaceFeedsData(directory({ feeds: [], total_items: 0, latest_day: null })),
    ).toBe(false);
    expect(hasWorkspaceFeedsData(undefined)).toBe(false);
    expect(hasWorkspaceFeedsData(directory({ total_items: 0, latest_day: null }))).toBe(true);
  });

  it("summarizes the visible scope and authoritative item total", () => {
    expect(workspaceFeedsSummary(directory(), "job", true)).toBe("18 items · Jobs · one project");
    expect(workspaceFeedsSummary(undefined, undefined, false)).toBe(
      "0 items · All domains · all projects",
    );
  });

  it("describes the empty state for domain and project scopes", () => {
    expect(workspaceFeedsEmptyDescription("asset", true)).toContain("in this project");
    expect(workspaceFeedsEmptyDescription(undefined, false)).toContain("across the workspace");
    expect(workspaceFeedsEmptyDescription("asset", false)).toContain("assets feed");
  });
});

describe("workspaceFeedsGeneratedAtLabel", () => {
  it("formats a timestamp relative to the supplied clock", () => {
    expect(workspaceFeedsGeneratedAtLabel(directory({ generated_at: NOW }), NOW_MS)).toBe(
      formatRelative(NOW, NOW_MS),
    );
  });

  it("returns an empty string when no timestamp is present", () => {
    expect(workspaceFeedsGeneratedAtLabel(undefined)).toBe("");
    expect(workspaceFeedsGeneratedAtLabel(directory({ generated_at: undefined as never }))).toBe("");
  });
});

describe("workspaceFeedsScopeChips", () => {
  it("offers an all-projects chip plus deduplicated project chips with name fallbacks", () => {
    const chips = workspaceFeedsScopeChips([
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
    expect(workspaceFeedsScopeChips(undefined)).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
    ]);
  });
});

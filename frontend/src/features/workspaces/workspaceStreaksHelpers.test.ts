import { describe, expect, it } from "vitest";
import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import { WORKSPACE_DOMAINS } from "../../lib/workspaceDomains";
import type {
  WorkspaceStreakEntry,
  WorkspaceStreakTone,
  WorkspaceStreaks,
} from "../../lib/workspaceStreaks";
import {
  DEFAULT_WORKSPACE_STREAK_WINDOW,
  WORKSPACE_STREAK_DOMAINS,
} from "../../lib/workspaceStreaks";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceStreaksOptions,
  hasWorkspaceStreaksData,
  normalizeWorkspaceStreakWindow,
  WORKSPACE_STREAK_FILTERS,
  WORKSPACE_STREAK_LABELS,
  WORKSPACE_STREAK_WINDOWS,
  workspaceStreakBadgeTone,
  workspaceStreakGlyph,
  workspaceStreakLeaders,
  workspaceStreaksCards,
  workspaceStreaksCountLabel,
  workspaceStreaksDomainChipLabel,
  workspaceStreaksEmptyDescription,
  workspaceStreaksGeneratedAtLabel,
  workspaceStreaksRows,
  workspaceStreaksScopeChips,
  workspaceStreaksSummary,
  workspaceStreakToneCounts,
  workspaceStreakToneLabel,
  workspaceStreakDaysLabel,
  workspaceStreaksWindowChipLabel,
} from "./workspaceStreaksHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function streak(
  domain: WorkspaceDomain,
  current_streak: number,
  longest_streak: number,
  active_days: number,
  tone: WorkspaceStreakTone,
): WorkspaceStreakEntry {
  return { domain, current_streak, longest_streak, active_days, tone };
}

function snapshot(overrides: Partial<WorkspaceStreaks> = {}): WorkspaceStreaks {
  return {
    streaks: [
      streak("asset", 5, 9, 12, "consistent"),
      streak("job", 8, 11, 20, "strong"),
      streak("tag", 0, 4, 4, "inactive"),
      streak("project", 1, 1, 1, "emerging"),
      streak("conversation", 3, 3, 3, "emerging"),
    ],
    active_domains: 5,
    longest_streak: 11,
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceStreaksOptions", () => {
  it("uses the bounded default window with no filters", () => {
    expect(buildWorkspaceStreaksOptions(undefined, undefined, DEFAULT_WORKSPACE_STREAK_WINDOW)).toEqual({
      window: DEFAULT_WORKSPACE_STREAK_WINDOW,
    });
  });

  it("passes a domain, a trimmed project scope and a bounded window through to the hook", () => {
    expect(
      buildWorkspaceStreaksOptions("job", "  aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa  ", 14),
    ).toEqual({ domain: "job", projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", window: 14 });
  });

  it("omits a blank project scope and clamps out-of-range windows", () => {
    expect(buildWorkspaceStreaksOptions("asset", "   ", 999)).toEqual({
      domain: "asset",
      window: 365,
    });
    expect(buildWorkspaceStreaksOptions(undefined, undefined, -3).window).toBe(1);
  });
});

describe("window and canonical vocabulary helpers", () => {
  it("normalizes non-finite, fractional and out-of-range windows", () => {
    expect(normalizeWorkspaceStreakWindow(undefined)).toBe(DEFAULT_WORKSPACE_STREAK_WINDOW);
    expect(normalizeWorkspaceStreakWindow(Number.NaN)).toBe(DEFAULT_WORKSPACE_STREAK_WINDOW);
    expect(normalizeWorkspaceStreakWindow(12.9)).toBe(12);
    expect(normalizeWorkspaceStreakWindow(50_000)).toBe(365);
    expect(workspaceStreaksWindowChipLabel(7)).toBe("7d");
    expect(workspaceStreaksWindowChipLabel(0)).toBe("1d");
    expect(WORKSPACE_STREAK_WINDOWS).toEqual([30, 60, 90, 180, 365]);
  });

  it("labels every canonical domain exactly once", () => {
    expect(Object.keys(WORKSPACE_STREAK_LABELS).slice().sort()).toEqual(WORKSPACE_DOMAINS.slice().sort());
    expect(new Set(Object.values(WORKSPACE_STREAK_LABELS)).size).toBe(WORKSPACE_DOMAINS.length);
    expect(WORKSPACE_STREAK_DOMAINS).toEqual(WORKSPACE_DOMAINS);
  });

  it("offers an all-domains chip plus one chip per canonical domain", () => {
    expect(WORKSPACE_STREAK_FILTERS.length).toBe(WORKSPACE_DOMAINS.length + 1);
    expect(WORKSPACE_STREAK_FILTERS[0]).toBeUndefined();
    expect(WORKSPACE_STREAK_FILTERS.slice(1)).toEqual(WORKSPACE_DOMAINS);
    expect(workspaceStreaksDomainChipLabel(undefined)).toBe("All domains");
    expect(workspaceStreaksDomainChipLabel("conversation")).toBe("Conversations");
  });

  it("zero-fills invalid counts and formats day labels singular-aware", () => {
    expect(workspaceStreaksCountLabel(undefined)).toBe("0");
    expect(workspaceStreaksCountLabel(-3)).toBe("0");
    expect(workspaceStreaksCountLabel(1.5)).toBe("0");
    expect(workspaceStreaksCountLabel(1234567)).toBe("1,234,567");
    expect(workspaceStreakDaysLabel(undefined)).toBe("0 days");
    expect(workspaceStreakDaysLabel(1)).toBe("1 day");
    expect(workspaceStreakDaysLabel(11)).toBe("11 days");
  });
});

describe("streak tone display models", () => {
  it("maps each canonical tone to a label, badge tone and glyph", () => {
    expect(workspaceStreakToneLabel("inactive")).toBe("Inactive");
    expect(workspaceStreakBadgeTone("inactive")).toBe("neutral");
    expect(workspaceStreakGlyph("inactive")).toBe("○");
    expect(workspaceStreakToneLabel("emerging")).toBe("Emerging");
    expect(workspaceStreakBadgeTone("emerging")).toBe("info");
    expect(workspaceStreakGlyph("emerging")).toBe("◔");
    expect(workspaceStreakToneLabel("consistent")).toBe("Consistent");
    expect(workspaceStreakBadgeTone("consistent")).toBe("accent");
    expect(workspaceStreakGlyph("consistent")).toBe("◑");
    expect(workspaceStreakToneLabel("strong")).toBe("Strong");
    expect(workspaceStreakBadgeTone("strong")).toBe("success");
    expect(workspaceStreakGlyph("strong")).toBe("●");
  });

  it("is render-safe for an unknown tone", () => {
    expect(workspaceStreakToneLabel(undefined)).toBe("Unknown");
    expect(workspaceStreakToneLabel("bogus" as WorkspaceStreakTone)).toBe("Unknown");
    expect(workspaceStreakBadgeTone("bogus" as WorkspaceStreakTone)).toBe("neutral");
    expect(workspaceStreakGlyph("bogus" as WorkspaceStreakTone)).toBe("○");
  });
});

describe("workspaceStreaksRows", () => {
  it("zero-fills all canonical domains in order when data is missing", () => {
    const rows = workspaceStreaksRows(undefined);
    expect(rows.map((row) => row.domain)).toEqual(WORKSPACE_DOMAINS);
    expect(
      rows.every(
        (row) =>
          !row.active &&
          row.barWidth === "0%" &&
          row.toneLabel === "Inactive" &&
          row.currentStreakLabel === "0 days",
      ),
    ).toBe(true);
  });

  it("maps populated entries and derives shares, bars and tone badges", () => {
    const rows = workspaceStreaksRows(snapshot());
    const asset = rows.find((row) => row.domain === "asset");
    const job = rows.find((row) => row.domain === "job");
    expect(asset).toMatchObject({
      label: "Assets",
      currentStreak: 5,
      currentStreakLabel: "5 days",
      longestStreak: 9,
      longestStreakLabel: "9 days",
      activeDays: 12,
      activeDaysLabel: "12 days",
      tone: "consistent",
      toneLabel: "Consistent",
      toneBadgeTone: "accent",
      active: true,
    });
    expect(job).toMatchObject({
      longestStreak: 11,
      tone: "strong",
      toneBadgeTone: "success",
      barWidth: "100%",
    });
    expect(asset?.streakShare).toBeCloseTo(9 / 11, 6);
    expect(asset?.barWidth).toBe("82%");
    expect(rows.find((row) => row.domain === "tag")?.barWidth).toBe("36%");
  });

  it("ignores unknown, malformed and duplicate entries without inflating buckets", () => {
    const dir = snapshot({
      streaks: [
        streak("asset", 5, 9, 12, "consistent"),
        streak("asset", 99, 99, 99, "strong"),
        streak("bogus" as WorkspaceDomain, 50, 50, 50, "strong"),
        {
          domain: "job",
          current_streak: -4,
          longest_streak: -2,
          active_days: -1,
          tone: "strong",
        } as WorkspaceStreakEntry,
        {
          domain: "tag",
          current_streak: 2,
          longest_streak: 2,
          active_days: 2,
          tone: "bogus",
        } as never,
      ],
    });
    const rows = workspaceStreaksRows(dir);
    expect(rows.find((row) => row.domain === "asset")).toMatchObject({
      currentStreak: 5,
      longestStreak: 9,
      tone: "consistent",
    });
    expect(rows.find((row) => row.domain === "job")).toMatchObject({
      currentStreak: 0,
      active: false,
    });
    expect(rows.find((row) => row.domain === "tag")).toMatchObject({
      currentStreak: 2,
      toneLabel: "Unknown",
      toneBadgeTone: "neutral",
      active: true,
    });
    expect(rows.reduce((sum, row) => sum + row.activeDays, 0)).toBe(14);
  });

  it("renders an empty directory safely with no division by zero", () => {
    const rows = workspaceStreaksRows(
      snapshot({ streaks: [], active_domains: 0, longest_streak: 0 }),
    );
    expect(rows.every((row) => row.streakShare === 0 && row.barWidth === "0%")).toBe(true);
  });
});

describe("workspaceStreakLeaders", () => {
  it("returns only domains with a live current streak, longest current first", () => {
    expect(workspaceStreakLeaders(snapshot()).map((row) => row.domain)).toEqual([
      "job",
      "asset",
      "conversation",
      "project",
    ]);
  });

  it("breaks equal-current ties on longest streak then canonical domain id", () => {
    const dir = snapshot({
      streaks: [
        streak("user", 4, 6, 6, "consistent"),
        streak("asset", 4, 9, 9, "consistent"),
        streak("comment", 4, 9, 9, "consistent"),
      ],
    });
    expect(workspaceStreakLeaders(dir).map((row) => row.domain)).toEqual([
      "asset",
      "comment",
      "user",
    ]);
  });

  it("is empty for a missing payload", () => {
    expect(workspaceStreakLeaders(undefined)).toEqual([]);
  });
});

describe("workspaceStreakToneCounts", () => {
  it("zero-fills one bucket per canonical tone and partitions the directory", () => {
    const buckets = workspaceStreakToneCounts(snapshot());
    expect(buckets.map((bucket) => bucket.tone)).toEqual(["inactive", "emerging", "consistent", "strong"]);
    expect(buckets.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(WORKSPACE_DOMAINS.length);
    expect(buckets.find((bucket) => bucket.tone === "strong")).toMatchObject({
      label: "Strong",
      badgeTone: "success",
      glyph: "●",
      count: 1,
    });
    expect(buckets.find((bucket) => bucket.tone === "emerging")?.count).toBe(2);
    expect(buckets.find((bucket) => bucket.tone === "inactive")?.count).toBe(19);
  });

  it("classifies every domain inactive when data is missing", () => {
    const buckets = workspaceStreakToneCounts(undefined);
    expect(buckets.map((bucket) => bucket.count)).toEqual([WORKSPACE_DOMAINS.length, 0, 0, 0]);
  });
});

describe("workspaceStreaksCards", () => {
  it("derives four render-ready summary cards", () => {
    const cards = workspaceStreaksCards(snapshot());
    expect(cards.map((card) => card.key)).toEqual(["active", "longest", "strong", "days"]);
    expect(cards[0]).toMatchObject({ label: "Active domains", value: "5" });
    expect(cards[1]).toMatchObject({ label: "Longest streak", value: "11 days" });
    expect(cards[2]).toMatchObject({ label: "Strong streaks", value: "1" });
    expect(cards[3]).toMatchObject({ label: "Active days", value: "40" });
  });

  it("is render-safe with no data", () => {
    const cards = workspaceStreaksCards(undefined);
    expect(cards.map((card) => card.value)).toEqual(["0", "0 days", "0", "0"]);
  });
});

describe("presence, summary and empty copy", () => {
  it("detects populated, empty and missing directories", () => {
    expect(hasWorkspaceStreaksData(snapshot())).toBe(true);
    expect(
      hasWorkspaceStreaksData(snapshot({ streaks: [], active_domains: 0, longest_streak: 0 })),
    ).toBe(false);
    expect(hasWorkspaceStreaksData(undefined)).toBe(false);
    expect(hasWorkspaceStreaksData(snapshot({ active_domains: 0, longest_streak: 0 }))).toBe(true);
  });

  it("summarizes the visible scope, authoritative totals and window", () => {
    expect(workspaceStreaksSummary(snapshot(), "job", true, 7)).toBe(
      "5 active domains · Jobs · one project · last 7d",
    );
    expect(workspaceStreaksSummary(undefined, undefined, false, 30)).toBe(
      "0 active domains · All domains · all projects · last 30d",
    );
  });

  it("describes the empty state for domain and project scopes", () => {
    expect(workspaceStreaksEmptyDescription("asset", true)).toContain("in this project");
    expect(workspaceStreaksEmptyDescription(undefined, false)).toContain("across the workspace");
    expect(workspaceStreaksEmptyDescription("asset", false)).toContain("assets domain");
  });
});

describe("workspaceStreaksGeneratedAtLabel", () => {
  it("formats a timestamp relative to the supplied clock", () => {
    expect(workspaceStreaksGeneratedAtLabel(snapshot({ generated_at: NOW }), NOW_MS)).toBe(
      formatRelative(NOW, NOW_MS),
    );
  });

  it("returns an empty string when no timestamp is present", () => {
    expect(workspaceStreaksGeneratedAtLabel(undefined)).toBe("");
    expect(workspaceStreaksGeneratedAtLabel(snapshot({ generated_at: undefined as never }))).toBe("");
  });
});

describe("workspaceStreaksScopeChips", () => {
  it("offers an all-projects chip plus deduplicated project chips with name fallbacks", () => {
    const chips = workspaceStreaksScopeChips([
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
    expect(workspaceStreaksScopeChips(undefined)).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
    ]);
  });
});

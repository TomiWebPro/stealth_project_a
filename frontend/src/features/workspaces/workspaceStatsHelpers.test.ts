import { describe, expect, it } from "vitest";
import type {
  Project,
  WorkspaceStatCount,
  WorkspaceStats,
  WorkspaceStatsDomain,
} from "../../lib/types";
import { WORKSPACE_STATS_DOMAINS } from "../../lib/workspaceStats";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceStatsOptions,
  hasWorkspaceStatsData,
  WORKSPACE_STATS_DOMAIN_FILTERS,
  WORKSPACE_STATS_DOMAIN_LABELS,
  workspaceStatsCards,
  workspaceStatsCountLabel,
  workspaceStatsDomainChipLabel,
  workspaceStatsDomainRows,
  workspaceStatsEmptyDescription,
  workspaceStatsGeneratedAtLabel,
  workspaceStatsScopeChips,
  workspaceStatsSummary,
  workspaceStatsTopDomains,
} from "./workspaceStatsHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function stat(domain: WorkspaceStatsDomain, value: number): WorkspaceStatCount {
  return { domain, count: value };
}

function stats(overrides: Partial<WorkspaceStats> = {}): WorkspaceStats {
  return {
    by_domain: [stat("asset", 12), stat("job", 5), stat("project", 1)],
    total: 18,
    generated_at: NOW,
    ...overrides,
  };
}

function project(id: string, name: string): Project {
  return { id, name } as Project;
}

describe("buildWorkspaceStatsOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspaceStatsOptions(undefined, undefined)).toEqual({});
  });

  it("passes a domain and a trimmed project scope through to the hook", () => {
    expect(
      buildWorkspaceStatsOptions("job", "  aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa  "),
    ).toEqual({ domain: "job", projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" });
  });

  it("omits a blank project scope", () => {
    expect(buildWorkspaceStatsOptions("asset", "   ")).toEqual({ domain: "asset" });
  });
});

describe("domain vocabulary", () => {
  it("labels every canonical domain", () => {
    expect(Object.keys(WORKSPACE_STATS_DOMAIN_LABELS)).toHaveLength(WORKSPACE_STATS_DOMAINS.length);
    for (const domain of WORKSPACE_STATS_DOMAINS) {
      expect(WORKSPACE_STATS_DOMAIN_LABELS[domain]).toBeTruthy();
    }
  });

  it("offers 'All domains' plus one chip per canonical domain", () => {
    expect(WORKSPACE_STATS_DOMAIN_FILTERS).toHaveLength(WORKSPACE_STATS_DOMAINS.length + 1);
    expect(WORKSPACE_STATS_DOMAIN_FILTERS[0]).toBeUndefined();
    expect(WORKSPACE_STATS_DOMAIN_FILTERS.slice(1)).toEqual([...WORKSPACE_STATS_DOMAINS]);
  });

  it("labels the unfiltered chip", () => {
    expect(workspaceStatsDomainChipLabel(undefined)).toBe("All domains");
    expect(workspaceStatsDomainChipLabel("job")).toBe("Jobs");
  });
});

describe("workspaceStatsCountLabel", () => {
  it("formats large counts with separators", () => {
    expect(workspaceStatsCountLabel(1234)).toBe("1,234");
  });

  it("tolerates missing and malformed values", () => {
    expect(workspaceStatsCountLabel(undefined)).toBe("0");
    expect(workspaceStatsCountLabel(-2)).toBe("0");
    expect(workspaceStatsCountLabel(Number.NaN)).toBe("0");
  });
});

describe("workspaceStatsDomainRows", () => {
  it("zero-fills all canonical domains in canonical order", () => {
    const rows = workspaceStatsDomainRows(stats());
    expect(rows.map((row) => row.domain)).toEqual([...WORKSPACE_STATS_DOMAINS]);
    expect(rows).toHaveLength(23);
    expect(rows.filter((row) => row.active)).toHaveLength(3);
    expect(rows.find((row) => row.domain === "comment")?.count).toBe(0);
  });

  it("carries the authoritative counts and render-ready labels", () => {
    const rows = workspaceStatsDomainRows(stats());
    expect(rows.find((row) => row.domain === "asset")).toMatchObject({
      label: "Assets",
      count: 12,
      countLabel: "12",
      active: true,
    });
  });

  it("ignores malformed and out-of-vocabulary entries", () => {
    const rows = workspaceStatsDomainRows(
      stats({
        by_domain: [
          stat("asset", 12),
          { domain: "asset", count: 99 },
          { domain: "bogus" as WorkspaceStatsDomain, count: 7 },
          { domain: "job", count: -5 },
        ],
      }),
    );
    expect(rows.find((row) => row.domain === "asset")?.count).toBe(12);
    expect(rows.find((row) => row.domain === "job")?.count).toBe(0);
    expect(rows).toHaveLength(23);
  });

  it("derives shares that sum to one and highlights the largest domains", () => {
    const rows = workspaceStatsDomainRows(stats());
    const sum = rows.reduce((total, row) => total + row.share, 0);
    expect(sum).toBeCloseTo(1, 10);
    expect(rows.find((row) => row.domain === "asset")?.tone).toBe("accent");
    expect(rows.find((row) => row.domain === "job")?.tone).toBe("info");
    expect(rows.find((row) => row.domain === "project")?.tone).toBe("neutral");
  });

  it("keeps every share at zero for an empty rollup", () => {
    const rows = workspaceStatsDomainRows(stats({ by_domain: [], total: 0 }));
    expect(rows.every((row) => row.share === 0 && row.tone === "neutral")).toBe(true);
  });

  it("tolerates a missing snapshot", () => {
    expect(workspaceStatsDomainRows(undefined)).toHaveLength(23);
  });
});

describe("workspaceStatsTopDomains", () => {
  it("returns only active domains sorted by descending count", () => {
    expect(workspaceStatsTopDomains(stats()).map((row) => row.domain)).toEqual([
      "asset",
      "job",
      "project",
    ]);
  });

  it("breaks ties by domain id", () => {
    const result = workspaceStatsTopDomains(
      stats({ by_domain: [stat("tag", 5), stat("asset", 5)] }),
    );
    expect(result.map((row) => row.domain)).toEqual(["asset", "tag"]);
  });
});

describe("workspaceStatsCards", () => {
  it("derives total, active domains, top domain and coverage", () => {
    const cards = workspaceStatsCards(stats());
    expect(cards.map((card) => card.key)).toEqual(["total", "active", "top", "coverage"]);
    expect(cards[0]?.value).toBe("18");
    expect(cards[1]?.value).toBe("3 / 23");
    expect(cards[2]?.value).toBe("Assets");
    expect(cards[2]?.hint).toBe("12 records");
    expect(cards[3]?.value).toBe("13%");
  });

  it("renders a safe top domain for an empty snapshot", () => {
    const cards = workspaceStatsCards(stats({ by_domain: [], total: 0 }));
    expect(cards[0]?.value).toBe("0");
    expect(cards[1]?.value).toBe("0 / 23");
    expect(cards[2]?.value).toBe("—");
    expect(cards[3]?.value).toBe("0%");
  });
});

describe("workspaceStatsSummary", () => {
  it("names the domain and project scope with the authoritative total", () => {
    expect(workspaceStatsSummary(stats(), "job", true)).toBe(
      "18 headlines · Jobs · one project",
    );
  });

  it("falls back to workspace-wide scope", () => {
    expect(workspaceStatsSummary(undefined, undefined, false)).toBe(
      "0 headlines · All domains · all projects",
    );
  });
});

describe("hasWorkspaceStatsData", () => {
  it("is true when the total is positive", () => {
    expect(hasWorkspaceStatsData(stats({ by_domain: [] }))).toBe(true);
  });

  it("is true when only a headline bucket is populated", () => {
    expect(hasWorkspaceStatsData(stats({ total: 0 }))).toBe(true);
  });

  it("is false for an empty or missing snapshot", () => {
    expect(hasWorkspaceStatsData(stats({ by_domain: [], total: 0 }))).toBe(false);
    expect(hasWorkspaceStatsData(undefined)).toBe(false);
  });
});

describe("workspaceStatsEmptyDescription", () => {
  it("names the filtered domain and project scope", () => {
    expect(workspaceStatsEmptyDescription("job", true)).toContain("jobs");
    expect(workspaceStatsEmptyDescription("job", true)).toContain("in this project");
  });

  it("describes the workspace-wide scope", () => {
    expect(workspaceStatsEmptyDescription(undefined, false)).toContain("across the workspace");
  });
});

describe("workspaceStatsGeneratedAtLabel", () => {
  it("formats the generated timestamp", () => {
    expect(workspaceStatsGeneratedAtLabel(stats(), NOW_MS)).toBe(formatRelative(NOW, NOW_MS));
  });

  it("is empty for a missing snapshot", () => {
    expect(workspaceStatsGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});

describe("workspaceStatsScopeChips", () => {
  it("always offers the unscoped chip", () => {
    expect(workspaceStatsScopeChips(undefined)).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
    ]);
  });

  it("deduplicates projects and falls back to the id for a blank name", () => {
    const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const chips = workspaceStatsScopeChips([
      project(id, "Film"),
      project(id, "Duplicate"),
      project("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", "   "),
      project("", "Blank"),
    ]);
    expect(chips.map((chip) => chip.label)).toEqual([
      "All projects",
      "Film",
      "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    ]);
  });
});

import { describe, expect, it } from "vitest";
import type { ProjectDomainOverview, ProjectFeedItem } from "../../lib/types";
import {
  buildProjectDomainOverviewOptions,
  DEFAULT_PROJECT_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasProjectDomainOverviewData,
  PROJECT_DOMAIN_OVERVIEW_RECENT_LIMITS,
  projectDomainOverviewAsFeed,
  projectDomainOverviewAsStats,
  projectDomainOverviewAverageRows,
  projectDomainOverviewDomainRows,
  projectDomainOverviewEmptyDescription,
  projectDomainOverviewGeneratedAtLabel,
  projectDomainOverviewLifecycleRows,
  projectDomainOverviewLimitChipLabel,
  projectDomainOverviewRecentRows,
  projectDomainOverviewStatRows,
  projectDomainOverviewSummary,
} from "./projectDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const ORG = "11111111-1111-4111-8111-111111111111";
const P1 = "aaaaaaaa-1111-4111-8111-111111111111";
const P2 = "bbbbbbbb-2222-4222-8222-222222222222";

function project(id: string, overrides: Partial<ProjectFeedItem> = {}): ProjectFeedItem {
  return {
    project_id: id,
    org_id: ORG,
    org_name: "Studio Org",
    name: "A Short Film",
    description: "A short film project",
    lifecycle: "active",
    created_by: "22222222-2222-4222-8222-222222222222",
    created_at: "2026-01-01T00:59:00Z",
    updated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

function overview(overrides: Partial<ProjectDomainOverview> = {}): ProjectDomainOverview {
  return {
    counts: {
      total: 8,
      active: 6,
      archived: 2,
      total_assets: 14,
      total_conversations: 5,
      total_jobs: 20,
      average_assets_per_project: 1.75,
      average_jobs_per_project: 2.5,
    },
    by_lifecycle: [
      { lifecycle: "active", count: 6 },
      { lifecycle: "archived", count: 2 },
    ],
    recent_projects: [
      project(P1),
      project(P2, {
        name: "Splat Scene",
        org_name: "Other Org",
        description: null,
        lifecycle: "archived",
        created_at: "2026-01-01T00:30:00Z",
      }),
    ],
    newest_project_at: "2026-01-01T00:59:00Z",
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: ProjectDomainOverview = {
  counts: {
    total: 0,
    active: 0,
    archived: 0,
    total_assets: 0,
    total_conversations: 0,
    total_jobs: 0,
  },
  by_lifecycle: [],
  recent_projects: [],
  newest_project_at: null,
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildProjectDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds org-scoped options", () => {
    expect(buildProjectDomainOverviewOptions(ORG, 25)).toEqual({ orgId: ORG, recentLimit: 25 });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_PROJECT_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(PROJECT_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(PROJECT_DOMAIN_OVERVIEW_RECENT_LIMITS.map(projectDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the ProjectStats view model", () => {
    const stats = projectDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total: 8,
      active: 6,
      archived: 2,
      total_assets: 14,
      total_conversations: 5,
      total_jobs: 20,
      average_assets_per_project: 1.75,
      average_jobs_per_project: 2.5,
      newest_project_at: "2026-01-01T00:59:00Z",
      generated_at: "2026-01-01T01:00:00Z",
    });
    expect(stats.by_lifecycle).toHaveLength(2);
  });

  it("zero-fills every ProjectStats field for a missing snapshot", () => {
    const stats = projectDomainOverviewAsStats(undefined);
    expect(stats).toMatchObject({
      total: 0,
      active: 0,
      archived: 0,
      total_assets: 0,
      total_conversations: 0,
      total_jobs: 0,
      by_lifecycle: [],
      newest_project_at: null,
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: {
        total: -4,
        active: Number.NaN,
        archived: Number.POSITIVE_INFINITY,
        total_assets: -1,
        total_conversations: Number.NaN,
        total_jobs: -9,
      },
    });
    const stats = projectDomainOverviewAsStats(bad);
    expect(stats.total).toBe(0);
    expect(stats.active).toBe(0);
    expect(stats.archived).toBe(0);
    expect(stats.total_assets).toBe(0);
    expect(stats.total_conversations).toBe(0);
    expect(stats.total_jobs).toBe(0);
  });

  it("maps the bounded recent page onto the ProjectFeed view model with a whole-scope total", () => {
    const feed = projectDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(8);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.project_id).toBe(P1);
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(projectDomainOverviewAsFeed(null)).toEqual({ items: [], total: 0, generated_at: "" });
  });
});

describe("stat cards and breakdowns", () => {
  it("renders the four canonical portfolio cards plus the bounded recent count", () => {
    const rows = projectDomainOverviewStatRows(overview(), NOW);
    expect(rows.map((row) => row.key)).toEqual([
      "total",
      "active",
      "archived",
      "newest",
      "recent",
    ]);
    expect(rows[0]).toMatchObject({ label: "Total projects", value: "8" });
    expect(rows[1]).toMatchObject({ label: "Active", value: "6" });
    expect(rows[2]).toMatchObject({ label: "Archived", value: "2" });
    expect(rows[3]).toMatchObject({ label: "Newest project", value: "1 minute ago" });
    expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = projectDomainOverviewStatRows(undefined, NOW);
    expect(rows.map((row) => row.value)).toEqual(["0", "0", "0", "—", "0"]);
  });

  it("reuses the canonical zero-filled lifecycle distribution with correct shares", () => {
    const rows = projectDomainOverviewLifecycleRows(overview());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ lifecycle: "active", label: "Active", count: 6, percent: 75, tone: "success" });
    expect(rows[1]).toMatchObject({ lifecycle: "archived", label: "Archived", count: 2, percent: 25, tone: "neutral" });
  });

  it("reuses the canonical cross-domain totals and per-project averages", () => {
    expect(projectDomainOverviewDomainRows(overview()).map((row) => row.value)).toEqual([
      "14",
      "5",
      "20",
    ]);
    expect(projectDomainOverviewAverageRows(overview()).map((row) => row.value)).toEqual([
      "1.75",
      "2.5",
    ]);
  });

  it("zero-fills lifecycle, domain and average breakdowns for a missing snapshot", () => {
    expect(projectDomainOverviewLifecycleRows(undefined).every((row) => row.count === 0)).toBe(true);
    expect(projectDomainOverviewDomainRows(undefined).map((row) => row.value)).toEqual(["0", "0", "0"]);
    expect(projectDomainOverviewAverageRows(undefined).map((row) => row.value)).toEqual(["—", "—"]);
  });
});

describe("recent project rows", () => {
  it("maps recent projects to render-ready rows in wire order", () => {
    const rows = projectDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      projectId: P1,
      orgName: "Studio Org",
      name: "A Short Film",
      descriptionLabel: "A short film project",
      lifecycleLabel: "Active",
      lifecycleTone: "success",
      relativeTime: "1 minute ago",
    });
    expect(rows[1]).toMatchObject({
      projectId: P2,
      orgName: "Other Org",
      name: "Splat Scene",
      descriptionLabel: "No description",
      lifecycleLabel: "Archived",
      lifecycleTone: "neutral",
      relativeTime: "30 minutes ago",
    });
  });

  it("returns no rows for a missing snapshot", () => {
    expect(projectDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasProjectDomainOverviewData(overview())).toBe(true);
    expect(hasProjectDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasProjectDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a generated-at label", () => {
    expect(projectDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("now");
    expect(projectDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(projectDomainOverviewSummary(overview())).toBe("8 projects · 6 active · 14 assets");
    expect(projectDomainOverviewSummary(emptyOverview)).toBe("0 projects · 0 active · 0 assets");
  });

  it("provides scope-aware empty-state copy", () => {
    expect(projectDomainOverviewEmptyDescription(true)).toContain("this organization");
    expect(projectDomainOverviewEmptyDescription(false)).toContain("every organization");
  });
});

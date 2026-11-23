import { describe, expect, it } from "vitest";
import type { SearchDomainOverview, SearchFeedItem } from "../../lib/types";
import {
  buildSearchDomainOverviewOptions,
  DEFAULT_SEARCH_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasSearchDomainOverviewData,
  SEARCH_DOMAIN_OVERVIEW_RECENT_LIMITS,
  searchDomainOverviewAsFeed,
  searchDomainOverviewAsStats,
  searchDomainOverviewEmptyDescription,
  searchDomainOverviewGeneratedAtLabel,
  searchDomainOverviewKindRows,
  searchDomainOverviewLimitChipLabel,
  searchDomainOverviewNewestLabel,
  searchDomainOverviewRecentRows,
  searchDomainOverviewStatRows,
  searchDomainOverviewSummary,
} from "./searchDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const PROJECT_A = "proj-aaaa-2222";

function document(overrides: Partial<SearchFeedItem> = {}): SearchFeedItem {
  return {
    kind: "project",
    id: "doc-aaaa-1111",
    title: "A Short Film",
    subtitle: "A two-minute short",
    project_id: PROJECT_A,
    project_name: "A Short Film Project",
    updated_at: "2026-01-01T00:45:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<SearchDomainOverview> = {}): SearchDomainOverview {
  return {
    counts: { total_documents: 12 },
    by_kind: [
      { kind: "project", count: 3 },
      { kind: "asset", count: 7 },
      { kind: "conversation", count: 2 },
    ],
    recent_documents: [
      document(),
      document({
        kind: "asset",
        id: "doc-bbbb-2222",
        title: "Character concept",
        subtitle: null,
        project_id: null,
        project_name: null,
        updated_at: "2026-01-01T00:20:00Z",
      }),
    ],
    newest_document_at: "2026-01-01T00:45:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

describe("searchDomainOverviewHelpers", () => {
  describe("query options", () => {
    it("uses the router default limit and chip set", () => {
      expect(DEFAULT_SEARCH_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
      expect(SEARCH_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    });

    it("omits an unset project scope and keeps a bounded recent limit", () => {
      expect(buildSearchDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
      expect(buildSearchDomainOverviewOptions(PROJECT_A, 25)).toEqual({
        projectId: PROJECT_A,
        recentLimit: 25,
      });
    });

    it("labels recent-page chips", () => {
      expect(searchDomainOverviewLimitChipLabel(5)).toBe("5");
      expect(searchDomainOverviewLimitChipLabel(25)).toBe("25");
    });
  });

  describe("canonical projections", () => {
    it("maps whole-scope counts and breakdowns onto SearchStats", () => {
      expect(searchDomainOverviewAsStats(overview())).toEqual({
        total_documents: 12,
        by_kind: overview().by_kind,
        newest_document_at: "2026-01-01T00:45:00Z",
        generated_at: "2026-01-01T00:59:30Z",
      });
    });

    it("uses the whole-scope document total for the feed projection, not the page size", () => {
      const feed = searchDomainOverviewAsFeed(overview());
      expect(feed.total).toBe(12);
      expect(feed.items).toHaveLength(2);
      expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    });

    it("returns zero-filled canonical models for a missing snapshot", () => {
      expect(searchDomainOverviewAsStats().total_documents).toBe(0);
      expect(searchDomainOverviewAsStats().by_kind).toEqual([]);
      expect(searchDomainOverviewAsStats().generated_at).toBe("");
      expect(searchDomainOverviewAsFeed().total).toBe(0);
      expect(searchDomainOverviewAsFeed().items).toEqual([]);
    });

    it("zeroes negative or non-finite counts defensively", () => {
      const stats = searchDomainOverviewAsStats({
        ...overview(),
        counts: { total_documents: Number.NaN },
      });
      expect(stats.total_documents).toBe(0);
    });
  });

  describe("stat cards and breakdowns", () => {
    it("appends a recent-page card to the canonical search stat cards", () => {
      const rows = searchDomainOverviewStatRows(overview(), NOW);
      expect(rows).toHaveLength(5);
      expect(rows.map((row) => row.key)).toEqual([
        "documents",
        "newest",
        "kinds",
        "coverage",
        "recent",
      ]);
      expect(rows[0]?.value).toBe("12");
      expect(rows[4]?.value).toBe("2");
    });

    it("renders a complete zero-filled kind distribution when absent", () => {
      const rows = searchDomainOverviewKindRows(undefined);
      expect(rows.map((row) => row.kind)).toEqual(["project", "asset", "conversation"]);
      expect(rows.every((row) => row.count === 0 && row.percent === 0)).toBe(true);
    });

    it("preserves newest-first wire order for recent rows", () => {
      const rows = searchDomainOverviewRecentRows(overview(), NOW);
      expect(rows.map((row) => row.key)).toEqual(["project:doc-aaaa-1111", "asset:doc-bbbb-2222"]);
      expect(rows[0]?.title).toBe("A Short Film");
      expect(rows[0]?.projectName).toBe("A Short Film Project");
      expect(rows[1]?.projectName).toBe("Unknown project");
      expect(rows[0]?.relativeTime).toBe("15 minutes ago");
    });
  });

  describe("summary, labels and empty states", () => {
    it("derives a one-line summary from whole-scope counters", () => {
      expect(searchDomainOverviewSummary(overview())).toBe(
        "12 indexed documents · 3 projects · 7 assets · 2 conversations",
      );
      expect(searchDomainOverviewSummary()).toBe("0 indexed documents");
    });

    it("derives recency and generated-at labels safely", () => {
      expect(searchDomainOverviewNewestLabel(overview(), NOW)).toBe("15 minutes ago");
      expect(searchDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
      expect(searchDomainOverviewNewestLabel()).toBe("");
      expect(searchDomainOverviewGeneratedAtLabel()).toBe("");
    });

    it("detects populated data only for snapshots with searchable documents", () => {
      expect(hasSearchDomainOverviewData(overview())).toBe(true);
      expect(
        hasSearchDomainOverviewData(overview({ counts: { total_documents: 0 } })),
      ).toBe(false);
      expect(hasSearchDomainOverviewData()).toBe(false);
    });

    it("returns scope-aware empty copy", () => {
      expect(searchDomainOverviewEmptyDescription(false)).toContain("every project");
      expect(searchDomainOverviewEmptyDescription(true)).toContain("this project");
    });
  });
});

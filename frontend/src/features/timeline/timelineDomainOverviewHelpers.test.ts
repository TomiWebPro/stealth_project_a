import { describe, expect, it } from "vitest";
import type { TimelineDomainOverview, TimelineEntry } from "../../lib/types";
import {
  buildTimelineDomainOverviewOptions,
  DEFAULT_TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasTimelineDomainOverviewData,
  TIMELINE_DOMAIN_OVERVIEW_KIND_FILTERS,
  TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMITS,
  timelineDomainOverviewAsFeed,
  timelineDomainOverviewAsStats,
  timelineDomainOverviewEmptyDescription,
  timelineDomainOverviewGeneratedAtLabel,
  timelineDomainOverviewKindChipLabel,
  timelineDomainOverviewKindRows,
  timelineDomainOverviewLimitChipLabel,
  timelineDomainOverviewNavigation,
  timelineDomainOverviewNewestLabel,
  timelineDomainOverviewProjectRows,
  timelineDomainOverviewRecentRows,
  timelineDomainOverviewStatRows,
  timelineDomainOverviewSummary,
} from "./timelineDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT_A = "11111111-1111-4111-8111-111111111111";
const PROJECT_B = "22222222-2222-4222-8222-222222222222";

function entry(overrides: Partial<TimelineEntry> = {}): TimelineEntry {
  return {
    kind: "job",
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    project_id: PROJECT_A,
    occurred_at: "2026-01-01T00:30:00Z",
    label: "Lora training",
    detail: "succeeded",
    tone: "success",
    ...overrides,
  };
}

function overview(overrides: Partial<TimelineDomainOverview> = {}): TimelineDomainOverview {
  return {
    counts: { total_entries: 9, total_projects: 2 },
    by_kind: [
      { kind: "job", count: 5 },
      { kind: "asset", count: 3 },
      { kind: "message", count: 1 },
    ],
    by_project: [
      { project_id: PROJECT_A, entries: 6 },
      { project_id: PROJECT_B, entries: 3 },
    ],
    recent_entries: [
      entry(),
      entry({
        kind: "asset",
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        label: "Hero image",
        detail: null,
        tone: "info",
      }),
    ],
    newest_entry_at: "2026-01-01T00:30:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

describe("timelineDomainOverviewHelpers", () => {
  describe("query options and chips", () => {
    it("uses the router default and the canonical page sizes", () => {
      expect(DEFAULT_TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
      expect(TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
      expect(TIMELINE_DOMAIN_OVERVIEW_KIND_FILTERS.map((filter) => filter.value)).toEqual([
        "all",
        "project",
        "asset",
        "job",
        "conversation",
        "message",
        "comment",
        "upload",
      ]);
    });

    it("omits unset project/kind scopes and keeps a bounded recent limit", () => {
      expect(buildTimelineDomainOverviewOptions(undefined, "all", 10)).toEqual({ recentLimit: 10 });
      expect(buildTimelineDomainOverviewOptions(PROJECT_A, "job", 25)).toEqual({
        projectId: PROJECT_A,
        kind: "job",
        recentLimit: 25,
      });
    });

    it("labels kind and recent-page chips", () => {
      expect(timelineDomainOverviewKindChipLabel("all")).toBe("All");
      expect(timelineDomainOverviewKindChipLabel("asset")).toBe("Assets");
      expect(timelineDomainOverviewLimitChipLabel(25)).toBe("25");
    });
  });

  describe("canonical projections", () => {
    it("maps whole-scope counts and breakdowns onto TimelineStats", () => {
      expect(timelineDomainOverviewAsStats(overview())).toEqual({
        total_entries: 9,
        total_projects: 2,
        by_kind: overview().by_kind,
        by_project: overview().by_project,
        newest_entry_at: "2026-01-01T00:30:00Z",
        generated_at: "2026-01-01T00:59:30Z",
      });
    });

    it("zero-fills malformed or missing snapshot fields", () => {
      const broken = {
        counts: { total_entries: -4, total_projects: "many" },
        by_kind: undefined,
        by_project: undefined,
      } as unknown as TimelineDomainOverview;
      expect(timelineDomainOverviewAsStats(broken)).toMatchObject({
        total_entries: 0,
        total_projects: 0,
        by_kind: [],
        by_project: [],
        newest_entry_at: null,
        generated_at: "",
      });
      expect(timelineDomainOverviewAsStats()).toMatchObject({ total_entries: 0, total_projects: 0 });
    });

    it("uses the whole-scope entry total for the feed projection, not the page size", () => {
      const feed = timelineDomainOverviewAsFeed(overview());
      expect(feed.total).toBe(9);
      expect(feed.items).toEqual(overview().recent_entries);
      expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
      expect(timelineDomainOverviewAsFeed().total).toBe(0);
    });
  });

  describe("stat cards", () => {
    it("shows authoritative counters plus the bounded page size", () => {
      const rows = timelineDomainOverviewStatRows(overview(), NOW);
      expect(rows).toHaveLength(5);
      expect(rows.map((row) => row.key)).toEqual([
        "entries",
        "projects",
        "latest",
        "kinds",
        "recent",
      ]);
      expect(rows[0]).toMatchObject({ label: "Entries", value: "9" });
      expect(rows[1]).toMatchObject({ label: "Projects", value: "2" });
      expect(rows[3]).toMatchObject({ label: "Active kinds", value: "3" });
      expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
      expect(rows[2]?.value).toContain("ago");
    });

    it("stays zero-filled and render-safe without data", () => {
      const rows = timelineDomainOverviewStatRows(undefined, NOW);
      expect(rows.map((row) => row.value)).toEqual(["0", "0", "—", "0", "0"]);
    });
  });

  describe("breakdown rows", () => {
    it("preserves the zero-filled canonical kind distribution", () => {
      const rows = timelineDomainOverviewKindRows(overview());
      expect(rows.map((row) => row.kind)).toEqual([
        "project",
        "asset",
        "job",
        "conversation",
        "message",
        "comment",
        "upload",
      ]);
      expect(rows.find((row) => row.kind === "job")).toMatchObject({ count: 5, percent: 56 });
      expect(rows.find((row) => row.kind === "project")).toMatchObject({ count: 0, percent: 0 });
    });

    it("resolves project names and falls back to a short id", () => {
      const rows = timelineDomainOverviewProjectRows(overview(), {
        [PROJECT_A]: "Aurora Labs",
      });
      expect(rows.map((row) => row.projectId)).toEqual([PROJECT_A, PROJECT_B]);
      expect(rows[0]).toMatchObject({ label: "Aurora Labs", entries: 6, percent: 67 });
      expect(rows[1]?.label).toContain("…");
      expect(rows[1]).toMatchObject({ entries: 3 });
    });
  });

  describe("recent rows and deep links", () => {
    it("projects the bounded page through the canonical feed view model", () => {
      const rows = timelineDomainOverviewRecentRows(overview(), NOW);
      expect(rows).toHaveLength(2);
      expect(rows[0]).toMatchObject({
        key: `job:${entry().id}`,
        entityId: entry().id,
        kind: "job",
        kindLabel: "Job",
        tone: "success",
        label: "Lora training",
        projectId: PROJECT_A,
      });
      expect(rows[0]?.relativeTime).toContain("ago");
      expect(rows[1]).toMatchObject({ kind: "asset", kindLabel: "Asset", tone: "info", detail: "—" });
      expect(timelineDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
    });

    it("reuses the feed deep-link mapping without adding a route", () => {
      const [job, asset] = timelineDomainOverviewRecentRows(overview(), NOW);
      expect(job).toBeDefined();
      expect(asset).toBeDefined();
      expect(timelineDomainOverviewNavigation(job!)).toEqual({
        route: "projects",
        params: { projectId: PROJECT_A },
      });
      expect(timelineDomainOverviewNavigation(asset!)).toEqual({
        route: "assets",
        params: { assetId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" },
        assetsProjectId: PROJECT_A,
      });
    });
  });

  describe("states and labels", () => {
    it("detects missing, zero-filled and populated snapshots", () => {
      expect(hasTimelineDomainOverviewData()).toBe(false);
      expect(
        hasTimelineDomainOverviewData(
          overview({ counts: { total_entries: 0, total_projects: 0 }, by_kind: [], by_project: [], recent_entries: [] }),
        ),
      ).toBe(false);
      expect(hasTimelineDomainOverviewData(overview())).toBe(true);
      expect(
        hasTimelineDomainOverviewData(
          overview({ counts: { total_entries: 0, total_projects: 0 }, recent_entries: [entry()] }),
        ),
      ).toBe(true);
    });

    it("derives recency labels and a whole-scope summary", () => {
      expect(timelineDomainOverviewNewestLabel(overview(), NOW)).toContain("ago");
      expect(timelineDomainOverviewGeneratedAtLabel(overview(), NOW)).toContain("ago");
      expect(timelineDomainOverviewNewestLabel(undefined, NOW)).toBe("");
      expect(timelineDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
      expect(timelineDomainOverviewSummary(overview())).toBe("9 entries · 2 projects · 3 kinds");
      expect(timelineDomainOverviewSummary()).toBe("0 entries · 0 projects · 0 kinds");
    });

    it("returns scope-aware empty copy", () => {
      expect(timelineDomainOverviewEmptyDescription(false, false)).toContain("across the workspace");
      expect(timelineDomainOverviewEmptyDescription(true, false)).toContain("in this project");
      expect(timelineDomainOverviewEmptyDescription(false, true)).toContain("of this kind");
      expect(timelineDomainOverviewEmptyDescription(true, true)).toContain("in this project");
    });
  });
});

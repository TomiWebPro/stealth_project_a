import { describe, expect, it } from "vitest";
import type { ActivityDomainOverview, ActivityEvent } from "../../lib/types";
import {
  ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMITS,
  activityDomainOverviewAsFeed,
  activityDomainOverviewAsStats,
  activityDomainOverviewEmptyDescription,
  activityDomainOverviewGeneratedAtLabel,
  activityDomainOverviewKindRows,
  activityDomainOverviewLimitChipLabel,
  activityDomainOverviewProjectRows,
  activityDomainOverviewRecentRows,
  activityDomainOverviewStatRows,
  activityDomainOverviewSummary,
  buildActivityDomainOverviewOptions,
  DEFAULT_ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasActivityDomainOverviewData,
} from "./activityDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT = "11111111-1111-4111-8111-111111111111";
const OTHER_PROJECT = "cccccccc-3333-4333-8333-333333333333";
const ACTOR = "aaaaaaaa-1111-4111-8111-111111111111";

function event(id: string, overrides: Partial<ActivityEvent> = {}): ActivityEvent {
  return {
    id,
    kind: "asset",
    project_id: PROJECT,
    actor_id: ACTOR,
    label: "Frame registered",
    detail: "Shot s01_c01",
    timestamp: "2026-01-01T00:45:00Z",
    tone: "accent",
    ...overrides,
  };
}

function overview(overrides: Partial<ActivityDomainOverview> = {}): ActivityDomainOverview {
  return {
    counts: { total_events: 12, total_participants: 4 },
    by_kind: [
      { kind: "asset", count: 8 },
      { kind: "publish", count: 2 },
      { kind: "job", count: 1 },
      { kind: "comment", count: 1 },
    ],
    by_project: [
      { project_id: PROJECT, events: 7, participants: 3 },
      { project_id: OTHER_PROJECT, events: 5, participants: 1 },
    ],
    recent_events: [
      event("asset-1"),
      event("job-2", {
        kind: "job",
        project_id: OTHER_PROJECT,
        label: "Job submitted",
        detail: "lora-train",
        timestamp: "2026-01-01T00:30:00Z",
        tone: "warning",
      }),
    ],
    newest_event_at: "2026-01-01T00:45:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

const emptyOverview: ActivityDomainOverview = {
  counts: { total_events: 0, total_participants: 0 },
  by_kind: [],
  by_project: [],
  recent_events: [],
  newest_event_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildActivityDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildActivityDomainOverviewOptions(PROJECT, 25)).toEqual({
      projectId: PROJECT,
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMITS.map(activityDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the ActivityStats view model", () => {
    const stats = activityDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total_events: 12,
      total_participants: 4,
      newest_event_at: "2026-01-01T00:45:00Z",
      generated_at: "2026-01-01T00:59:30Z",
    });
    expect(stats.by_kind).toHaveLength(4);
    expect(stats.by_project).toHaveLength(2);
  });

  it("zero-fills every ActivityStats field for a missing snapshot", () => {
    expect(activityDomainOverviewAsStats(undefined)).toEqual({
      total_events: 0,
      total_participants: 0,
      by_kind: [],
      by_project: [],
      newest_event_at: null,
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: { total_events: -4, total_participants: Number.NaN },
    });
    const stats = activityDomainOverviewAsStats(bad);
    expect(stats.total_events).toBe(0);
    expect(stats.total_participants).toBe(0);
  });

  it("maps the bounded recent page onto the ActivityFeed view model with a whole-scope total", () => {
    const feed = activityDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(12);
    expect(feed.events).toHaveLength(2);
    expect(feed.events?.[0]?.id).toBe("asset-1");
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(activityDomainOverviewAsFeed(null)).toEqual({ events: [], total: 0 });
  });
});

describe("stat cards, breakdowns and recent rows", () => {
  it("renders the four canonical activity cards plus the bounded recent count", () => {
    const rows = activityDomainOverviewStatRows(overview(), NOW);
    expect(rows.map((row) => row.key)).toEqual([
      "events",
      "participants",
      "latest",
      "projects",
      "recent",
    ]);
    expect(rows[0]).toMatchObject({ label: "Events", value: "12" });
    expect(rows[1]).toMatchObject({ label: "Participants", value: "4" });
    expect(rows[2]).toMatchObject({ label: "Latest event", value: "15 minutes ago" });
    expect(rows[3]).toMatchObject({ label: "Active projects", value: "2" });
    expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = activityDomainOverviewStatRows(undefined, NOW);
    expect(rows.map((row) => row.value)).toEqual(["0", "0", "—", "0", "0"]);
  });

  it("reuses the canonical zero-filled four-kind distribution", () => {
    const rows = activityDomainOverviewKindRows(overview());
    expect(rows.map((row) => row.kind)).toEqual(["asset", "publish", "job", "comment"]);
    expect(rows[0]).toMatchObject({ count: 8, percent: 67, fraction: 8 / 12 });
    expect(rows.every((row) => row.fraction >= 0 && row.fraction <= 1)).toBe(true);
    expect(activityDomainOverviewKindRows(undefined).map((row) => row.count)).toEqual([0, 0, 0, 0]);
  });

  it("reuses the canonical descending project distribution with friendly names", () => {
    const rows = activityDomainOverviewProjectRows(overview(), { [PROJECT]: "Studio Org" });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ label: "Studio Org", events: 7, participants: 3 });
    expect(rows[1]).toMatchObject({ events: 5, participants: 1 });
    expect(activityDomainOverviewProjectRows(null)).toEqual([]);
  });

  it("maps recent events to render-ready rows in wire order", () => {
    const rows = activityDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      id: "asset-1",
      kindLabel: "Asset",
      label: "Frame registered",
      relativeTime: "15 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      id: "job-2",
      kindLabel: "Job",
      projectId: OTHER_PROJECT,
      relativeTime: "30 minutes ago",
    });
    expect(activityDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasActivityDomainOverviewData(overview())).toBe(true);
    expect(hasActivityDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasActivityDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a generated-at label", () => {
    expect(activityDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
    expect(activityDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(activityDomainOverviewSummary(overview())).toBe("12 events · 4 participants · 2 projects");
    expect(activityDomainOverviewSummary(emptyOverview)).toBe("0 events · 0 participants · 0 projects");
  });

  it("provides scope-aware empty-state copy", () => {
    expect(activityDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(activityDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});

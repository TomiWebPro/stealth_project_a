import { describe, expect, it } from "vitest";
import type { CollaborationDomainOverview } from "../../lib/types";
import {
  buildCollaborationDomainOverviewOptions,
  COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMITS,
  collaborationDomainOverviewAsFeed,
  collaborationDomainOverviewAsStats,
  collaborationDomainOverviewEmptyDescription,
  collaborationDomainOverviewGeneratedAtLabel,
  collaborationDomainOverviewLimitChipLabel,
  collaborationDomainOverviewNewestLabel,
  collaborationDomainOverviewProjectRows,
  collaborationDomainOverviewRecentRows,
  collaborationDomainOverviewStateRows,
  collaborationDomainOverviewStatRows,
  collaborationDomainOverviewSummary,
  DEFAULT_COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasCollaborationDomainOverviewData,
} from "./collaborationDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const P1 = "aaaaaaaa-1111-4111-8111-111111111111";
const P2 = "bbbbbbbb-2222-4222-8222-222222222222";

function overview(overrides: Partial<CollaborationDomainOverview> = {}): CollaborationDomainOverview {
  return {
    counts: { total_presence: 4, total_comments: 3, total_participants: 5 },
    by_state: [
      { state: "online", count: 2 },
      { state: "away", count: 1 },
      { state: "offline", count: 1 },
    ],
    by_project: [
      { project_id: P1, comments: 3, presence: 2 },
      { project_id: P2, comments: 0, presence: 2 },
    ],
    recent_signals: [
      {
        signal_id: "11111111-1111-4111-8111-111111111111",
        signal: "presence",
        project_id: P1,
        project_name: "A Short Film",
        actor_id: "u1111111-1111-4111-8111-111111111111",
        state: "online",
        occurred_at: "2026-01-01T00:59:00Z",
      },
      {
        signal_id: "22222222-2222-4222-8222-222222222222",
        signal: "comment",
        project_id: P2,
        project_name: "Splat Scene",
        actor_id: "u2222222-2222-4222-8222-222222222222",
        body: "Looks good  ",
        asset_id: "a2222222-2222-4222-8222-222222222222",
        occurred_at: "2025-12-31T23:00:00Z",
      },
    ],
    newest_presence_at: "2026-01-01T00:59:00Z",
    newest_comment_at: "2026-01-01T00:30:00Z",
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: CollaborationDomainOverview = {
  counts: { total_presence: 0, total_comments: 0, total_participants: 0 },
  by_state: [
    { state: "online", count: 0 },
    { state: "away", count: 0 },
    { state: "offline", count: 0 },
  ],
  by_project: [],
  recent_signals: [],
  newest_presence_at: null,
  newest_comment_at: null,
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildCollaborationDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildCollaborationDomainOverviewOptions(P1, 25)).toEqual({
      projectId: P1,
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMITS.map(collaborationDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps counts/breakdowns onto the CollaborationStats view model", () => {
    expect(collaborationDomainOverviewAsStats(overview())).toEqual({
      total_presence: 4,
      total_comments: 3,
      total_participants: 5,
      by_state: [
        { state: "online", count: 2 },
        { state: "away", count: 1 },
        { state: "offline", count: 1 },
      ],
      by_project: [
        { project_id: P1, comments: 3, presence: 2 },
        { project_id: P2, comments: 0, presence: 2 },
      ],
      newest_presence_at: "2026-01-01T00:59:00Z",
      newest_comment_at: "2026-01-01T00:30:00Z",
      generated_at: "2026-01-01T01:00:00Z",
    });
  });

  it("maps the recent page onto the CollaborationFeed view model with a whole-scope total", () => {
    const feed = collaborationDomainOverviewAsFeed(overview());
    expect(feed.items).toHaveLength(2);
    expect(feed.total).toBe(7);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
  });

  it("returns zero-filled view models for a missing snapshot", () => {
    expect(collaborationDomainOverviewAsStats(undefined)).toEqual({
      total_presence: 0,
      total_comments: 0,
      total_participants: 0,
      by_state: [],
      by_project: [],
      newest_presence_at: null,
      newest_comment_at: null,
      generated_at: "",
    });
    expect(collaborationDomainOverviewAsFeed(undefined)).toEqual({
      items: [],
      total: 0,
      generated_at: "",
    });
  });

  it("sanitizes malformed counts", () => {
    const stats = collaborationDomainOverviewAsStats({
      ...overview(),
      counts: { total_presence: -4, total_comments: Number.NaN, total_participants: 2.9 },
    });
    expect(stats.total_presence).toBe(0);
    expect(stats.total_comments).toBe(0);
    expect(stats.total_participants).toBe(2);
  });
});

describe("derived display values", () => {
  it("derives four canonical cards plus the bounded recent-shown card", () => {
    const rows = collaborationDomainOverviewStatRows(overview(), NOW);
    expect(rows.map((row) => row.key)).toEqual([
      "presence",
      "comments",
      "participants",
      "latest",
      "recent",
    ]);
    expect(rows.find((row) => row.key === "presence")?.value).toBe("4");
    expect(rows.find((row) => row.key === "comments")?.value).toBe("3");
    expect(rows.find((row) => row.key === "participants")?.value).toBe("5");
    expect(rows.find((row) => row.key === "recent")?.value).toBe("2");
  });

  it("derives a zero-filled presence-state distribution with shares", () => {
    const rows = collaborationDomainOverviewStateRows(overview());
    expect(rows.map((row) => [row.state, row.count, row.percent])).toEqual([
      ["online", 2, 50],
      ["away", 1, 25],
      ["offline", 1, 25],
    ]);
  });

  it("derives a fully zero-filled state distribution for an empty snapshot", () => {
    const rows = collaborationDomainOverviewStateRows(emptyOverview);
    expect(rows.map((row) => row.count)).toEqual([0, 0, 0]);
    expect(rows.every((row) => row.fraction === 0)).toBe(true);
  });

  it("sorts per-project activity by comments then presence then id and resolves friendly names", () => {
    const rows = collaborationDomainOverviewProjectRows(overview(), { [P2]: "Splat Scene" });
    expect(rows.map((row) => [row.label, row.activity])).toEqual([
      [P1.slice(0, 8) + "…", 5],
      ["Splat Scene", 2],
    ]);
  });

  it("derives render-ready recent signals with shared feed labels/tones", () => {
    const rows = collaborationDomainOverviewRecentRows(overview(), NOW);
    expect(rows.map((row) => [row.signal, row.signalLabel, row.hasAsset, row.hasState])).toEqual([
      ["presence", "Presence", false, true],
      ["comment", "Comment", true, false],
    ]);
    expect(rows[1]?.bodyPreview).toBe("Looks good");
    expect(rows[0]?.projectName).toBe("A Short Film");
  });

  it("derives an empty recent list for a missing snapshot", () => {
    expect(collaborationDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("presence, summary and empty-state copy", () => {
  it("detects populated vs empty snapshots", () => {
    expect(hasCollaborationDomainOverviewData(overview())).toBe(true);
    expect(hasCollaborationDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasCollaborationDomainOverviewData(undefined)).toBe(false);
  });

  it("derives the newest-activity recency from the two authoritative signals", () => {
    expect(collaborationDomainOverviewNewestLabel(overview(), NOW)).toBe("1 minute ago");
    expect(collaborationDomainOverviewNewestLabel(emptyOverview, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(collaborationDomainOverviewSummary(overview())).toBe(
      "4 presence · 3 comments · 5 participants",
    );
    expect(collaborationDomainOverviewSummary(undefined)).toBe(
      "0 presence · 0 comments · 0 participants",
    );
  });

  it("derives a generated-at footer label", () => {
    expect(collaborationDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("now");
    expect(collaborationDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("provides scope-aware empty-state copy", () => {
    expect(collaborationDomainOverviewEmptyDescription(true)).toContain("in this project");
    expect(collaborationDomainOverviewEmptyDescription(false)).toContain("across the workspace");
  });
});

import { describe, expect, it } from "vitest";
import type { CommentDomainOverview, CommentFeedItem } from "../../lib/types";
import {
  buildCommentDomainOverviewOptions,
  COMMENT_DOMAIN_OVERVIEW_RECENT_LIMITS,
  commentDomainOverviewAsFeed,
  commentDomainOverviewAsStats,
  commentDomainOverviewAuthorRows,
  commentDomainOverviewEmptyDescription,
  commentDomainOverviewGeneratedAtLabel,
  commentDomainOverviewLimitChipLabel,
  commentDomainOverviewProjectRows,
  commentDomainOverviewRecentRows,
  commentDomainOverviewReferenceRows,
  commentDomainOverviewStatRows,
  commentDomainOverviewSummary,
  DEFAULT_COMMENT_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasCommentDomainOverviewData,
} from "./commentDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT = "11111111-1111-4111-8111-111111111111";
const OTHER_PROJECT = "cccccccc-3333-4333-8333-333333333333";
const A1 = "aaaaaaaa-1111-4111-8111-111111111111";
const A2 = "bbbbbbbb-2222-4222-8222-222222222222";

function comment(id: string, overrides: Partial<CommentFeedItem> = {}): CommentFeedItem {
  return {
    comment_id: id,
    project_id: PROJECT,
    project_name: "Studio Org",
    asset_id: A1,
    author_id: "user-1",
    body: "  First   look\n at the shot.  ",
    created_at: "2026-01-01T00:45:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<CommentDomainOverview> = {}): CommentDomainOverview {
  return {
    counts: { total_comments: 12, total_authors: 4, total_projects: 3 },
    by_reference: [
      { reference: "asset", count: 8 },
      { reference: "project", count: 4 },
    ],
    by_project: [
      { project_id: PROJECT, comments: 7, authors: 3 },
      { project_id: OTHER_PROJECT, comments: 5, authors: 1 },
    ],
    by_author: [
      { author_id: "user-1", comments: 5 },
      { author_id: "user-2", comments: 4 },
    ],
    recent_comments: [
      comment(A1),
      comment(A2, {
        project_id: OTHER_PROJECT,
        project_name: "Second Project",
        asset_id: null,
        author_id: "user-2",
        body: "Second note",
        created_at: "2026-01-01T00:30:00Z",
      }),
    ],
    newest_comment_at: "2026-01-01T00:45:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

const emptyOverview: CommentDomainOverview = {
  counts: { total_comments: 0, total_authors: 0, total_projects: 0 },
  by_reference: [],
  by_project: [],
  by_author: [],
  recent_comments: [],
  newest_comment_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildCommentDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildCommentDomainOverviewOptions(PROJECT, 25)).toEqual({
      projectId: PROJECT,
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_COMMENT_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(COMMENT_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(COMMENT_DOMAIN_OVERVIEW_RECENT_LIMITS.map(commentDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the CommentStats view model", () => {
    const stats = commentDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total_comments: 12,
      total_authors: 4,
      total_projects: 3,
      newest_comment_at: "2026-01-01T00:45:00Z",
      generated_at: "2026-01-01T00:59:30Z",
    });
    expect(stats.by_reference).toHaveLength(2);
    expect(stats.by_project).toHaveLength(2);
    expect(stats.by_author).toHaveLength(2);
  });

  it("zero-fills every CommentStats field for a missing snapshot", () => {
    expect(commentDomainOverviewAsStats(undefined)).toEqual({
      total_comments: 0,
      total_authors: 0,
      total_projects: 0,
      by_reference: [],
      by_project: [],
      by_author: [],
      newest_comment_at: null,
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: { total_comments: -4, total_authors: Number.NaN, total_projects: -2 },
    });
    const stats = commentDomainOverviewAsStats(bad);
    expect(stats.total_comments).toBe(0);
    expect(stats.total_authors).toBe(0);
    expect(stats.total_projects).toBe(0);
  });

  it("maps the bounded recent page onto the CommentFeed view model with a whole-scope total", () => {
    const feed = commentDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(12);
    expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.comment_id).toBe(A1);
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(commentDomainOverviewAsFeed(null)).toEqual({ items: [], total: 0, generated_at: "" });
  });
});

describe("stat cards, breakdowns and recent rows", () => {
  it("renders the four canonical comment cards plus the bounded recent count", () => {
    const rows = commentDomainOverviewStatRows(overview(), NOW);
    expect(rows.map((row) => row.key)).toEqual([
      "comments",
      "authors",
      "projects",
      "latest",
      "recent",
    ]);
    expect(rows[0]).toMatchObject({ label: "Comments", value: "12" });
    expect(rows[1]).toMatchObject({ label: "Authors", value: "4" });
    expect(rows[2]).toMatchObject({ label: "Projects", value: "3" });
    expect(rows[3]).toMatchObject({ label: "Latest comment", value: "15 minutes ago" });
    expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = commentDomainOverviewStatRows(undefined, NOW);
    expect(rows.map((row) => row.value)).toEqual(["0", "0", "0", "—", "0"]);
  });

  it("reuses the canonical zero-filled reference distribution in asset/project order", () => {
    const rows = commentDomainOverviewReferenceRows(overview());
    expect(rows.map((row) => row.reference)).toEqual(["asset", "project"]);
    expect(rows[0]).toMatchObject({ count: 8, percent: 67, fraction: 8 / 12 });
    expect(rows.every((row) => row.fraction >= 0 && row.fraction <= 1)).toBe(true);
    expect(commentDomainOverviewReferenceRows(undefined).map((row) => row.count)).toEqual([0, 0]);
  });

  it("reuses the canonical descending project distribution with friendly names", () => {
    const rows = commentDomainOverviewProjectRows(overview(), { [PROJECT]: "Studio Org" });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ label: "Studio Org", comments: 7, authors: 3, activity: 10 });
    expect(rows[1]).toMatchObject({ comments: 5, authors: 1, activity: 6 });
    expect(commentDomainOverviewProjectRows(null)).toEqual([]);
  });

  it("reuses the canonical descending author distribution", () => {
    const rows = commentDomainOverviewAuthorRows(overview());
    expect(rows.map((row) => row.comments)).toEqual([5, 4]);
    expect(rows[0]?.authorId).toBe("user-1");
    expect(commentDomainOverviewAuthorRows(undefined)).toEqual([]);
  });

  it("maps recent comments to render-ready rows in wire order", () => {
    const rows = commentDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      commentId: A1,
      projectName: "Studio Org",
      bodyPreview: "First look at the shot.",
      hasAsset: true,
      relativeTime: "15 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      commentId: A2,
      projectName: "Second Project",
      hasAsset: false,
      relativeTime: "30 minutes ago",
    });
    expect(commentDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasCommentDomainOverviewData(overview())).toBe(true);
    expect(hasCommentDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasCommentDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a generated-at label", () => {
    expect(commentDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
    expect(commentDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(commentDomainOverviewSummary(overview())).toBe("12 comments · 4 authors · 3 projects");
    expect(commentDomainOverviewSummary(emptyOverview)).toBe("0 comments · 0 authors · 0 projects");
  });

  it("provides scope-aware empty-state copy", () => {
    expect(commentDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(commentDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});

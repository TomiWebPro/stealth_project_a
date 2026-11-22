import { describe, expect, it } from "vitest";

import { deriveActivityFeed } from "./activity";
import { deriveActivityStats } from "./activityStats";
import {
  DEFAULT_ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveActivityDomainOverview,
  activityDomainOverviewQueryParams,
  validateActivityDomainOverviewArgs,
} from "./activityDomainOverview";
import type { Asset, Comment, Job } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const USER_A = "0b5c1e2a-0000-4000-8000-0000000000aa";
const USER_B = "0b5c1e2a-0000-4000-8000-0000000000bb";

function asset(id: string, projectId: string, createdAt: string, published: boolean): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: id,
    status: "ready",
    creator_id: USER_A,
    tags: [],
    storage: { key: `Output/${id}`, size_bytes: 1, content_type: "image/png" },
    created_at: createdAt,
    updated_at: createdAt,
    ...(published
      ? { metadata: { publish_receipt: { publisher: USER_B, comment: "Published" } } }
      : {}),
  };
}

function job(id: string, projectId: string, createdAt: string, status: Job["status"]): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "text-to-image",
    status,
    created_by: USER_B,
    created_at: createdAt,
  } as unknown as Job;
}

function comment(id: string, projectId: string, createdAt: string, authorId: string): Comment {
  return {
    id,
    project_id: projectId,
    author_id: authorId,
    body: `comment ${id}`,
    created_at: createdAt,
  } as unknown as Comment;
}

const ASSETS: readonly Asset[] = [
  asset("0b5c1e2a-2000-4000-8000-000000000001", P1, "2026-03-18T08:00:00.000Z", true),
  asset("0b5c1e2a-2000-4000-8000-000000000002", P2, "2026-03-18T07:00:00.000Z", false),
];
const JOBS: readonly Job[] = [
  job("0b5c1e2a-3000-4000-8000-000000000001", P1, "2026-03-18T09:00:00.000Z", "succeeded"),
];
const COMMENTS: readonly Comment[] = [
  comment("0b5c1e2a-4000-4000-8000-000000000001", P1, "2026-03-18T10:00:00.000Z", USER_A),
];

describe("deriveActivityDomainOverview", () => {
  it("returns a zero-filled snapshot when there are no events", () => {
    expect(deriveActivityDomainOverview([], [], [], NOW)).toEqual({
      counts: { total_events: 0, total_participants: 0 },
      by_kind: [
        { kind: "asset", count: 0 },
        { kind: "publish", count: 0 },
        { kind: "job", count: 0 },
        { kind: "comment", count: 0 },
      ],
      by_project: [],
      recent_events: [],
      newest_event_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveActivityDomainOverview(ASSETS, JOBS, COMMENTS, NOW);
    const stats = deriveActivityStats(ASSETS, JOBS, COMMENTS, NOW);
    const feed = deriveActivityFeed(ASSETS, JOBS, COMMENTS, {
      limit: DEFAULT_ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_events: stats.total_events,
      total_participants: stats.total_participants,
    });
    expect(overview.by_kind).toEqual(stats.by_kind);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_events).toEqual(feed.events);
    expect(overview.newest_event_at).toBe(stats.newest_event_at);
    expect(overview.generated_at).toBe(NOW);
    expect(overview.counts.total_events).toBeGreaterThan(0);
    expect(overview.newest_event_at).toBe("2026-03-18T10:00:00.000Z");
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveActivityDomainOverview(ASSETS, JOBS, COMMENTS, NOW);
    const limited = deriveActivityDomainOverview(ASSETS, JOBS, COMMENTS, NOW, {
      recentLimit: 1,
    });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_kind).toEqual(whole.by_kind);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_event_at).toBe(whole.newest_event_at);
    expect(limited.recent_events).toEqual(whole.recent_events?.slice(0, 1));
  });

  it("scopes the whole snapshot to one project", () => {
    const overview = deriveActivityDomainOverview(ASSETS, JOBS, COMMENTS, NOW, {
      projectId: P2,
    });
    const stats = deriveActivityStats(ASSETS, JOBS, COMMENTS, NOW, { projectId: P2 });

    expect(overview.counts).toEqual({
      total_events: stats.total_events,
      total_participants: stats.total_participants,
    });
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.by_project?.every((row) => row.project_id === P2)).toBe(true);
    expect(overview.recent_events?.every((event) => event.project_id === P2)).toBe(true);
  });
});

describe("validateActivityDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateActivityDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateActivityDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateActivityDomainOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])(
    "rejects an out-of-range recent limit (%s)",
    (recentLimit) => {
      expect(() => validateActivityDomainOverviewArgs({ recentLimit })).toThrowError();
    },
  );
});

describe("activityDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(activityDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(activityDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});

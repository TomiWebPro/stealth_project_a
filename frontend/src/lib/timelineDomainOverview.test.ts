import { describe, expect, it } from "vitest";

import type { Asset, Comment, Conversation, Job, Message, Project } from "./types";
import {
  DEFAULT_TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveTimelineDomainOverview,
  timelineDomainOverviewQueryParams,
  validateTimelineDomainOverviewArgs,
} from "./timelineDomainOverview";
import { deriveTimeline } from "./timeline";
import { deriveTimelineStats } from "./timelineStats";
import type { TimelineKind } from "./types";
import type { TimelineSeeds, TimelineUpload } from "./timeline";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "00000000-0000-4000-8000-0000000000ff";

function project(id: string, name: string, createdAt: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    name,
    description: `About ${name}`,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: createdAt,
    updated_at: createdAt,
  };
}

function asset(id: string, createdAt: string): Asset {
  return {
    id,
    project_id: P1,
    type: "image",
    name: `asset-${id}`,
    creator_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    storage: { key: `Output/${id}`, size_bytes: 1, content_type: "image/png" },
    version: 1,
    created_at: createdAt,
    updated_at: createdAt,
  };
}

function job(id: string, createdAt: string): Job {
  return {
    id,
    project_id: P2,
    operation_id: "dataset-prep",
    schema_version: "v1",
    status: "running",
    attempt: 1,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: createdAt,
  };
}

function seeds(overrides: Partial<TimelineSeeds> = {}): TimelineSeeds {
  return {
    projects: [
      project(P1, "Moonshot", "2026-01-01T00:00:00.000Z"),
      project(P2, "Brand", "2026-01-02T00:00:00.000Z"),
    ],
    assets: [asset("0b5c1e2a-2000-4000-8000-000000000001", "2026-01-03T00:00:00.000Z")],
    jobs: [job("0b5c1e2a-3000-4000-8000-000000000001", "2026-01-04T00:00:00.000Z")],
    conversations: [] as Conversation[],
    messages: [] as Message[],
    comments: [] as Comment[],
    uploads: [] as TimelineUpload[],
    now: NOW,
    ...overrides,
  };
}

describe("deriveTimelineDomainOverview", () => {
  it("returns a zero-filled snapshot when the authoritative stores are empty", () => {
    const empty = deriveTimelineDomainOverview({
      projects: [],
      assets: [],
      jobs: [],
      conversations: [],
      messages: [],
      comments: [],
      uploads: [],
      now: NOW,
    });
    expect(empty.counts).toEqual({ total_entries: 0, total_projects: 0 });
    expect(empty.by_kind?.every((row) => row.count === 0)).toBe(true);
    expect(empty.by_kind).toHaveLength(7);
    expect(empty.by_project).toEqual([]);
    expect(empty.recent_entries).toEqual([]);
    expect(empty.newest_entry_at).toBeNull();
    expect(empty.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the three views cannot drift", () => {
    const source = seeds();
    const overview = deriveTimelineDomainOverview(source);
    const stats = deriveTimelineStats(source);
    const feed = deriveTimeline(source, { limit: DEFAULT_TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMIT });

    expect(overview.counts).toEqual({
      total_entries: stats.total_entries,
      total_projects: stats.total_projects,
    });
    expect(overview.counts.total_entries).toBe(4);
    expect(overview.by_kind).toEqual(stats.by_kind);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_entries).toEqual(feed.items);
    expect(overview.newest_entry_at).toBe(stats.newest_entry_at);
    expect(overview.newest_entry_at).toBe("2026-01-04T00:00:00.000Z");
    expect(overview.generated_at).toBe(NOW);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const source = seeds();
    const whole = deriveTimelineDomainOverview(source);
    const limited = deriveTimelineDomainOverview(source, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_kind).toEqual(whole.by_kind);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_entry_at).toBe(whole.newest_entry_at);
    expect(limited.recent_entries).toEqual(whole.recent_entries?.slice(0, 1));
    expect(limited.recent_entries?.map((entry) => entry.occurred_at)).toEqual([
      "2026-01-04T00:00:00.000Z",
    ]);
  });

  it("narrows only the recent page by kind, leaving counts and breakdowns whole-scope", () => {
    const source = seeds();
    const whole = deriveTimelineDomainOverview(source);
    const filtered = deriveTimelineDomainOverview(source, {
      kind: "asset" as TimelineKind,
    });

    expect(filtered.counts).toEqual(whole.counts);
    expect(filtered.by_kind).toEqual(whole.by_kind);
    expect(filtered.by_project).toEqual(whole.by_project);
    expect(filtered.newest_entry_at).toBe(whole.newest_entry_at);
    expect(filtered.recent_entries?.every((entry) => entry.kind === "asset")).toBe(true);
    expect(filtered.recent_entries?.map((entry) => entry.kind)).toEqual(["asset"]);
  });

  it("applies the project scope to both projections", () => {
    const source = seeds();
    const byProject = deriveTimelineDomainOverview(source, { projectId: P2 });

    expect(byProject.counts.total_entries).toBe(2);
    expect(byProject.counts.total_projects).toBe(1);
    expect(byProject.recent_entries?.every((entry) => entry.project_id === P2)).toBe(true);
    expect(byProject.newest_entry_at).toBe("2026-01-04T00:00:00.000Z");
  });

  it("zero-fills a well-formed project scope with no entries", () => {
    const empty = deriveTimelineDomainOverview(seeds(), { projectId: UNKNOWN });
    expect(empty.counts).toEqual({ total_entries: 0, total_projects: 0 });
    expect(empty.recent_entries).toEqual([]);
    expect(empty.newest_entry_at).toBeNull();
  });
});

describe("validateTimelineDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateTimelineDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateTimelineDomainOverviewArgs({
        projectId: P1,
        kind: "asset",
        recentLimit: 50,
      }),
    ).not.toThrow();
  });

  it.each([
    { projectId: "not-a-uuid", field: "project_id" },
    { kind: "bogus" as never, field: "kind" },
  ])("rejects an invalid scope with the shared 422 envelope ($field)", ({ field, ...options }) => {
    try {
      validateTimelineDomainOverviewArgs(options);
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({ status: 422, code: "validation_error", details: [{ field }] });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateTimelineDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("timelineDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(timelineDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the scopes and page bound", () => {
    expect(
      timelineDomainOverviewQueryParams({ projectId: P1, kind: "asset", recentLimit: 2 }),
    ).toEqual({ project_id: P1, kind: "asset", recent_limit: 2 });
  });
});

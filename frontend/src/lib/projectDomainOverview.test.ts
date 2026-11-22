import { describe, expect, it } from "vitest";

import type { Asset, Conversation, Job, Organization, Project } from "./types";
import { PROJECT_LIFECYCLES, deriveProjectStats } from "./projectStats";
import { deriveProjectFeed } from "./projectFeed";
import {
  DEFAULT_PROJECT_OVERVIEW_RECENT_LIMIT,
  deriveProjectDomainOverview,
  projectDomainOverviewQueryParams,
  validateProjectDomainOverviewArgs,
} from "./projectDomainOverview";

const NOW = "2026-03-20T10:30:00.000Z";
const ORG_A = "0b5c1e2a-0000-4000-8000-00000000000a";
const ORG_B = "0b5c1e2a-0000-4000-8000-00000000000b";
const ORG_UNKNOWN = "0b5c1e2a-0000-4000-8000-0000000000ff";
const CREATOR = "0b5c1e2a-0000-4000-8000-0000000000aa";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";

const PROJECTS: readonly Project[] = [
  {
    id: P1,
    org_id: ORG_A,
    name: "Alpha",
    created_by: CREATOR,
    created_at: "2026-01-02T00:00:00.000Z",
    updated_at: "2026-01-02T00:00:00.000Z",
  },
  {
    id: P2,
    org_id: ORG_A,
    name: "Beta",
    archived: true,
    created_by: CREATOR,
    created_at: "2026-01-03T00:00:00.000Z",
    updated_at: "2026-01-03T00:00:00.000Z",
  },
  {
    id: P3,
    org_id: ORG_B,
    name: "Gamma",
    created_by: CREATOR,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
];

const ORGANIZATIONS: readonly Organization[] = [
  { id: ORG_A, name: "Studio Org", slug: "studio", created_at: "2026-01-01T00:00:00.000Z" },
  { id: ORG_B, name: "Other Org", slug: "other", created_at: "2026-01-01T00:00:00.000Z" },
];

function asset(id: string, projectId: string, overrides: Partial<Asset> = {}): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `asset-${id}`,
    status: "ready",
    creator_id: CREATOR,
    storage: { key: `assets/${id}`, size_bytes: 100, content_type: "image/png" },
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function conversation(id: string, projectId: string): Conversation {
  return {
    id,
    project_id: projectId,
    title: `conversation-${id}`,
    created_by: CREATOR,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

function job(id: string, projectId: string): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "text-to-image",
    schema_version: "1.0.0",
    status: "succeeded",
    created_by: CREATOR,
    created_at: "2026-01-01T00:00:00.000Z",
  };
}

const ASSETS: readonly Asset[] = [
  asset("a1", P1),
  asset("a2", P1, { status: "deleted" }),
  asset("a3", P2),
  asset("a4", P3),
];
const CONVERSATIONS: readonly Conversation[] = [
  conversation("c1", P1),
  conversation("c2", P2),
  conversation("c3", P3),
];
const JOBS: readonly Job[] = [job("j1", P1), job("j2", P1), job("j3", P2), job("j4", P3)];

describe("deriveProjectDomainOverview", () => {
  it("returns a zero-filled snapshot when no projects are in scope", () => {
    expect(deriveProjectDomainOverview([], [], [], [], [], NOW)).toEqual({
      counts: {
        total: 0,
        active: 0,
        archived: 0,
        total_assets: 0,
        total_conversations: 0,
        total_jobs: 0,
        average_assets_per_project: 0,
        average_jobs_per_project: 0,
      },
      by_lifecycle: PROJECT_LIFECYCLES.map((lifecycle) => ({ lifecycle, count: 0 })),
      recent_projects: [],
      newest_project_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveProjectDomainOverview(
      PROJECTS,
      ASSETS,
      CONVERSATIONS,
      JOBS,
      ORGANIZATIONS,
      NOW,
    );
    const stats = deriveProjectStats(PROJECTS, ASSETS, CONVERSATIONS, JOBS, NOW);
    const feed = deriveProjectFeed(PROJECTS, ORGANIZATIONS, NOW, {
      limit: DEFAULT_PROJECT_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total: stats.total,
      active: stats.active,
      archived: stats.archived,
      total_assets: stats.total_assets,
      total_conversations: stats.total_conversations,
      total_jobs: stats.total_jobs,
      average_assets_per_project: stats.average_assets_per_project,
      average_jobs_per_project: stats.average_jobs_per_project,
    });
    expect(overview.by_lifecycle).toEqual(stats.by_lifecycle);
    expect(overview.recent_projects).toEqual(feed.items);
    expect(overview.newest_project_at).toBe(stats.newest_project_at);
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (created_at, project_id) tie-break.
    expect(overview.recent_projects?.map((item) => item.project_id)).toEqual([P2, P1, P3]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveProjectDomainOverview(
      PROJECTS,
      ASSETS,
      CONVERSATIONS,
      JOBS,
      ORGANIZATIONS,
      NOW,
    );
    const limited = deriveProjectDomainOverview(
      PROJECTS,
      ASSETS,
      CONVERSATIONS,
      JOBS,
      ORGANIZATIONS,
      NOW,
      { recentLimit: 1 },
    );

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_lifecycle).toEqual(whole.by_lifecycle);
    expect(limited.newest_project_at).toBe(whole.newest_project_at);
    expect(limited.recent_projects).toEqual(whole.recent_projects?.slice(0, 1));
  });

  it("scopes counts, breakdowns and recent projects to one organization", () => {
    const overview = deriveProjectDomainOverview(
      PROJECTS,
      ASSETS,
      CONVERSATIONS,
      JOBS,
      ORGANIZATIONS,
      NOW,
      { orgId: ORG_A },
    );

    expect(overview.counts.total).toBe(2);
    expect(overview.counts.total_assets).toBe(2); // the soft-deleted asset is excluded
    expect(overview.recent_projects?.every((item) => item.org_id === ORG_A)).toBe(true);
    expect(overview.recent_projects?.map((item) => item.project_id)).toEqual([P2, P1]);

    // An unknown-but-valid org yields a zero-filled snapshot, never an error.
    const empty = deriveProjectDomainOverview(
      PROJECTS,
      ASSETS,
      CONVERSATIONS,
      JOBS,
      ORGANIZATIONS,
      NOW,
      { orgId: ORG_UNKNOWN },
    );
    expect(empty.counts.total).toBe(0);
    expect(empty.by_lifecycle).toEqual(PROJECT_LIFECYCLES.map((l) => ({ lifecycle: l, count: 0 })));
    expect(empty.recent_projects).toEqual([]);
    expect(empty.newest_project_at).toBeNull();
  });
});

describe("validateProjectDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateProjectDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateProjectDomainOverviewArgs({ orgId: ORG_A, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed org id with the shared 422 envelope", () => {
    try {
      validateProjectDomainOverviewArgs({ orgId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "org_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateProjectDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("projectDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(projectDomainOverviewQueryParams()).toEqual({
      org_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the org scope and page bound", () => {
    expect(projectDomainOverviewQueryParams({ orgId: ORG_A, recentLimit: 2 })).toEqual({
      org_id: ORG_A,
      recent_limit: 2,
    });
  });
});

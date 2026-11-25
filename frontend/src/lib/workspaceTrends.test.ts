import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import {
  ASSETS,
  ASSET_RELATIONSHIPS,
  ASSET_VERSIONS,
  COMMENTS,
  CONVERSATIONS,
  EXTENSIONS,
  JOBS,
  JOB_EVENTS,
  JOB_RETRIES,
  MESSAGES,
  ORGANIZATIONS,
  ORGANIZATION_MEMBERS,
  ORCHESTRATION_PLANS,
  ORCHESTRATION_RUNS,
  PIPELINE_CHAINS,
  PRESENCE,
  PROJECTS,
  REFERENCE_NOW,
  UPLOADS,
  USERS,
} from "./mock/data";
import type { WorkspaceCalendarDomain, WorkspaceDomain } from "./types";
import { domainCalendarDays } from "./workspaceCalendar";
import {
  DEFAULT_WORKSPACE_TREND_WINDOW,
  WORKSPACE_TREND_DOMAINS,
  WORKSPACE_TRENDS_PROJECT_SCOPED,
  deriveWorkspaceTrends,
  validateWorkspaceTrendsArgs,
  workspaceTrendDirection,
  workspaceTrendsQueryParams,
} from "./workspaceTrends";
import type { WorkspaceTrendsOptions, WorkspaceTrendsSeeds } from "./workspaceTrends";

const filmId = PROJECTS.find((p) => p.name.startsWith("Moonshot"))?.id ?? "";
const unknownProject = "00000000-0000-4000-8000-000000000000";
const ALL_DAYS = 1_000_000_000;

function seeds(): WorkspaceTrendsSeeds {
  return {
    assets: ASSETS,
    projects: PROJECTS,
    conversations: CONVERSATIONS,
    messages: MESSAGES,
    comments: COMMENTS,
    organizations: ORGANIZATIONS,
    members: ORGANIZATION_MEMBERS,
    users: USERS,
    extensions: EXTENSIONS,
    pipelineChains: PIPELINE_CHAINS,
    relationships: ASSET_RELATIONSHIPS,
    presences: PRESENCE,
    plans: ORCHESTRATION_PLANS,
    runs: ORCHESTRATION_RUNS,
    jobs: JOBS,
    uploads: UPLOADS,
    events: JOB_EVENTS,
    retries: JOB_RETRIES,
    versions: ASSET_VERSIONS,
    now: REFERENCE_NOW,
  };
}

/** Independent recent/prior window count, used to check the derivation's arithmetic. */
function expectedCounts(
  source: WorkspaceTrendsSeeds,
  domain: WorkspaceCalendarDomain,
  window: number,
  projectId?: string,
): { recent: number; prior: number } {
  const anchor = new Date(`${source.now.slice(0, 10)}T00:00:00.000Z`).getTime();
  const day = 86_400_000;
  const recentStart = anchor - (window - 1) * day;
  const priorStart = anchor - (2 * window - 1) * day;
  const priorEnd = anchor - window * day;
  let recent = 0;
  let prior = 0;
  for (const bucket of domainCalendarDays(domain, source, {
    ...(projectId !== undefined ? { projectId } : {}),
    days: ALL_DAYS,
  })) {
    const stamp = new Date(`${bucket.date}T00:00:00.000Z`).getTime();
    if (stamp >= recentStart && stamp <= anchor) recent += bucket.count;
    else if (stamp >= priorStart && stamp <= priorEnd) prior += bucket.count;
  }
  return { recent, prior };
}

describe("workspaceTrendDirection", () => {
  it("classifies every movement exactly as the backend repository", () => {
    expect(workspaceTrendDirection(0, 0)).toBe("inactive");
    expect(workspaceTrendDirection(3, 0)).toBe("new");
    expect(workspaceTrendDirection(5, 3)).toBe("up");
    expect(workspaceTrendDirection(2, 3)).toBe("down");
    expect(workspaceTrendDirection(3, 3)).toBe("flat");
  });
});

describe("deriveWorkspaceTrends", () => {
  it("zero-fills all 23 domains in canonical order and sums the whole-scope values", () => {
    const directory = deriveWorkspaceTrends(seeds());
    expect(directory.generated_at).toBe(REFERENCE_NOW);
    expect(directory.trends?.map((row) => row.domain)).toEqual([...WORKSPACE_TREND_DOMAINS]);
    expect(directory.trends).toHaveLength(23);
    expect(directory.trends?.reduce((sum, row) => sum + row.recent_count, 0)).toBe(
      directory.total_recent,
    );
    expect(directory.trends?.reduce((sum, row) => sum + row.prior_count, 0)).toBe(
      directory.total_prior,
    );
    expect(directory.trending_up).toBe(
      directory.trends?.filter((row) => row.trend === "up").length ?? 0,
    );
  });

  it("reads each domain's counts from its own canonical calendar and derives the change", () => {
    const source = seeds();
    const directory = deriveWorkspaceTrends(source);
    for (const domain of ["job", "asset", "comment", "project", "user"] as const) {
      const expected = expectedCounts(source, domain, DEFAULT_WORKSPACE_TREND_WINDOW);
      const row = directory.trends?.find((entry) => entry.domain === domain);
      expect(row?.recent_count).toBe(expected.recent);
      expect(row?.prior_count).toBe(expected.prior);
      expect(row?.trend).toBe(workspaceTrendDirection(expected.recent, expected.prior));
      expect(row?.change_percent).toBe(
        expected.prior > 0
          ? Math.round(((expected.recent - expected.prior) * 100 * 10) / expected.prior) / 10
          : 0,
      );
    }
  });

  it("narrows to one domain and zero-fills every other domain", () => {
    const source = seeds();
    const directory = deriveWorkspaceTrends(source, { domain: "job" });
    const expected = expectedCounts(source, "job", DEFAULT_WORKSPACE_TREND_WINDOW);
    expect(directory.trends?.find((row) => row.domain === "job")).toMatchObject({
      recent_count: expected.recent,
      prior_count: expected.prior,
      trend: workspaceTrendDirection(expected.recent, expected.prior),
    });
    expect(
      directory.trends?.every(
        (row) =>
          row.domain === "job" ||
          (row.recent_count === 0 &&
            row.prior_count === 0 &&
            row.trend === "inactive" &&
            row.change_percent === 0),
      ),
    ).toBe(true);
    expect(directory.total_recent).toBe(expected.recent);
    expect(directory.total_prior).toBe(expected.prior);
  });

  it("uses a bounded window for both compared ranges", () => {
    const source = seeds();
    const narrow = deriveWorkspaceTrends(source, { window: 1 });
    const expected = WORKSPACE_TREND_DOMAINS.map((domain) =>
      expectedCounts(source, domain as WorkspaceCalendarDomain, 1),
    );
    expect(narrow.total_recent).toBe(expected.reduce((sum, count) => sum + count.recent, 0));
    expect(narrow.total_prior).toBe(expected.reduce((sum, count) => sum + count.prior, 0));
    const oneDay = expectedCounts(source, "job", 1);
    expect(narrow.trends?.find((row) => row.domain === "job")).toMatchObject({
      recent_count: oneDay.recent,
      prior_count: oneDay.prior,
    });
  });

  it("scopes project-aware domains to the requested project and skips org/global domains", () => {
    const source = seeds();
    const directory = deriveWorkspaceTrends(source, { projectId: filmId });
    expect(
      directory.trends?.every(
        (row) =>
          WORKSPACE_TRENDS_PROJECT_SCOPED.has(row.domain) ||
          (row.recent_count === 0 && row.prior_count === 0 && row.trend === "inactive"),
      ),
    ).toBe(true);
    const expected = expectedCounts(source, "job", DEFAULT_WORKSPACE_TREND_WINDOW, filmId);
    expect(directory.trends?.find((row) => row.domain === "job")).toMatchObject({
      recent_count: expected.recent,
      prior_count: expected.prior,
    });
    expect(directory.trends?.find((row) => row.domain === "user")?.recent_count).toBe(0);
  });

  it("yields an empty directory for a non-project domain under a project scope", () => {
    const directory = deriveWorkspaceTrends(seeds(), { domain: "user", projectId: filmId });
    expect(directory.total_recent).toBe(0);
    expect(directory.total_prior).toBe(0);
    expect(directory.trending_up).toBe(0);
    expect(
      directory.trends?.every(
        (row) => row.recent_count === 0 && row.prior_count === 0 && row.trend === "inactive",
      ),
    ).toBe(true);
  });

  it("propagates a normalized 404 for an unknown project, like the backend repository guard", () => {
    expect(() => deriveWorkspaceTrends(seeds(), { projectId: unknownProject })).toThrowError(
      ApiError,
    );
    try {
      deriveWorkspaceTrends(seeds(), { projectId: unknownProject });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });

  it("returns a zero-filled directory for empty stores", () => {
    const source = seeds();
    const directory = deriveWorkspaceTrends({
      ...source,
      assets: [],
      projects: [],
      conversations: [],
      messages: [],
      comments: [],
      organizations: [],
      members: [],
      users: [],
      extensions: [],
      pipelineChains: [],
      relationships: [],
      presences: [],
      plans: [],
      runs: [],
      jobs: [],
      uploads: [],
      events: [],
      retries: [],
      versions: [],
    });
    expect(directory.total_recent).toBe(0);
    expect(directory.total_prior).toBe(0);
    expect(directory.trending_up).toBe(0);
    expect(
      directory.trends?.every(
        (row) => row.recent_count === 0 && row.prior_count === 0 && row.trend === "inactive",
      ),
    ).toBe(true);
  });
});

describe("validateWorkspaceTrendsArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceTrendsArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceTrendsArgs({ domain: "job", projectId: filmId, window: 90 }),
    ).not.toThrow();
  });

  it.each([
    { domain: "bogus" as WorkspaceDomain },
    { projectId: "not-a-uuid" },
    { window: 0 },
    { window: 91 },
    { window: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceTrendsArgs(bad as WorkspaceTrendsOptions)).toThrowError(ApiError);
    try {
      validateWorkspaceTrendsArgs(bad as WorkspaceTrendsOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceTrendsQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceTrendsQueryParams()).toEqual({
      domain: undefined,
      project_id: undefined,
      window: undefined,
    });
    expect(workspaceTrendsQueryParams({ domain: "asset", projectId: filmId, window: 7 })).toEqual({
      domain: "asset",
      project_id: filmId,
      window: 7,
    });
  });
});

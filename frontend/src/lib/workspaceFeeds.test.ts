import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveAssetFeed } from "./assetFeed";
import { deriveJobFeed } from "./jobFeed";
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
import type { WorkspaceDomain } from "./types";
import { domainCalendarDays } from "./workspaceCalendar";
import {
  WORKSPACE_FEED_DOMAINS,
  WORKSPACE_FEEDS_PROJECT_SCOPED,
  deriveWorkspaceFeeds,
  validateWorkspaceFeedsArgs,
  workspaceFeedsQueryParams,
} from "./workspaceFeeds";
import type { WorkspaceFeedsOptions, WorkspaceFeedsSeeds } from "./workspaceFeeds";

const filmId = PROJECTS.find((p) => p.name.startsWith("Moonshot"))?.id ?? "";
const unknownProject = "00000000-0000-4000-8000-000000000000";
const ALL_DAYS = 1_000_000_000;
const ALL_ITEMS = 1_000_000_000;

function seeds(): WorkspaceFeedsSeeds {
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

const entry = (domain: WorkspaceDomain) =>
  deriveWorkspaceFeeds(seeds()).feeds?.find((row) => row.domain === domain);

describe("deriveWorkspaceFeeds", () => {
  it("zero-fills all 23 domains in canonical order and sums the whole-scope total", () => {
    const directory = deriveWorkspaceFeeds(seeds());
    expect(directory.generated_at).toBe(REFERENCE_NOW);
    expect(directory.feeds?.map((row) => row.domain)).toEqual([...WORKSPACE_FEED_DOMAINS]);
    expect(directory.feeds).toHaveLength(23);
    expect(directory.feeds?.reduce((sum, row) => sum + row.total, 0)).toBe(directory.total_items);
  });

  it("reads every total from its own canonical per-domain feed derivation", () => {
    expect(entry("job")?.total).toBe(
      deriveJobFeed(JOBS, PROJECTS, REFERENCE_NOW, { limit: ALL_ITEMS }).total,
    );
    expect(entry("asset")?.total).toBe(
      deriveAssetFeed(ASSETS, PROJECTS, REFERENCE_NOW, { limit: ALL_ITEMS }).total,
    );
  });

  it("reads every newest day from its own canonical per-domain calendar", () => {
    const source = seeds();
    for (const domain of ["job", "asset", "comment", "project", "user"] as const) {
      const days = domainCalendarDays(domain, source, { days: ALL_DAYS });
      expect(entry(domain)?.newest_day ?? null).toBe(days[0]?.date ?? null);
    }
  });

  it("reports the newest active day across all domains as latest_day", () => {
    const directory = deriveWorkspaceFeeds(seeds());
    const newest = directory.feeds
      ?.map((row) => row.newest_day)
      .filter((value): value is string => Boolean(value))
      .sort()
      .pop();
    expect(directory.latest_day ?? null).toBe(newest ?? null);
  });

  it("narrows to one domain and zero-fills every other domain", () => {
    const directory = deriveWorkspaceFeeds(seeds(), { domain: "job" });
    expect(directory.feeds?.find((row) => row.domain === "job")?.total).toBe(
      deriveJobFeed(JOBS, PROJECTS, REFERENCE_NOW, { limit: ALL_ITEMS }).total,
    );
    expect(
      directory.feeds?.every(
        (row) => row.domain === "job" || (row.total === 0 && (row.newest_day ?? null) === null),
      ),
    ).toBe(true);
    expect(directory.total_items).toBe(
      deriveJobFeed(JOBS, PROJECTS, REFERENCE_NOW, { limit: ALL_ITEMS }).total,
    );
  });

  it("scopes project-aware domains to the requested project and skips org/global domains", () => {
    const directory = deriveWorkspaceFeeds(seeds(), { projectId: filmId });
    expect(
      directory.feeds?.every(
        (row) =>
          WORKSPACE_FEEDS_PROJECT_SCOPED.has(row.domain) ||
          (row.total === 0 && (row.newest_day ?? null) === null),
      ),
    ).toBe(true);
    expect(directory.feeds?.find((row) => row.domain === "job")?.total).toBe(
      deriveJobFeed(JOBS, PROJECTS, REFERENCE_NOW, { projectId: filmId, limit: ALL_ITEMS }).total,
    );
    expect(directory.feeds?.find((row) => row.domain === "user")?.total).toBe(0);
  });

  it("yields an empty directory for a non-project domain under a project scope", () => {
    const directory = deriveWorkspaceFeeds(seeds(), { domain: "user", projectId: filmId });
    expect(directory.total_items).toBe(0);
    expect(directory.latest_day ?? null).toBeNull();
    expect(directory.feeds?.every((row) => row.total === 0 && (row.newest_day ?? null) === null)).toBe(
      true,
    );
  });

  it("propagates a normalized 404 for an unknown project, like the backend repository guard", () => {
    expect(() => deriveWorkspaceFeeds(seeds(), { projectId: unknownProject })).toThrowError(ApiError);
    try {
      deriveWorkspaceFeeds(seeds(), { projectId: unknownProject });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });

  it("returns a zero-filled directory for empty stores", () => {
    const source = seeds();
    const directory = deriveWorkspaceFeeds({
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
    expect(directory.total_items).toBe(0);
    expect(directory.latest_day ?? null).toBeNull();
    expect(directory.feeds?.every((row) => row.total === 0 && (row.newest_day ?? null) === null)).toBe(
      true,
    );
  });
});

describe("validateWorkspaceFeedsArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceFeedsArgs()).not.toThrow();
    expect(() => validateWorkspaceFeedsArgs({ domain: "job", projectId: filmId })).not.toThrow();
  });

  it.each([{ domain: "bogus" as WorkspaceDomain }, { projectId: "not-a-uuid" }])(
    "rejects an invalid option with a normalized 422 envelope (%o)",
    (bad) => {
      expect(() => validateWorkspaceFeedsArgs(bad as WorkspaceFeedsOptions)).toThrowError(ApiError);
      try {
        validateWorkspaceFeedsArgs(bad as WorkspaceFeedsOptions);
      } catch (cause) {
        expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      }
    },
  );
});

describe("workspaceFeedsQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceFeedsQueryParams()).toEqual({ domain: undefined, project_id: undefined });
    expect(workspaceFeedsQueryParams({ domain: "asset", projectId: filmId })).toEqual({
      domain: "asset",
      project_id: filmId,
    });
  });
});

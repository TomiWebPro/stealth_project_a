import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveAssetStats } from "./assetStats";
import { deriveCommentStats } from "./commentStats";
import { deriveExtensionStats } from "./extensionStats";
import { deriveJobStats } from "./jobStats";
import { deriveTagStats } from "./tagStats";
import { deriveUserStats } from "./userStats";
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
import type { WorkspaceStatsDomain } from "./types";
import {
  WORKSPACE_STATS_DOMAINS,
  WORKSPACE_STATS_PROJECT_SCOPED,
  deriveWorkspaceStats,
  validateWorkspaceStatsArgs,
  workspaceStatsQueryParams,
} from "./workspaceStats";
import type { WorkspaceStatsOptions, WorkspaceStatsSeeds } from "./workspaceStats";

const filmId = PROJECTS.find((p) => p.name.startsWith("Moonshot"))?.id ?? "";
const unknownProject = "00000000-0000-4000-8000-000000000000";

function seeds(): WorkspaceStatsSeeds {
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

describe("deriveWorkspaceStats", () => {
  it("zero-fills all 23 domains in canonical order and sums them into total", () => {
    const snapshot = deriveWorkspaceStats(seeds());
    expect(snapshot.generated_at).toBe(REFERENCE_NOW);
    expect(snapshot.by_domain?.map((bucket) => bucket.domain)).toEqual([...WORKSPACE_STATS_DOMAINS]);
    const summed = (snapshot.by_domain ?? []).reduce((total, bucket) => total + bucket.count, 0);
    expect(summed).toBe(snapshot.total);
  });

  it("reads every headline from its own canonical per-domain stats derivation", () => {
    const snapshot = deriveWorkspaceStats(seeds());
    const count = (domain: WorkspaceStatsDomain) =>
      snapshot.by_domain?.find((bucket) => bucket.domain === domain)?.count;
    expect(count("job")).toBe(deriveJobStats(JOBS, REFERENCE_NOW).total);
    expect(count("asset")).toBe(deriveAssetStats(ASSETS, REFERENCE_NOW).total);
    expect(count("comment")).toBe(deriveCommentStats(COMMENTS, REFERENCE_NOW).total_comments);
    expect(count("extension")).toBe(deriveExtensionStats(EXTENSIONS, REFERENCE_NOW).total_registered);
    expect(
      count("tag"),
    ).toBe(deriveTagStats({ assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW }).total_tags);
    expect(
      count("user"),
    ).toBe(
      deriveUserStats({
        users: USERS,
        organizations: ORGANIZATIONS,
        members: ORGANIZATION_MEMBERS,
        now: REFERENCE_NOW,
      }).total_users,
    );
  });

  it("narrows to one domain and zero-fills every other domain", () => {
    const snapshot = deriveWorkspaceStats(seeds(), { domain: "job" });
    expect(snapshot.by_domain?.find((bucket) => bucket.domain === "job")?.count).toBe(
      deriveJobStats(JOBS, REFERENCE_NOW).total,
    );
    expect(
      snapshot.by_domain?.every(
        (bucket) => bucket.domain === "job" || bucket.count === 0,
      ),
    ).toBe(true);
    expect(snapshot.total).toBe(deriveJobStats(JOBS, REFERENCE_NOW).total);
  });

  it("scopes project-aware domains to the requested project and skips org/global domains", () => {
    const snapshot = deriveWorkspaceStats(seeds(), { projectId: filmId });
    expect(
      snapshot.by_domain?.every(
        (bucket) => WORKSPACE_STATS_PROJECT_SCOPED.has(bucket.domain) || bucket.count === 0,
      ),
    ).toBe(true);
    expect(snapshot.by_domain?.find((bucket) => bucket.domain === "job")?.count).toBe(
      deriveJobStats(JOBS, REFERENCE_NOW, { projectId: filmId }).total,
    );
    expect(snapshot.by_domain?.find((bucket) => bucket.domain === "user")?.count).toBe(0);
  });

  it("yields an all-zero snapshot for a non-project domain under a project scope", () => {
    const snapshot = deriveWorkspaceStats(seeds(), { domain: "user", projectId: filmId });
    expect(snapshot.total).toBe(0);
    expect(snapshot.by_domain?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("propagates a normalized 404 for an unknown project, like the backend repository guard", () => {
    expect(() => deriveWorkspaceStats(seeds(), { projectId: unknownProject })).toThrowError(
      ApiError,
    );
    try {
      deriveWorkspaceStats(seeds(), { projectId: unknownProject });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });

  it("returns a zero-filled snapshot for empty stores", () => {
    const empty = seeds();
    const snapshot = deriveWorkspaceStats({
      ...empty,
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
    expect(snapshot.total).toBe(0);
    expect(snapshot.by_domain?.every((bucket) => bucket.count === 0)).toBe(true);
  });
});

describe("validateWorkspaceStatsArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceStatsArgs()).not.toThrow();
    expect(() => validateWorkspaceStatsArgs({ domain: "job", projectId: filmId })).not.toThrow();
  });

  it.each([
    { domain: "bogus" as WorkspaceStatsDomain },
    { projectId: "not-a-uuid" },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceStatsArgs(bad as WorkspaceStatsOptions)).toThrowError(ApiError);
    try {
      validateWorkspaceStatsArgs(bad as WorkspaceStatsOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceStatsQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceStatsQueryParams()).toEqual({
      domain: undefined,
      project_id: undefined,
    });
    expect(workspaceStatsQueryParams({ domain: "asset", projectId: filmId })).toEqual({
      domain: "asset",
      project_id: filmId,
    });
  });
});

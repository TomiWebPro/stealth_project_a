import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveAssetStats } from "./assetStats";
import { deriveCommentStats } from "./commentStats";
import { deriveJobStats } from "./jobStats";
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
import { deriveWorkspaceCalendar } from "./workspaceCalendar";
import {
  WORKSPACE_DOMAINS,
  WORKSPACE_DOMAINS_PROJECT_SCOPED,
  deriveWorkspaceDomains,
  validateWorkspaceDomainsArgs,
  workspaceDomainsQueryParams,
} from "./workspaceDomains";
import type { WorkspaceDomainsOptions, WorkspaceDomainsSeeds } from "./workspaceDomains";

const filmId = PROJECTS.find((p) => p.name.startsWith("Moonshot"))?.id ?? "";
const unknownProject = "00000000-0000-4000-8000-000000000000";
const ALL_DAYS = 1_000_000_000;

function seeds(): WorkspaceDomainsSeeds {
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
  deriveWorkspaceDomains(seeds()).domains?.find((row) => row.domain === domain);

describe("deriveWorkspaceDomains", () => {
  it("zero-fills all 23 domains in canonical order and sums the whole-scope totals", () => {
    const directory = deriveWorkspaceDomains(seeds());
    expect(directory.generated_at).toBe(REFERENCE_NOW);
    expect(directory.domains?.map((row) => row.domain)).toEqual([...WORKSPACE_DOMAINS]);
    expect(directory.total_domains).toBe(23);
    expect(directory.domains?.reduce((sum, row) => sum + row.records, 0)).toBe(
      directory.total_records,
    );
    expect(directory.domains?.reduce((sum, row) => sum + row.active_days, 0)).toBe(
      directory.total_active_days,
    );
  });

  it("reads every record count from its own canonical per-domain stats derivation", () => {
    expect(entry("job")?.records).toBe(deriveJobStats(JOBS, REFERENCE_NOW).total);
    expect(entry("asset")?.records).toBe(deriveAssetStats(ASSETS, REFERENCE_NOW).total);
    expect(entry("comment")?.records).toBe(
      deriveCommentStats(COMMENTS, REFERENCE_NOW).total_comments,
    );
  });

  it("reads every active-day count from its own canonical per-domain calendar", () => {
    const source = seeds();
    for (const domain of ["job", "asset", "comment", "project", "user"] as const) {
      expect(entry(domain)?.active_days).toBe(
        deriveWorkspaceCalendar(source, { domain, days: ALL_DAYS }).total,
      );
    }
  });

  it("narrows to one domain and zero-fills every other domain", () => {
    const directory = deriveWorkspaceDomains(seeds(), { domain: "job" });
    expect(directory.total_domains).toBe(1);
    expect(directory.domains?.find((row) => row.domain === "job")?.records).toBe(
      deriveJobStats(JOBS, REFERENCE_NOW).total,
    );
    expect(
      directory.domains?.every(
        (row) => row.domain === "job" || (row.records === 0 && row.active_days === 0),
      ),
    ).toBe(true);
    expect(directory.total_records).toBe(deriveJobStats(JOBS, REFERENCE_NOW).total);
  });

  it("scopes project-aware domains to the requested project and skips org/global domains", () => {
    const directory = deriveWorkspaceDomains(seeds(), { projectId: filmId });
    expect(
      directory.domains?.every(
        (row) => WORKSPACE_DOMAINS_PROJECT_SCOPED.has(row.domain) || (row.records === 0 && row.active_days === 0),
      ),
    ).toBe(true);
    expect(directory.domains?.find((row) => row.domain === "job")?.records).toBe(
      deriveJobStats(JOBS, REFERENCE_NOW, { projectId: filmId }).total,
    );
    expect(directory.domains?.find((row) => row.domain === "user")?.records).toBe(0);
    expect(directory.total_domains).toBe(WORKSPACE_DOMAINS_PROJECT_SCOPED.size);
  });

  it("yields an all-zero directory for a non-project domain under a project scope", () => {
    const directory = deriveWorkspaceDomains(seeds(), { domain: "user", projectId: filmId });
    expect(directory.total_domains).toBe(0);
    expect(directory.total_records).toBe(0);
    expect(directory.total_active_days).toBe(0);
    expect(directory.domains?.every((row) => row.records === 0 && row.active_days === 0)).toBe(true);
  });

  it("propagates a normalized 404 for an unknown project, like the backend repository guard", () => {
    expect(() => deriveWorkspaceDomains(seeds(), { projectId: unknownProject })).toThrowError(
      ApiError,
    );
    try {
      deriveWorkspaceDomains(seeds(), { projectId: unknownProject });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });

  it("returns a zero-filled directory for empty stores", () => {
    const empty = seeds();
    const directory = deriveWorkspaceDomains({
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
    expect(directory.total_domains).toBe(23);
    expect(directory.total_records).toBe(0);
    expect(directory.total_active_days).toBe(0);
    expect(directory.domains?.every((row) => row.records === 0 && row.active_days === 0)).toBe(true);
  });
});

describe("validateWorkspaceDomainsArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceDomainsArgs()).not.toThrow();
    expect(() => validateWorkspaceDomainsArgs({ domain: "job", projectId: filmId })).not.toThrow();
  });

  it.each([
    { domain: "bogus" as WorkspaceDomain },
    { projectId: "not-a-uuid" },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceDomainsArgs(bad as WorkspaceDomainsOptions)).toThrowError(ApiError);
    try {
      validateWorkspaceDomainsArgs(bad as WorkspaceDomainsOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceDomainsQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceDomainsQueryParams()).toEqual({
      domain: undefined,
      project_id: undefined,
    });
    expect(workspaceDomainsQueryParams({ domain: "asset", projectId: filmId })).toEqual({
      domain: "asset",
      project_id: filmId,
    });
  });
});

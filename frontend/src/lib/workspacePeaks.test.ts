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
  WORKSPACE_PEAK_DOMAINS,
  WORKSPACE_PEAKS_PROJECT_SCOPED,
  deriveWorkspacePeaks,
  validateWorkspacePeaksArgs,
  workspacePeaksQueryParams,
} from "./workspacePeaks";
import type { WorkspacePeaksOptions, WorkspacePeaksSeeds } from "./workspacePeaks";

const filmId = PROJECTS.find((p) => p.name.startsWith("Moonshot"))?.id ?? "";
const unknownProject = "00000000-0000-4000-8000-000000000000";
const ALL_DAYS = 1_000_000_000;

type Day = { readonly date: string; readonly count: number };

/** Latest ISO date wins count ties, matching the backend repository's `max` key. */
function expectedPeak(days: readonly Day[]): Day | null {
  return days.reduce<Day | null>(
    (best, day) =>
      best === null || day.count > best.count || (day.count === best.count && day.date > best.date)
        ? day
        : best,
    null,
  );
}

function seeds(): WorkspacePeaksSeeds {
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
  deriveWorkspacePeaks(seeds()).peaks?.find((row) => row.domain === domain);

describe("deriveWorkspacePeaks", () => {
  it("zero-fills all 23 domains in canonical order and sums the whole-scope peak total", () => {
    const directory = deriveWorkspacePeaks(seeds());
    expect(directory.generated_at).toBe(REFERENCE_NOW);
    expect(directory.peaks?.map((row) => row.domain)).toEqual([...WORKSPACE_PEAK_DOMAINS]);
    expect(directory.peaks).toHaveLength(23);
    expect(directory.peaks?.reduce((sum, row) => sum + row.peak_count, 0)).toBe(
      directory.total_peak_records,
    );
  });

  it("reads every peak from its own canonical per-domain calendar", () => {
    const source = seeds();
    for (const domain of ["job", "asset", "comment", "project", "user"] as const) {
      const peak = expectedPeak(domainCalendarDays(domain, source, { days: ALL_DAYS }));
      expect(entry(domain)?.peak_day ?? null).toBe(peak?.date ?? null);
      expect(entry(domain)?.peak_count).toBe(peak?.count ?? 0);
    }
  });

  it("breaks per-domain count ties by the latest ISO date", () => {
    const source = seeds();
    const days = domainCalendarDays("asset", source, { days: ALL_DAYS });
    const peak = expectedPeak(days);
    const tiedLatest = days
      .filter((day) => day.count === peak?.count)
      .map((day) => day.date)
      .sort()
      .pop();
    expect(entry("asset")?.peak_day ?? null).toBe(tiedLatest ?? peak?.date ?? null);
  });

  it("reports the busiest single-domain peak date across all domains", () => {
    const source = seeds();
    const allPeaks = WORKSPACE_PEAK_DOMAINS.map((domain) =>
      expectedPeak(domainCalendarDays(domain as WorkspaceCalendarDomain, source, { days: ALL_DAYS })),
    ).filter((peak): peak is Day => peak !== null);
    const busiest = expectedPeak(allPeaks);
    expect(deriveWorkspacePeaks(source).busiest_day ?? null).toBe(busiest?.date ?? null);
  });

  it("narrows to one domain and zero-fills every other domain", () => {
    const source = seeds();
    const directory = deriveWorkspacePeaks(source, { domain: "job" });
    const peak = expectedPeak(domainCalendarDays("job", source, { days: ALL_DAYS }));
    expect(directory.peaks?.find((row) => row.domain === "job")?.peak_day ?? null).toBe(
      peak?.date ?? null,
    );
    expect(
      directory.peaks?.every(
        (row) =>
          row.domain === "job" || (row.peak_count === 0 && (row.peak_day ?? null) === null),
      ),
    ).toBe(true);
    expect(directory.total_peak_records).toBe(peak?.count ?? 0);
    expect(directory.busiest_day ?? null).toBe(peak?.date ?? null);
  });

  it("scopes project-aware domains to the requested project and skips org/global domains", () => {
    const source = seeds();
    const directory = deriveWorkspacePeaks(source, { projectId: filmId });
    expect(
      directory.peaks?.every(
        (row) =>
          WORKSPACE_PEAKS_PROJECT_SCOPED.has(row.domain) ||
          (row.peak_count === 0 && (row.peak_day ?? null) === null),
      ),
    ).toBe(true);
    const peak = expectedPeak(
      domainCalendarDays("job", source, { projectId: filmId, days: ALL_DAYS }),
    );
    expect(directory.peaks?.find((row) => row.domain === "job")?.peak_day ?? null).toBe(
      peak?.date ?? null,
    );
    expect(directory.peaks?.find((row) => row.domain === "user")?.peak_count).toBe(0);
  });

  it("yields an empty directory for a non-project domain under a project scope", () => {
    const directory = deriveWorkspacePeaks(seeds(), { domain: "user", projectId: filmId });
    expect(directory.total_peak_records).toBe(0);
    expect(directory.busiest_day ?? null).toBeNull();
    expect(
      directory.peaks?.every((row) => row.peak_count === 0 && (row.peak_day ?? null) === null),
    ).toBe(true);
  });

  it("propagates a normalized 404 for an unknown project, like the backend repository guard", () => {
    expect(() => deriveWorkspacePeaks(seeds(), { projectId: unknownProject })).toThrowError(
      ApiError,
    );
    try {
      deriveWorkspacePeaks(seeds(), { projectId: unknownProject });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });

  it("returns a zero-filled directory for empty stores", () => {
    const source = seeds();
    const directory = deriveWorkspacePeaks({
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
    expect(directory.total_peak_records).toBe(0);
    expect(directory.busiest_day ?? null).toBeNull();
    expect(
      directory.peaks?.every((row) => row.peak_count === 0 && (row.peak_day ?? null) === null),
    ).toBe(true);
  });
});

describe("validateWorkspacePeaksArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspacePeaksArgs()).not.toThrow();
    expect(() => validateWorkspacePeaksArgs({ domain: "job", projectId: filmId })).not.toThrow();
  });

  it.each([{ domain: "bogus" as WorkspaceDomain }, { projectId: "not-a-uuid" }])(
    "rejects an invalid option with a normalized 422 envelope (%o)",
    (bad) => {
      expect(() => validateWorkspacePeaksArgs(bad as WorkspacePeaksOptions)).toThrowError(ApiError);
      try {
        validateWorkspacePeaksArgs(bad as WorkspacePeaksOptions);
      } catch (cause) {
        expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      }
    },
  );
});

describe("workspacePeaksQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspacePeaksQueryParams()).toEqual({ domain: undefined, project_id: undefined });
    expect(workspacePeaksQueryParams({ domain: "asset", projectId: filmId })).toEqual({
      domain: "asset",
      project_id: filmId,
    });
  });
});

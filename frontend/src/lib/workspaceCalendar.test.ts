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
import type { WorkspaceCalendarDomain } from "./types";
import {
  DEFAULT_WORKSPACE_CALENDAR_DAYS,
  WORKSPACE_CALENDAR_DOMAINS,
  WORKSPACE_CALENDAR_PROJECT_SCOPED,
  deriveWorkspaceCalendar,
  validateWorkspaceCalendarArgs,
  workspaceCalendarQueryParams,
} from "./workspaceCalendar";
import type { WorkspaceCalendarOptions, WorkspaceCalendarSeeds } from "./workspaceCalendar";

const filmId = PROJECTS.find((p) => p.name.startsWith("Moonshot"))?.id ?? "";
const unknownProject = "00000000-0000-4000-8000-000000000000";

function seeds(): WorkspaceCalendarSeeds {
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

describe("deriveWorkspaceCalendar", () => {
  it("emits only active days newest-first with zero-filled whole-scope breakdowns", () => {
    const calendar = deriveWorkspaceCalendar(seeds(), { days: 1_000_000_000 });
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.length).toBeGreaterThan(0);
    for (let index = 1; index < (calendar.days?.length ?? 0); index += 1) {
      expect(calendar.days![index - 1]!.date >= calendar.days![index]!.date).toBe(true);
    }
    expect(calendar.by_domain?.map((bucket) => bucket.domain)).toEqual([...WORKSPACE_CALENDAR_DOMAINS]);
    expect(calendar.days?.every((day) => day.by_domain?.length === WORKSPACE_CALENDAR_DOMAINS.length)).toBe(
      true,
    );
  });

  it("keeps total/total_events whole-scope while bounding only the day page", () => {
    const all = deriveWorkspaceCalendar(seeds(), { days: 1_000_000_000 });
    const page = deriveWorkspaceCalendar(seeds(), { days: 1 });
    expect(page.days).toHaveLength(1);
    expect(page.total).toBe(all.total);
    expect(page.total_events).toBe(all.total_events);
    expect(page.by_domain).toEqual(all.by_domain);
  });

  it("sums per-day counts from every contributing domain", () => {
    const calendar = deriveWorkspaceCalendar(seeds(), { days: 1_000_000_000 });
    const summed = (calendar.days ?? []).reduce((total, day) => total + day.count, 0);
    const domainSum = (calendar.by_domain ?? []).reduce((total, bucket) => total + bucket.count, 0);
    expect(summed).toBe(domainSum);
    expect(calendar.total_events).toBe(domainSum);
  });

  it("narrows to a single domain and zero-fills every other domain", () => {
    const calendar = deriveWorkspaceCalendar(seeds(), { domain: "job", days: 1_000_000_000 });
    expect(calendar.by_domain?.every((bucket) => (bucket.domain === "job" ? true : bucket.count === 0))).toBe(
      true,
    );
    expect(
      (calendar.days ?? []).every((day) =>
        (day.by_domain ?? []).every(
          (bucket) => bucket.domain === "job" || bucket.count === 0,
        ),
      ),
    ).toBe(true);
  });

  it("drops non-project domains for a project scope", () => {
    const scoped = deriveWorkspaceCalendar(seeds(), {
      projectId: filmId,
      days: 1_000_000_000,
    });
    expect(
      scoped.by_domain?.every(
        (bucket) => WORKSPACE_CALENDAR_PROJECT_SCOPED.has(bucket.domain) || bucket.count === 0,
      ),
    ).toBe(true);
  });

  it("propagates a normalized 404 for an unknown project, like the backend repository guard", () => {
    expect(() => deriveWorkspaceCalendar(seeds(), { projectId: unknownProject })).toThrowError(
      ApiError,
    );
  });

  it("returns a zero-filled calendar for empty stores", () => {
    const empty = seeds();
    const calendar = deriveWorkspaceCalendar({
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
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_events).toBe(0);
    expect(calendar.by_domain?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("defaults to a 30-day page", () => {
    expect(DEFAULT_WORKSPACE_CALENDAR_DAYS).toBe(30);
    expect(deriveWorkspaceCalendar(seeds()).days?.length).toBeLessThanOrEqual(30);
  });
});

describe("validateWorkspaceCalendarArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceCalendarArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceCalendarArgs({ domain: "job", projectId: filmId, days: 365 }),
    ).not.toThrow();
  });

  it.each([
    { domain: "bogus" as WorkspaceCalendarDomain },
    { projectId: "not-a-uuid" },
    { days: 0 },
    { days: 366 },
    { days: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() =>
      validateWorkspaceCalendarArgs(bad as WorkspaceCalendarOptions),
    ).toThrowError(ApiError);
    try {
      validateWorkspaceCalendarArgs(bad as WorkspaceCalendarOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceCalendarQueryParams", () => {
  it("maps only the supplied filter/page into query-string values", () => {
    expect(workspaceCalendarQueryParams()).toEqual({
      domain: undefined,
      project_id: undefined,
      days: undefined,
    });
    expect(workspaceCalendarQueryParams({ domain: "asset", projectId: filmId, days: 7 })).toEqual({
      domain: "asset",
      project_id: filmId,
      days: 7,
    });
  });
});

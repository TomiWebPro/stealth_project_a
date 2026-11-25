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
import type { WorkspaceDomain } from "./types";
import { domainCalendarDays } from "./workspaceCalendar";
import {
  DEFAULT_WORKSPACE_WEEKDAY_WINDOW,
  WORKSPACE_WEEKDAY_DOMAINS,
  WORKSPACE_WEEKDAY_ORDER,
  WORKSPACE_WEEKDAYS_PROJECT_SCOPED,
  deriveWorkspaceWeekdays,
  validateWorkspaceWeekdaysArgs,
  workspacePeakWeekday,
  workspaceWeekdayProfile,
  workspaceWeekdaysQueryParams,
} from "./workspaceWeekdays";
import type { WorkspaceWeekdaysOptions, WorkspaceWeekdaysSeeds } from "./workspaceWeekdays";

const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
const unknownProject = "00000000-0000-4000-8000-000000000000";
const ALL_DAYS = 1_000_000_000;
const ANCHOR = "2026-03-18";

function seeds(): WorkspaceWeekdaysSeeds {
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

/** Independent calendar aggregation used to check each emitted domain profile. */
function expectedProfile(
  source: WorkspaceWeekdaysSeeds,
  domain: WorkspaceDomain,
  window: number,
  projectId?: string,
) {
  const anchor = Date.parse(`${source.now.slice(0, 10)}T00:00:00.000Z`);
  const start = anchor - (window - 1) * 86_400_000;
  const counts = [0, 0, 0, 0, 0, 0, 0];
  const active = new Set<string>();
  for (const day of domainCalendarDays(domain, source, {
    ...(projectId !== undefined ? { projectId } : {}),
    days: ALL_DAYS,
  })) {
    const stamp = Date.parse(`${day.date}T00:00:00.000Z`);
    if (day.count <= 0 || stamp < start || stamp > anchor) continue;
    const weekdayIndex = (new Date(stamp).getUTCDay() + 6) % 7;
    counts[weekdayIndex] = (counts[weekdayIndex] ?? 0) + day.count;
    active.add(day.date);
  }
  let peakIndex = -1;
  for (let index = 0; index < counts.length; index += 1) {
    if (peakIndex < 0 || (counts[index] ?? 0) > (counts[peakIndex] ?? 0)) peakIndex = index;
  }
  return {
    by_weekday: WORKSPACE_WEEKDAY_ORDER.map((weekday, index) => ({
      weekday,
      count: counts[index] ?? 0,
    })),
    peak_weekday:
      peakIndex >= 0 && (counts[peakIndex] ?? 0) > 0 ? WORKSPACE_WEEKDAY_ORDER[peakIndex] ?? null : null,
    active_days: active.size,
  };
}

describe("workspacePeakWeekday", () => {
  it("breaks ties by canonical Monday-first order and returns null when empty", () => {
    expect(workspacePeakWeekday([0, 0, 0, 0, 0, 0, 0])).toBeNull();
    expect(workspacePeakWeekday([4, 4, 1, 0, 0, 0, 0])).toBe("mon");
    expect(workspacePeakWeekday([1, 2, 3, 4, 5, 6, 7])).toBe("sun");
  });
});

describe("workspaceWeekdayProfile", () => {
  it("weights records into Monday-first buckets and counts distinct active days", () => {
    const profile = workspaceWeekdayProfile(
      [
        { date: "2026-03-16", count: 4 }, // Monday
        { date: "2026-03-16", count: 3 }, // same active day, extra records
        { date: "2026-03-15", count: 7 }, // Sunday
        { date: "2026-03-18", count: 0 }, // inactive
      ],
      ANCHOR,
      90,
    );
    expect(profile.by_weekday.map((bucket) => bucket.count)).toEqual([7, 0, 0, 0, 0, 0, 7]);
    expect(profile.active_days).toBe(2);
    expect(profile.peak_weekday).toBe("mon");
  });

  it("excludes days outside the inclusive trailing window and ignores malformed dates", () => {
    const profile = workspaceWeekdayProfile(
      [
        { date: "2026-03-17", count: 2 },
        { date: "2026-03-16", count: 99 },
        { date: "2026-03-19", count: 99 },
        { date: "not-a-date", count: 99 },
      ],
      ANCHOR,
      2,
    );
    expect(profile.by_weekday.map((bucket) => bucket.count)).toEqual([0, 2, 0, 0, 0, 0, 0]);
    expect(profile.active_days).toBe(1);
    expect(profile.peak_weekday).toBe("tue");
  });

  it("zero-fills an empty profile", () => {
    expect(workspaceWeekdayProfile([], ANCHOR, 90)).toEqual({
      by_weekday: WORKSPACE_WEEKDAY_ORDER.map((weekday) => ({ weekday, count: 0 })),
      peak_weekday: null,
      active_days: 0,
    });
  });
});

describe("deriveWorkspaceWeekdays", () => {
  it("zero-fills all 23 domains in canonical order with whole-scope totals", () => {
    const directory = deriveWorkspaceWeekdays(seeds());
    expect(directory.generated_at).toBe(REFERENCE_NOW);
    expect(directory.weekdays?.map((entry) => entry.domain)).toEqual([...WORKSPACE_WEEKDAY_DOMAINS]);
    expect(directory.weekdays).toHaveLength(23);
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const entry of directory.weekdays ?? []) {
      expect(entry.by_weekday?.map((bucket) => bucket.weekday)).toEqual([...WORKSPACE_WEEKDAY_ORDER]);
      entry.by_weekday?.forEach((bucket, index) => {
        totals[index] = (totals[index] ?? 0) + bucket.count;
      });
    }
    expect(directory.total_records).toBe(totals.reduce((sum, count) => sum + count, 0));
    expect(directory.busiest_weekday).toBe(workspacePeakWeekday(totals));
  });

  it("reads every representative domain from its own canonical calendar", () => {
    const source = seeds();
    const directory = deriveWorkspaceWeekdays(source);
    for (const domain of ["job", "asset", "comment", "project", "user"] as const) {
      expect(directory.weekdays?.find((entry) => entry.domain === domain)).toMatchObject(
        expectedProfile(source, domain, DEFAULT_WORKSPACE_WEEKDAY_WINDOW),
      );
    }
  });

  it("narrows to one domain while keeping totals scoped to that domain", () => {
    const source = seeds();
    const directory = deriveWorkspaceWeekdays(source, { domain: "job" });
    const expected = expectedProfile(source, "job", DEFAULT_WORKSPACE_WEEKDAY_WINDOW);
    expect(directory.weekdays?.find((entry) => entry.domain === "job")).toMatchObject(expected);
    expect(
      directory.weekdays?.every(
        (entry) =>
          entry.domain === "job" ||
          (entry.active_days === 0 &&
            entry.peak_weekday === null &&
            entry.by_weekday?.every((bucket) => bucket.count === 0)),
      ),
    ).toBe(true);
    expect(directory.total_records).toBe(
      expected.by_weekday.reduce((sum, bucket) => sum + bucket.count, 0),
    );
    expect(directory.busiest_weekday).toBe(expected.peak_weekday);
  });

  it("bounds all weekday counts by the requested trailing window", () => {
    const source = seeds();
    const narrow = deriveWorkspaceWeekdays(source, { window: 1 });
    for (const entry of narrow.weekdays ?? []) {
      expect(entry).toMatchObject(expectedProfile(source, entry.domain, 1));
    }
  });

  it("scopes only project-aware domains and zero-fills org/global domains", () => {
    const source = seeds();
    const directory = deriveWorkspaceWeekdays(source, { projectId: filmId });
    for (const entry of directory.weekdays ?? []) {
      if (WORKSPACE_WEEKDAYS_PROJECT_SCOPED.has(entry.domain)) {
        expect(entry).toMatchObject(
          expectedProfile(source, entry.domain, DEFAULT_WORKSPACE_WEEKDAY_WINDOW, filmId),
        );
      } else {
        expect(entry.active_days).toBe(0);
        expect(entry.peak_weekday).toBeNull();
        expect(entry.by_weekday?.every((bucket) => bucket.count === 0)).toBe(true);
      }
    }
  });

  it("yields an empty scope for a non-project domain under a project filter", () => {
    const directory = deriveWorkspaceWeekdays(seeds(), { domain: "user", projectId: filmId });
    expect(directory.total_records).toBe(0);
    expect(directory.busiest_weekday).toBeNull();
    expect(directory.weekdays?.every((entry) => entry.active_days === 0)).toBe(true);
  });

  it("propagates the normalized 404 for an unknown project", () => {
    expect(() => deriveWorkspaceWeekdays(seeds(), { projectId: unknownProject })).toThrowError(ApiError);
    try {
      deriveWorkspaceWeekdays(seeds(), { projectId: unknownProject });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });

  it("returns a fully zero-filled directory for empty stores", () => {
    const source = seeds();
    const directory = deriveWorkspaceWeekdays({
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
    expect(directory.total_records).toBe(0);
    expect(directory.busiest_weekday).toBeNull();
    expect(
      directory.weekdays?.every(
        (entry) =>
          entry.active_days === 0 &&
          entry.peak_weekday === null &&
          entry.by_weekday?.every((bucket) => bucket.count === 0),
      ),
    ).toBe(true);
  });
});

describe("validateWorkspaceWeekdaysArgs", () => {
  it("accepts omitted and fully populated valid options", () => {
    expect(() => validateWorkspaceWeekdaysArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceWeekdaysArgs({ domain: "job", projectId: filmId, window: 365 }),
    ).not.toThrow();
  });

  it.each([
    { domain: "bogus" as WorkspaceDomain },
    { projectId: "not-a-uuid" },
    { window: 0 },
    { window: 366 },
    { window: 1.5 },
  ])("rejects invalid options with the shared 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceWeekdaysArgs(bad as WorkspaceWeekdaysOptions)).toThrowError(ApiError);
    try {
      validateWorkspaceWeekdaysArgs(bad as WorkspaceWeekdaysOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceWeekdaysQueryParams", () => {
  it("maps only supplied filters into query-string values", () => {
    expect(workspaceWeekdaysQueryParams()).toEqual({
      domain: undefined,
      project_id: undefined,
      window: undefined,
    });
    expect(workspaceWeekdaysQueryParams({ domain: "asset", projectId: filmId, window: 30 })).toEqual({
      domain: "asset",
      project_id: filmId,
      window: 30,
    });
  });
});

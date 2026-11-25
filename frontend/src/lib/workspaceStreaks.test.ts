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
  DEFAULT_WORKSPACE_STREAK_WINDOW,
  WORKSPACE_STREAK_DOMAINS,
  WORKSPACE_STREAKS_PROJECT_SCOPED,
  deriveWorkspaceStreaks,
  validateWorkspaceStreaksArgs,
  workspaceStreakMetrics,
  workspaceStreakTone,
  workspaceStreaksQueryParams,
} from "./workspaceStreaks";
import type { WorkspaceStreaksOptions, WorkspaceStreaksSeeds } from "./workspaceStreaks";

const filmId = PROJECTS.find((p) => p.name.startsWith("Moonshot"))?.id ?? "";
const unknownProject = "00000000-0000-4000-8000-000000000000";
const ALL_DAYS = 1_000_000_000;
const ANCHOR = "2026-03-18";

function seeds(): WorkspaceStreaksSeeds {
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

/** Independent active-day metrics, used to check the derivation's arithmetic. */
function expectedMetrics(
  source: WorkspaceStreaksSeeds,
  domain: WorkspaceDomain,
  window: number,
  projectId?: string,
) {
  const anchor = Date.parse(`${source.now.slice(0, 10)}T00:00:00.000Z`);
  const start = anchor - (window - 1) * 86_400_000;
  const active = new Set<string>();
  for (const bucket of domainCalendarDays(domain, source, {
    ...(projectId !== undefined ? { projectId } : {}),
    days: ALL_DAYS,
  })) {
    if (bucket.count <= 0) continue;
    const stamp = Date.parse(`${bucket.date}T00:00:00.000Z`);
    if (stamp >= start && stamp <= anchor) active.add(bucket.date);
  }
  const sorted = [...active].sort();
  let current = 0;
  let cursor = anchor;
  while (active.has(new Date(cursor).toISOString().slice(0, 10))) {
    current += 1;
    cursor -= 86_400_000;
  }
  let longest = 0;
  let run = 0;
  let previous: number | undefined;
  for (const day of sorted) {
    const stamp = Date.parse(`${day}T00:00:00.000Z`);
    run = previous !== undefined && stamp === previous + 86_400_000 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = stamp;
  }
  return { current_streak: current, longest_streak: longest, active_days: sorted.length };
}

describe("workspaceStreakTone", () => {
  it("classifies every current streak exactly as the backend repository", () => {
    expect(workspaceStreakTone(0)).toBe("inactive");
    expect(workspaceStreakTone(1)).toBe("emerging");
    expect(workspaceStreakTone(2)).toBe("emerging");
    expect(workspaceStreakTone(3)).toBe("consistent");
    expect(workspaceStreakTone(6)).toBe("consistent");
    expect(workspaceStreakTone(7)).toBe("strong");
  });
});

describe("workspaceStreakMetrics", () => {
  it("counts the current run backwards from the anchor day", () => {
    expect(
      workspaceStreakMetrics(
        ["2026-03-16", "2026-03-17", "2026-03-18", "2026-03-15"],
        ANCHOR,
        10,
      ),
    ).toEqual({ current_streak: 4, longest_streak: 4, active_days: 4 });
  });

  it("yields a zero current streak when today is inactive, but keeps the longest run", () => {
    expect(
      workspaceStreakMetrics(["2026-03-14", "2026-03-15", "2026-03-16"], ANCHOR, 10),
    ).toEqual({ current_streak: 0, longest_streak: 3, active_days: 3 });
  });

  it("deduplicates dates, skips days outside the trailing window and separates gaps", () => {
    expect(
      workspaceStreakMetrics(
        ["2026-03-18", "2026-03-18", "2026-03-16", "2026-03-15", "2026-03-01"],
        ANCHOR,
        4,
      ),
    ).toEqual({ current_streak: 1, longest_streak: 2, active_days: 3 });
  });

  it("returns a zero-filled result for an empty active set", () => {
    expect(workspaceStreakMetrics([], ANCHOR, 90)).toEqual({
      current_streak: 0,
      longest_streak: 0,
      active_days: 0,
    });
  });
});

describe("deriveWorkspaceStreaks", () => {
  it("zero-fills all 23 domains in canonical order and sums the whole-scope values", () => {
    const directory = deriveWorkspaceStreaks(seeds());
    expect(directory.generated_at).toBe(REFERENCE_NOW);
    expect(directory.streaks?.map((row) => row.domain)).toEqual([...WORKSPACE_STREAK_DOMAINS]);
    expect(directory.streaks).toHaveLength(23);
    expect(directory.active_domains).toBe(
      directory.streaks?.filter((row) => row.active_days > 0).length ?? 0,
    );
    expect(directory.longest_streak).toBe(
      Math.max(0, ...(directory.streaks?.map((row) => row.longest_streak) ?? [0])),
    );
  });

  it("reads each domain's active days from its own canonical calendar", () => {
    const source = seeds();
    const directory = deriveWorkspaceStreaks(source);
    for (const domain of ["job", "asset", "comment", "project", "user"] as const) {
      const expected = expectedMetrics(source, domain, DEFAULT_WORKSPACE_STREAK_WINDOW);
      const row = directory.streaks?.find((entry) => entry.domain === domain);
      expect(row).toMatchObject(expected);
      expect(row?.tone).toBe(workspaceStreakTone(expected.current_streak));
    }
  });

  it("narrows to one domain and zero-fills every other domain", () => {
    const source = seeds();
    const directory = deriveWorkspaceStreaks(source, { domain: "job" });
    const expected = expectedMetrics(source, "job", DEFAULT_WORKSPACE_STREAK_WINDOW);
    expect(directory.streaks?.find((row) => row.domain === "job")).toMatchObject(expected);
    expect(
      directory.streaks?.every(
        (row) =>
          row.domain === "job" ||
          (row.current_streak === 0 &&
            row.longest_streak === 0 &&
            row.active_days === 0 &&
            row.tone === "inactive"),
      ),
    ).toBe(true);
    expect(directory.active_domains).toBe(expected.active_days > 0 ? 1 : 0);
    expect(directory.longest_streak).toBe(expected.longest_streak);
  });

  it("bounds the active-day history by the requested window", () => {
    const source = seeds();
    const narrow = deriveWorkspaceStreaks(source, { window: 1 });
    const expected = WORKSPACE_STREAK_DOMAINS.map((domain) => expectedMetrics(source, domain, 1));
    expect(narrow.streaks?.map((row) => row.active_days)).toEqual(
      expected.map((metrics) => metrics.active_days),
    );
    expect(narrow.longest_streak).toBe(Math.max(0, ...expected.map((m) => m.longest_streak)));
  });

  it("scopes project-aware domains to the requested project and skips org/global domains", () => {
    const source = seeds();
    const directory = deriveWorkspaceStreaks(source, { projectId: filmId });
    expect(
      directory.streaks?.every(
        (row) =>
          WORKSPACE_STREAKS_PROJECT_SCOPED.has(row.domain) ||
          (row.current_streak === 0 && row.longest_streak === 0 && row.active_days === 0),
      ),
    ).toBe(true);
    const expected = expectedMetrics(source, "job", DEFAULT_WORKSPACE_STREAK_WINDOW, filmId);
    expect(directory.streaks?.find((row) => row.domain === "job")).toMatchObject(expected);
    expect(directory.streaks?.find((row) => row.domain === "user")?.active_days).toBe(0);
  });

  it("yields an empty directory for a non-project domain under a project scope", () => {
    const directory = deriveWorkspaceStreaks(seeds(), { domain: "user", projectId: filmId });
    expect(directory.active_domains).toBe(0);
    expect(directory.longest_streak).toBe(0);
    expect(
      directory.streaks?.every(
        (row) =>
          row.current_streak === 0 &&
          row.longest_streak === 0 &&
          row.active_days === 0 &&
          row.tone === "inactive",
      ),
    ).toBe(true);
  });

  it("propagates a normalized 404 for an unknown project, like the backend repository guard", () => {
    expect(() => deriveWorkspaceStreaks(seeds(), { projectId: unknownProject })).toThrowError(
      ApiError,
    );
    try {
      deriveWorkspaceStreaks(seeds(), { projectId: unknownProject });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });

  it("returns a zero-filled directory for empty stores", () => {
    const source = seeds();
    const directory = deriveWorkspaceStreaks({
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
    expect(directory.active_domains).toBe(0);
    expect(directory.longest_streak).toBe(0);
    expect(
      directory.streaks?.every(
        (row) =>
          row.current_streak === 0 &&
          row.longest_streak === 0 &&
          row.active_days === 0 &&
          row.tone === "inactive",
      ),
    ).toBe(true);
  });
});

describe("validateWorkspaceStreaksArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceStreaksArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceStreaksArgs({ domain: "job", projectId: filmId, window: 365 }),
    ).not.toThrow();
  });

  it.each([
    { domain: "bogus" as WorkspaceDomain },
    { projectId: "not-a-uuid" },
    { window: 0 },
    { window: 366 },
    { window: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceStreaksArgs(bad as WorkspaceStreaksOptions)).toThrowError(ApiError);
    try {
      validateWorkspaceStreaksArgs(bad as WorkspaceStreaksOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceStreaksQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceStreaksQueryParams()).toEqual({
      domain: undefined,
      project_id: undefined,
      window: undefined,
    });
    expect(workspaceStreaksQueryParams({ domain: "asset", projectId: filmId, window: 30 })).toEqual({
      domain: "asset",
      project_id: filmId,
      window: 30,
    });
  });
});

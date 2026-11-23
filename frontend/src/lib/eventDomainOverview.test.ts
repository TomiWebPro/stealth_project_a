import { describe, expect, it } from "vitest";

import { deriveEventFeed } from "./eventFeed";
import { deriveEventStats } from "./eventStats";
import {
  DEFAULT_EVENT_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveEventDomainOverview,
  eventDomainOverviewQueryParams,
  validateEventDomainOverviewArgs,
} from "./eventDomainOverview";
import type { Job, JobEvent, Project } from "./types";

const NOW = "2026-11-19T12:00:00Z";
const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";
const EMPTY = "00000000-0000-4000-8000-000000000000";

const PROJECTS: readonly Project[] = [
  {
    id: P1,
    name: "Moonshot",
    org_id: "org",
    archived: false,
    created_by: "user-1",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: P2,
    name: "Brand Film",
    org_id: "org",
    archived: false,
    created_by: "user-1",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

function job(id: string, projectId: string): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "lora-train",
    schema_version: "1.0.0",
    status: "running",
    created_by: "user-1",
    created_at: "2026-01-01T00:00:00Z",
  };
}

const JOBS: readonly Job[] = [job("job-a", P1), job("job-b", P2)];

const EVENTS: readonly JobEvent[] = [
  { job_id: "job-a", seq: 0, type: "status", status: "running", timestamp: "2026-01-02T00:00:00Z" },
  { job_id: "job-a", seq: 1, type: "progress", progress: 0.5, timestamp: "2026-01-03T00:00:00Z" },
  { job_id: "job-b", seq: 0, type: "error", status: "failed", timestamp: "2026-01-04T00:00:00Z" },
  // An orphan event (no parent job) is counted in the whole-scope stats but
  // skipped by the feed, matching the two authoritative endpoints.
  { job_id: "job-orphan", seq: 0, type: "log", timestamp: "2026-01-05T00:00:00Z" },
];

describe("deriveEventDomainOverview", () => {
  it("returns a zero-filled snapshot when the event stream is empty", () => {
    const overview = deriveEventDomainOverview([], JOBS, PROJECTS, NOW);

    expect(overview.counts).toEqual({ total_events: 0, total_jobs: 0 });
    expect(overview.by_type).toEqual(deriveEventStats([], JOBS, NOW).by_type);
    expect(overview.by_job).toEqual([]);
    expect(overview.recent_events).toEqual([]);
    expect(overview.newest_event_at).toBeNull();
    expect(overview.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveEventDomainOverview(EVENTS, JOBS, PROJECTS, NOW);
    const stats = deriveEventStats(EVENTS, JOBS, NOW);
    const feed = deriveEventFeed(EVENTS, JOBS, PROJECTS, NOW, {
      limit: DEFAULT_EVENT_DOMAIN_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_events: stats.total_events,
      total_jobs: stats.total_jobs,
    });
    expect(overview.by_type).toEqual(stats.by_type);
    expect(overview.by_job).toEqual(stats.by_job);
    expect(overview.recent_events).toEqual(feed.items);
    expect(overview.newest_event_at).toBe(stats.newest_event_at);
    expect(overview.generated_at).toBe(NOW);
    // Whole-scope stats count all four events (including the orphan), while the
    // feed only carries the three attributed to a real job.
    expect(overview.counts.total_events).toBe(4);
    expect(overview.counts.total_jobs).toBe(3);
    expect(overview.recent_events).toHaveLength(3);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveEventDomainOverview(EVENTS, JOBS, PROJECTS, NOW);
    const limited = deriveEventDomainOverview(EVENTS, JOBS, PROJECTS, NOW, {
      recentLimit: 1,
    });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_type).toEqual(whole.by_type);
    expect(limited.by_job).toEqual(whole.by_job);
    expect(limited.newest_event_at).toBe(whole.newest_event_at);
    expect(limited.recent_events).toEqual(whole.recent_events?.slice(0, 1));
  });

  it("scopes the whole snapshot by project and zero-fills empty scopes", () => {
    const scoped = deriveEventDomainOverview(EVENTS, JOBS, PROJECTS, NOW, {
      projectId: P1,
    });
    const stats = deriveEventStats(EVENTS, JOBS, NOW, { projectId: P1 });

    expect(scoped.counts).toEqual({
      total_events: stats.total_events,
      total_jobs: stats.total_jobs,
    });
    expect(scoped.by_type).toEqual(stats.by_type);
    expect(scoped.by_job).toEqual(stats.by_job);
    expect(scoped.recent_events?.every((item) => item.project_id === P1)).toBe(true);
    expect(scoped.recent_events).toHaveLength(2);

    const empty = deriveEventDomainOverview(EVENTS, JOBS, PROJECTS, NOW, { projectId: EMPTY });
    expect(empty.counts).toEqual({ total_events: 0, total_jobs: 0 });
    expect(empty.recent_events).toEqual([]);
    expect(empty.newest_event_at).toBeNull();
    expect(empty.by_type?.every((entry) => entry.count === 0)).toBe(true);
  });
});

describe("validateEventDomainOverviewArgs", () => {
  it("accepts absent options and valid scope/page bounds", () => {
    expect(() => validateEventDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateEventDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("shares the canonical 422 envelope for a malformed project id", () => {
    try {
      validateEventDomainOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])(
    "rejects an out-of-range recent limit (%s) with the shared 422 envelope",
    (recentLimit) => {
      try {
        validateEventDomainOverviewArgs({ recentLimit });
        throw new Error("expected validation to throw");
      } catch (error) {
        expect(error).toMatchObject({
          status: 422,
          code: "validation_error",
          details: [{ field: "recent_limit" }],
        });
      }
    },
  );
});

describe("eventDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(eventDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(eventDomainOverviewQueryParams({ projectId: P2, recentLimit: 2 })).toEqual({
      project_id: P2,
      recent_limit: 2,
    });
  });
});

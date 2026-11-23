import { describe, expect, it } from "vitest";
import type { EventDomainOverview, EventFeedItem } from "../../lib/types";
import {
  buildEventDomainOverviewOptions,
  DEFAULT_EVENT_DOMAIN_OVERVIEW_RECENT_LIMIT,
  EVENT_DOMAIN_OVERVIEW_RECENT_LIMITS,
  eventDomainOverviewEmptyDescription,
  eventDomainOverviewGeneratedAtLabel,
  eventDomainOverviewJobRows,
  eventDomainOverviewLimitChipLabel,
  eventDomainOverviewNewestLabel,
  eventDomainOverviewRecentRows,
  eventDomainOverviewStatRows,
  eventDomainOverviewSummary,
  eventDomainOverviewTypeRows,
  hasEventDomainOverviewData,
} from "./eventDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const P1 = "aaaaaaaa-1111-4111-8111-111111111111";
const P2 = "bbbbbbbb-2222-4222-8222-222222222222";
const J1 = "11111111-1111-4111-8111-111111111111";
const J2 = "22222222-2222-4222-8222-222222222222";

function event(jobId: string, seq: number, overrides: Partial<EventFeedItem> = {}): EventFeedItem {
  return {
    job_id: jobId,
    seq,
    type: "status",
    operation_id: "dataset-prep",
    project_id: P1,
    project_name: "A Short Film",
    status: "running",
    progress: 0.4,
    timestamp: "2026-01-01T00:59:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<EventDomainOverview> = {}): EventDomainOverview {
  return {
    counts: { total_events: 8, total_jobs: 2 },
    by_type: [
      { type: "status", count: 4 },
      { type: "progress", count: 2 },
      { type: "error", count: 2 },
    ],
    by_job: [
      { job_id: J1, events: 5, newest_event_at: "2026-01-01T00:59:00Z" },
      { job_id: J2, events: 3, newest_event_at: "2026-01-01T00:30:00Z" },
    ],
    recent_events: [
      event(J1, 3, { message: "  job  started \n ok " }),
      event(J2, 1, {
        project_id: P2,
        project_name: "Splat Scene",
        type: "error",
        error: { code: "boom", message: "GPU unavailable" },
        timestamp: "2026-01-01T00:30:00Z",
      }),
    ],
    newest_event_at: "2026-01-01T00:59:00Z",
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: EventDomainOverview = {
  counts: { total_events: 0, total_jobs: 0 },
  by_type: [],
  by_job: [],
  recent_events: [],
  newest_event_at: null,
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildEventDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildEventDomainOverviewOptions(P1, 25)).toEqual({ projectId: P1, recentLimit: 25 });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_EVENT_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(EVENT_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(EVENT_DOMAIN_OVERVIEW_RECENT_LIMITS.map(eventDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the EventStats view model", () => {
    const stats = overview() as EventDomainOverview;
    const viewed = (stats && eventDomainOverviewStatRows(stats, NOW)) || [];
    expect(viewed).toHaveLength(5);
    expect(viewed.map((row) => row.key)).toEqual(["events", "jobs", "errors", "newest", "recent"]);
    expect(viewed.find((row) => row.key === "events")?.value).toBe("8");
    expect(viewed.find((row) => row.key === "jobs")?.value).toBe("2");
    expect(viewed.find((row) => row.key === "recent")?.value).toBe("2");
  });

  it("zero-fills every stat card for a missing snapshot", () => {
    const rows = eventDomainOverviewStatRows(undefined, NOW);
    expect(rows.find((row) => row.key === "events")?.value).toBe("0");
    expect(rows.find((row) => row.key === "jobs")?.value).toBe("0");
    expect(rows.find((row) => row.key === "recent")?.value).toBe("0");
    expect(rows.find((row) => row.key === "errors")?.value).toBe("0%");
  });

  it("keeps recent-page size out of the whole-scope counters", () => {
    const rows = eventDomainOverviewStatRows(
      overview({ recent_events: [event(J1, 4)] }),
      NOW,
    );
    expect(rows.find((row) => row.key === "events")?.value).toBe("8");
    expect(rows.find((row) => row.key === "recent")?.value).toBe("1");
  });
});

describe("breakdown display rows", () => {
  it("renders a complete zero-filled event-type distribution", () => {
    const rows = eventDomainOverviewTypeRows(overview());
    expect(rows.map((row) => row.type)).toEqual([
      "status",
      "progress",
      "intermediate",
      "result",
      "error",
      "log",
    ]);
    expect(rows.find((row) => row.type === "status")).toMatchObject({ count: 4, tone: "info" });
    expect(rows.find((row) => row.type === "error")).toMatchObject({ count: 2, tone: "danger" });
    expect(rows.find((row) => row.type === "log")).toMatchObject({ count: 0, percent: 0 });
  });

  it("sorts per-job activity busiest-first with defensive defaults", () => {
    const rows = eventDomainOverviewJobRows(overview(), NOW);
    expect(rows.map((row) => row.jobId)).toEqual([J1, J2]);
    expect(rows[0]).toMatchObject({ events: 5, percent: 63 });
    expect(eventDomainOverviewJobRows(emptyOverview, NOW)).toEqual([]);
  });
});

describe("recent event rows", () => {
  it("reuses feed labels, tones and recency without inline derivation", () => {
    const rows = eventDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      id: `${J1}:3`,
      type: "status",
      projectName: "A Short Film",
      message: "job started ok",
    });
    expect(rows[1]).toMatchObject({
      id: `${J2}:1`,
      type: "error",
      projectName: "Splat Scene",
      message: "GPU unavailable",
    });
  });

  it("returns render-safe empty values for a missing snapshot", () => {
    expect(eventDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("summary, recency and empty-state copy", () => {
  it("derives a one-line whole-scope summary", () => {
    expect(eventDomainOverviewSummary(overview())).toBe("8 events · 2 jobs · 25% errors");
    expect(eventDomainOverviewSummary(emptyOverview)).toBe("0 events · 0 jobs · 0% errors");
  });

  it("derives newest-event and generated-at labels", () => {
    expect(eventDomainOverviewNewestLabel(overview(), NOW)).toBeTruthy();
    expect(eventDomainOverviewGeneratedAtLabel(overview(), NOW)).toBeTruthy();
    expect(eventDomainOverviewNewestLabel(emptyOverview, NOW)).toBe("");
    // An empty snapshot still carries its generation time (matching the stats panel).
    expect(eventDomainOverviewGeneratedAtLabel(emptyOverview, NOW)).toBeTruthy();
    expect(eventDomainOverviewGeneratedAtLabel(
      { ...emptyOverview, generated_at: "" },
      NOW,
    )).toBe("");
  });

  it("detects populated vs empty snapshots for all UI states", () => {
    expect(hasEventDomainOverviewData(overview())).toBe(true);
    expect(hasEventDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasEventDomainOverviewData(undefined)).toBe(false);
  });

  it("returns scope-aware empty-state copy", () => {
    expect(eventDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(eventDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});

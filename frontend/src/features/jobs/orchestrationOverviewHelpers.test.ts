import { describe, expect, it } from "vitest";
import type { OrchestrationOverview } from "../../lib/types";
import {
  buildOrchestrationOverviewOptions,
  DEFAULT_ORCHESTRATION_OVERVIEW_RECENT_LIMIT,
  hasOrchestrationOverviewData,
  ORCHESTRATION_OVERVIEW_KIND_FILTERS,
  ORCHESTRATION_OVERVIEW_RECENT_LIMITS,
  orchestrationOverviewAsFeed,
  orchestrationOverviewAsStats,
  orchestrationOverviewEmptyDescription,
  orchestrationOverviewGeneratedAtLabel,
  orchestrationOverviewKindChipLabel,
  orchestrationOverviewLimitChipLabel,
  orchestrationOverviewNewestSignalLabel,
  orchestrationOverviewProjectRows,
  orchestrationOverviewRecentRows,
  orchestrationOverviewStageRows,
  orchestrationOverviewStatRows,
  orchestrationOverviewSummary,
} from "./orchestrationOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const P1 = "aaaaaaaa-1111-4111-8111-111111111111";
const P2 = "bbbbbbbb-2222-4222-8222-222222222222";

function overview(overrides: Partial<OrchestrationOverview> = {}): OrchestrationOverview {
  return {
    counts: { plans: 6, runs: 4, steps: 21, jobs_linked: 12 },
    by_stage: [
      { stage: "plan", count: 6 },
      { stage: "resolve", count: 3 },
      { stage: "submit", count: 2 },
      { stage: "await", count: 1 },
      { stage: "collect", count: 1 },
      { stage: "done", count: 1 },
    ],
    by_project: [
      { project_id: P1, plans: 4, runs: 3 },
      { project_id: P2, plans: 2, runs: 1 },
    ],
    recent_items: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        kind: "plan",
        plan_id: "11111111-1111-4111-8111-111111111111",
        project_id: P1,
        project_name: "A Short Film",
        goal: "Resolve the shot plan",
        step_count: 4,
        job_count: 2,
        created_at: "2026-01-01T00:59:00Z",
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        kind: "run",
        plan_id: "11111111-1111-4111-8111-111111111111",
        run_id: "22222222-2222-4222-8222-222222222222",
        project_id: P2,
        project_name: "Splat Scene",
        stage: "submit",
        step_count: 1,
        job_count: 1,
        created_at: "2026-01-01T00:58:00Z",
      },
    ],
    newest_plan_at: "2026-01-01T00:59:00Z",
    newest_run_at: "2026-01-01T00:58:00Z",
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: OrchestrationOverview = {
  counts: { plans: 0, runs: 0, steps: 0, jobs_linked: 0 },
  by_stage: [],
  by_project: [],
  recent_items: [],
  newest_plan_at: null,
  newest_run_at: null,
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildOrchestrationOverviewOptions(undefined, undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project- and kind-scoped options", () => {
    expect(buildOrchestrationOverviewOptions(P1, "run", 25)).toEqual({
      projectId: P1,
      kind: "run",
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_ORCHESTRATION_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(ORCHESTRATION_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(ORCHESTRATION_OVERVIEW_RECENT_LIMITS.map(orchestrationOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });

  it("exposes all-kind plus plan/run filters with stable labels", () => {
    expect(ORCHESTRATION_OVERVIEW_KIND_FILTERS).toEqual([undefined, "plan", "run"]);
    expect(ORCHESTRATION_OVERVIEW_KIND_FILTERS.map(orchestrationOverviewKindChipLabel)).toEqual([
      "All",
      "Plans",
      "Runs",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the OrchestrationStats view model", () => {
    expect(orchestrationOverviewAsStats(overview())).toEqual({
      total_plans: 6,
      total_runs: 4,
      total_steps: 21,
      total_jobs_linked: 12,
      by_stage: overview().by_stage,
      by_project: overview().by_project,
      newest_plan_at: "2026-01-01T00:59:00Z",
      newest_run_at: "2026-01-01T00:58:00Z",
      generated_at: "2026-01-01T01:00:00Z",
    });
  });

  it("maps the recent page onto the OrchestrationFeed view model with a whole-scope total", () => {
    const feed = orchestrationOverviewAsFeed(overview());
    expect(feed.total).toBe(10);
    expect(feed.items).toEqual(overview().recent_items);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
  });

  it("is zero-filled and render-safe without a snapshot", () => {
    expect(orchestrationOverviewAsStats(undefined)).toEqual({
      total_plans: 0,
      total_runs: 0,
      total_steps: 0,
      total_jobs_linked: 0,
      by_stage: [],
      by_project: [],
      newest_plan_at: null,
      newest_run_at: null,
      generated_at: "",
    });
    expect(orchestrationOverviewAsFeed(null)).toEqual({
      items: [],
      total: 0,
      generated_at: "",
    });
  });

  it("tolerates malformed counts without emitting negative values", () => {
    const malformed = { ...overview(), counts: { plans: -3, runs: 2, steps: 0, jobs_linked: 0 } };
    expect(orchestrationOverviewAsStats(malformed).total_plans).toBe(0);
    expect(orchestrationOverviewAsFeed(malformed).total).toBe(2);
  });
});

describe("display rows", () => {
  it("derives five headline cards including the bounded recent page size", () => {
    const cards = orchestrationOverviewStatRows(overview());
    expect(cards.map((card) => card.key)).toEqual(["plans", "runs", "steps", "jobs", "recent"]);
    expect(cards.map((card) => card.value)).toEqual(["6", "4", "21", "12", "2"]);
  });

  it("derives zero-filled headline cards without a snapshot", () => {
    expect(orchestrationOverviewStatRows(undefined).map((card) => card.value)).toEqual([
      "0",
      "0",
      "0",
      "0",
      "0",
    ]);
  });

  it("keeps the canonical six-stage order and shares", () => {
    const rows = orchestrationOverviewStageRows(overview());
    expect(rows.map((row) => row.stage)).toEqual([
      "plan",
      "resolve",
      "submit",
      "await",
      "collect",
      "done",
    ]);
    expect(rows.map((row) => row.count)).toEqual([6, 3, 2, 1, 1, 1]);
    expect(rows[0]?.fraction).toBeCloseTo(6 / 14);
    expect(rows[0]?.percent).toBe(43);
  });

  it("zero-fills all six stages for an empty snapshot", () => {
    const rows = orchestrationOverviewStageRows(emptyOverview);
    expect(rows).toHaveLength(6);
    expect(rows.every((row) => row.count === 0 && row.fraction === 0)).toBe(true);
  });

  it("orders project rows by descending activity then id and resolves friendly names", () => {
    expect(
      orchestrationOverviewProjectRows(overview(), { [P1]: "A Short Film", [P2]: "Splat Scene" }).map(
        (row) => [row.label, row.activity],
      ),
    ).toEqual([
      ["A Short Film", 7],
      ["Splat Scene", 3],
    ]);
  });

  it("derives render-ready recent rows reusing the feed labels and tones", () => {
    const rows = orchestrationOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      kind: "plan",
      kindLabel: "Plan",
      detailLabel: "Resolve the shot plan",
      projectName: "A Short Film",
      countsLabel: "4 steps · 2 jobs",
      timestamp: "2026-01-01T00:59:00Z",
      relativeTime: "1 minute ago",
    });
    expect(rows[1]).toMatchObject({
      kind: "run",
      kindLabel: "Run",
      stageLabel: "Submit",
      projectName: "Splat Scene",
    });
  });

  it("returns no recent rows without a snapshot", () => {
    expect(orchestrationOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("state flags and labels", () => {
  it("detects populated vs empty snapshots", () => {
    expect(hasOrchestrationOverviewData(overview())).toBe(true);
    expect(hasOrchestrationOverviewData(emptyOverview)).toBe(false);
    expect(hasOrchestrationOverviewData(undefined)).toBe(false);
  });

  it("derives generated-at and newest-signal recency labels", () => {
    expect(orchestrationOverviewGeneratedAtLabel(overview(), NOW)).toBe("now");
    expect(orchestrationOverviewNewestSignalLabel(overview(), NOW)).toBe("1 minute ago");
    expect(orchestrationOverviewNewestSignalLabel(emptyOverview, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(orchestrationOverviewSummary(overview())).toBe(
      "6 plans · 4 runs · 21 steps · 12 jobs linked",
    );
    expect(orchestrationOverviewSummary(undefined)).toBe("0 plans · 0 runs · 0 steps · 0 jobs linked");
  });

  it("uses scope-aware empty copy", () => {
    expect(orchestrationOverviewEmptyDescription(true)).toContain("this project");
    expect(orchestrationOverviewEmptyDescription(false)).toContain("workspace");
  });
});

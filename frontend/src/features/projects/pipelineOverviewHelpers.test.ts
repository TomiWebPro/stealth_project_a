import { describe, expect, it } from "vitest";
import type { PipelineOverview } from "../../lib/types";
import {
  buildPipelineOverviewOptions,
  DEFAULT_PIPELINE_OVERVIEW_RECENT_LIMIT,
  hasPipelineOverviewData,
  pipelineOverviewAsFeed,
  pipelineOverviewAsStats,
  pipelineOverviewEmptyDescription,
  pipelineOverviewGeneratedAtLabel,
  pipelineOverviewKindRows,
  pipelineOverviewLimitChipLabel,
  pipelineOverviewNewestChainLabel,
  pipelineOverviewProjectRows,
  pipelineOverviewRecentRows,
  pipelineOverviewStatRows,
  pipelineOverviewSummary,
  PIPELINE_OVERVIEW_RECENT_LIMITS,
} from "./pipelineOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const P1 = "aaaaaaaa-1111-4111-8111-111111111111";
const P2 = "bbbbbbbb-2222-4222-8222-222222222222";

function overview(overrides: Partial<PipelineOverview> = {}): PipelineOverview {
  return {
    counts: { chains: 6, jobs: 12, assets: 9 },
    by_kind: [
      { kind: "training", chains: 3, jobs: 7, assets: 4 },
      { kind: "shot", chains: 2, jobs: 3, assets: 3 },
      { kind: "splat", chains: 1, jobs: 2, assets: 2 },
    ],
    by_project: [
      { project_id: P1, chains: 4 },
      { project_id: P2, chains: 2 },
    ],
    recent_chains: [
      {
        chain_id: "11111111-1111-4111-8111-111111111111",
        project_id: P1,
        project_name: "A Short Film",
        kind: "training",
        job_count: 3,
        asset_count: 2,
        created_by: "99999999-9999-4999-8999-999999999999",
        created_at: "2026-01-01T00:59:00Z",
      },
      {
        chain_id: "22222222-2222-4222-8222-222222222222",
        project_id: P2,
        project_name: "Splat Scene",
        kind: "splat",
        job_count: 1,
        asset_count: 1,
        created_by: "99999999-9999-4999-8999-999999999999",
        created_at: "2025-12-31T23:00:00Z",
      },
    ],
    newest_chain_at: "2026-01-01T00:59:00Z",
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: PipelineOverview = {
  counts: { chains: 0, jobs: 0, assets: 0 },
  by_kind: [
    { kind: "training", chains: 0, jobs: 0, assets: 0 },
    { kind: "shot", chains: 0, jobs: 0, assets: 0 },
    { kind: "splat", chains: 0, jobs: 0, assets: 0 },
  ],
  by_project: [],
  recent_chains: [],
  newest_chain_at: null,
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildPipelineOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildPipelineOverviewOptions(P1, 25)).toEqual({ projectId: P1, recentLimit: 25 });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_PIPELINE_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(PIPELINE_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(PIPELINE_OVERVIEW_RECENT_LIMITS.map(pipelineOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps counts/breakdowns onto the PipelineStats view model", () => {
    expect(pipelineOverviewAsStats(overview())).toEqual({
      total_chains: 6,
      total_jobs: 12,
      total_assets: 9,
      by_kind: overview().by_kind,
      by_project: overview().by_project,
      newest_chain_at: "2026-01-01T00:59:00Z",
      generated_at: "2026-01-01T01:00:00Z",
    });
  });

  it("maps the recent page onto the PipelineFeed view model with a whole-scope total", () => {
    const feed = pipelineOverviewAsFeed(overview());
    expect(feed.total).toBe(6);
    expect(feed.items).toEqual(overview().recent_chains);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
  });

  it("is zero-filled and render-safe without a snapshot", () => {
    expect(pipelineOverviewAsStats(undefined)).toEqual({
      total_chains: 0,
      total_jobs: 0,
      total_assets: 0,
      by_kind: [],
      by_project: [],
      newest_chain_at: null,
      generated_at: "",
    });
    expect(pipelineOverviewAsFeed(null)).toEqual({
      items: [],
      total: 0,
      generated_at: "",
    });
  });
});

describe("display rows", () => {
  it("derives four headline cards including the bounded recent page size", () => {
    const cards = pipelineOverviewStatRows(overview());
    expect(cards.map((card) => card.key)).toEqual(["chains", "jobs", "assets", "recent"]);
    expect(cards.map((card) => card.value)).toEqual(["6", "12", "9", "2"]);
  });

  it("derives zero-filled headline cards without a snapshot", () => {
    expect(pipelineOverviewStatRows(undefined).map((card) => card.value)).toEqual([
      "0",
      "0",
      "0",
      "0",
    ]);
  });

  it("keeps the canonical training/shot/splat kind order and shares", () => {
    const rows = pipelineOverviewKindRows(overview());
    expect(rows.map((row) => row.kind)).toEqual(["training", "shot", "splat"]);
    expect(rows.map((row) => row.chains)).toEqual([3, 2, 1]);
    expect(rows.map((row) => row.fraction)).toEqual([0.5, 1 / 3, 1 / 6]);
    expect(rows[0]?.percent).toBe(50);
  });

  it("zero-fills all three kinds for an empty snapshot", () => {
    const rows = pipelineOverviewKindRows(emptyOverview);
    expect(rows.map((row) => row.kind)).toEqual(["training", "shot", "splat"]);
    expect(rows.every((row) => row.chains === 0 && row.fraction === 0)).toBe(true);
  });

  it("orders project rows by descending chains then id and honors the limit", () => {
    expect(pipelineOverviewProjectRows(overview()).map((row) => row.projectId)).toEqual([P1, P2]);
    expect(pipelineOverviewProjectRows(overview(), 1).map((row) => row.projectId)).toEqual([P1]);
  });

  it("derives render-ready recent rows reusing the feed labels and tones", () => {
    const rows = pipelineOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      kind: "training",
      kindLabel: "Training",
      kindTone: "warning",
      projectName: "A Short Film",
      countsLabel: "3 jobs · 2 assets",
      timestamp: "2026-01-01T00:59:00Z",
      relativeTime: "1 minute ago",
    });
    expect(rows[1]?.kindLabel).toBe("Splat");
  });

  it("returns no recent rows without a snapshot", () => {
    expect(pipelineOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("state flags and labels", () => {
  it("detects populated vs empty snapshots", () => {
    expect(hasPipelineOverviewData(overview())).toBe(true);
    expect(hasPipelineOverviewData(emptyOverview)).toBe(false);
    expect(hasPipelineOverviewData(undefined)).toBe(false);
  });

  it("derives generated-at and newest-chain recency labels", () => {
    expect(pipelineOverviewGeneratedAtLabel(overview(), NOW)).toBe("now");
    expect(pipelineOverviewNewestChainLabel(overview(), NOW)).toBe("1 minute ago");
    expect(pipelineOverviewNewestChainLabel(emptyOverview, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(pipelineOverviewSummary(overview())).toBe("6 chains · 12 jobs · 9 assets");
    expect(pipelineOverviewSummary(undefined)).toBe("0 chains · 0 jobs · 0 assets");
  });

  it("uses scope-aware empty copy", () => {
    expect(pipelineOverviewEmptyDescription(true)).toContain("this project");
    expect(pipelineOverviewEmptyDescription(false)).toContain("workspace");
  });
});

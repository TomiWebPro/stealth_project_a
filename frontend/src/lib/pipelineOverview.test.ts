import { describe, expect, it } from "vitest";

import {
  DEFAULT_OVERVIEW_RECENT_LIMIT,
  derivePipelineOverview,
  pipelineOverviewQueryParams,
  validatePipelineOverviewArgs,
} from "./pipelineOverview";
import { derivePipelineFeed } from "./pipelineFeed";
import { derivePipelineStats } from "./pipelineStats";
import type { PipelineChainRecord } from "./pipelineStats";
import type { Project } from "./types";

const NOW = "2026-03-20T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";

const PROJECTS: readonly Project[] = [
  { id: P1, org_id: P1, name: "Alpha", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, org_id: P1, name: "Beta", created_by: "user", created_at: NOW, updated_at: NOW },
];

const CHAINS: readonly PipelineChainRecord[] = [
  {
    id: "0b5c1e2a-4000-4000-8000-000000000001",
    kind: "training",
    project_id: P1,
    created_at: "2026-03-18T08:00:00.000Z",
    created_by: "user",
    job_ids: ["job-1", "job-2"],
  },
  {
    id: "0b5c1e2a-4000-4000-8000-000000000002",
    kind: "shot",
    project_id: P1,
    created_at: "2026-03-19T08:00:00.000Z",
    created_by: "user",
    job_id: "job-3",
  },
  {
    id: "0b5c1e2a-4000-4000-8000-000000000003",
    kind: "splat",
    project_id: P2,
    created_at: "2026-03-19T11:00:00.000Z",
    created_by: "user",
    job_ids: ["job-4", "job-5"],
  },
];

describe("derivePipelineOverview", () => {
  it("returns a zero-filled snapshot when no chains are in scope", () => {
    expect(derivePipelineOverview([], PROJECTS, NOW)).toEqual({
      counts: { chains: 0, jobs: 0, assets: 0 },
      by_kind: [
        { kind: "training", chains: 0, jobs: 0, assets: 0 },
        { kind: "shot", chains: 0, jobs: 0, assets: 0 },
        { kind: "splat", chains: 0, jobs: 0, assets: 0 },
      ],
      by_project: [],
      recent_chains: [],
      newest_chain_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the three views cannot drift", () => {
    const overview = derivePipelineOverview(CHAINS, PROJECTS, NOW);
    const stats = derivePipelineStats(CHAINS, NOW);
    const feed = derivePipelineFeed(CHAINS, PROJECTS, NOW, {
      limit: DEFAULT_OVERVIEW_RECENT_LIMIT,
    });
    const items = feed.items ?? [];

    expect(overview.counts).toEqual({
      chains: stats.total_chains,
      jobs: stats.total_jobs,
      assets: stats.total_assets,
    });
    expect(overview.by_kind).toEqual(stats.by_kind);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_chains).toEqual(items);
    expect(overview.newest_chain_at).toBe(items[0]?.created_at);
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (created_at, chain_id) tie-break.
    expect(overview.recent_chains?.map((item) => item.chain_id)).toEqual([
      CHAINS[2]?.id,
      CHAINS[1]?.id,
      CHAINS[0]?.id,
    ]);
  });

  it("bounds only the recent-chain page while counts stay whole-scope", () => {
    const whole = derivePipelineOverview(CHAINS, PROJECTS, NOW);
    const limited = derivePipelineOverview(CHAINS, PROJECTS, NOW, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_kind).toEqual(whole.by_kind);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.recent_chains).toEqual(whole.recent_chains?.slice(0, 1));
    expect(limited.newest_chain_at).toBe(whole.newest_chain_at);
  });

  it("scopes counts, breakdowns and recency to one project", () => {
    const overview = derivePipelineOverview(CHAINS, PROJECTS, NOW, { projectId: P1 });

    expect(overview.counts.chains).toBe(2);
    expect(overview.by_project).toEqual([{ project_id: P1, chains: 2 }]);
    expect(overview.recent_chains?.every((item) => item.project_id === P1)).toBe(true);
    expect(overview.newest_chain_at).toBe("2026-03-19T08:00:00.000Z");

    // A well-formed but unseeded project is handled by the fetch layer as a 404;
    // the derivation itself yields a zero-filled snapshot.
    const empty = derivePipelineOverview(CHAINS, PROJECTS, NOW, { projectId: P3 });
    expect(empty.counts).toEqual({ chains: 0, jobs: 0, assets: 0 });
    expect(empty.recent_chains).toEqual([]);
    expect(empty.newest_chain_at).toBeNull();
  });
});

describe("validatePipelineOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validatePipelineOverviewArgs()).not.toThrow();
    expect(() => validatePipelineOverviewArgs({ projectId: P1, recentLimit: 50 })).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    expect(() => validatePipelineOverviewArgs({ projectId: "not-a-uuid" })).toThrowError();
    try {
      validatePipelineOverviewArgs({ projectId: "not-a-uuid" });
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validatePipelineOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("pipelineOverviewQueryParams", () => {
  it("returns the empty query string when unscoped", () => {
    expect(pipelineOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(pipelineOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});

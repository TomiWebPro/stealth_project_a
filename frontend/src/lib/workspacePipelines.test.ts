import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveChainOverview } from "./chainOverview";
import { REFERENCE_NOW } from "./mock/data";
import { derivePipelineFeed } from "./pipelineFeed";
import { derivePipelineStats } from "./pipelineStats";
import type { PipelineChainRecord } from "./pipelineStats";
import type { Asset, Job, Project } from "./types";
import {
  DEFAULT_WORKSPACE_PIPELINES_BOARD_LIMIT,
  deriveWorkspacePipelines,
  validateWorkspacePipelinesBoardArgs,
  workspacePipelinesBoardQueryParams,
} from "./workspacePipelines";
import type { WorkspacePipelinesBoardOptions, WorkspacePipelinesBoardSeeds } from "./workspacePipelines";

const PROJECT_A = "0b5c1e2a-1000-4000-8000-000000000001";
const PROJECT_B = "0b5c1e2a-1000-4000-8000-000000000002";
const CREATOR = "0b5c1e2a-0000-4000-8000-0000000000aa";
const JOB_A = "0b5c1e2a-3000-4000-8000-000000000011";
const JOB_B = "0b5c1e2a-3000-4000-8000-000000000012";
const ASSET_A = "0b5c1e2a-2000-4000-8000-000000000012";

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-00000000000a",
    name,
    created_by: CREATOR,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

function job(id: string, createdAt: string): Job {
  return {
    id,
    project_id: PROJECT_A,
    operation_id: "lora-train",
    schema_version: "1.0.0",
    status: "succeeded",
    created_by: CREATOR,
    created_at: createdAt,
  };
}

function asset(id: string, createdAt: string, status: Asset["status"] = "ready"): Asset {
  return {
    id,
    project_id: PROJECT_A,
    type: "image",
    name: `asset-${id}`,
    status,
    creator_id: CREATOR,
    storage: { key: `assets/${id}`, size_bytes: 100, content_type: "image/png" },
    created_at: createdAt,
    updated_at: createdAt,
  };
}

function chain(overrides: Partial<PipelineChainRecord> = {}): PipelineChainRecord {
  return {
    id: "0b5c1e2a-4000-4000-8000-000000000001",
    kind: "training",
    project_id: PROJECT_A,
    created_by: CREATOR,
    created_at: "2026-01-01T00:00:00.000Z",
    job_ids: [JOB_A],
    dataset_asset_id: ASSET_A,
    ...overrides,
  };
}

function seeds(overrides: Partial<WorkspacePipelinesBoardSeeds> = {}): WorkspacePipelinesBoardSeeds {
  return {
    chains: [
      chain(),
      chain({
        id: "0b5c1e2a-4000-4000-8000-000000000002",
        kind: "shot",
        created_at: "2026-01-03T00:00:00.000Z",
        job_id: JOB_B,
      }),
      chain({
        id: "0b5c1e2a-4000-4000-8000-000000000003",
        kind: "splat",
        project_id: PROJECT_B,
        created_at: "2026-01-02T00:00:00.000Z",
        job_ids: undefined,
        job_id: null,
        dataset_asset_id: undefined,
      }),
    ],
    jobs: [job(JOB_A, "2026-01-02T00:00:00.000Z"), job(JOB_B, "2026-01-04T00:00:00.000Z")],
    assets: [asset(ASSET_A, "2026-01-05T00:00:00.000Z")],
    projects: [project(PROJECT_A, "Moonshot"), project(PROJECT_B, "Side Quest")],
    now: REFERENCE_NOW,
    ...overrides,
  };
}

describe("deriveWorkspacePipelines", () => {
  it("pages chains newest-first with a whole-scope total", () => {
    const board = deriveWorkspacePipelines(seeds());
    expect(board.total).toBe(3);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect((board.chains ?? []).map((row) => row.chain_id)).toEqual([
      "0b5c1e2a-4000-4000-8000-000000000002",
      "0b5c1e2a-4000-4000-8000-000000000003",
      "0b5c1e2a-4000-4000-8000-000000000001",
    ]);
  });

  it("orders ties by descending chain id", () => {
    const tied = seeds({
      chains: [
        chain({ id: "0b5c1e2a-4000-4000-8000-000000000010", created_at: "2026-01-01T00:00:00.000Z" }),
        chain({ id: "0b5c1e2a-4000-4000-8000-000000000011", created_at: "2026-01-01T00:00:00.000Z" }),
      ],
    });
    expect((deriveWorkspacePipelines(tied).chains ?? []).map((row) => row.chain_id)).toEqual([
      "0b5c1e2a-4000-4000-8000-000000000011",
      "0b5c1e2a-4000-4000-8000-000000000010",
    ]);
  });

  it("reuses the canonical single-chain overview for every row (identity/counts cannot drift)", () => {
    const source = seeds();
    const board = deriveWorkspacePipelines(source);
    const overview = deriveChainOverview("0b5c1e2a-4000-4000-8000-000000000001", source);
    expect(board.chains?.[2]).toEqual({
      chain_id: overview.chain_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      kind: overview.kind,
      created_by: overview.created_by,
      created_at: overview.created_at,
      counts: overview.counts,
    });
    expect(board.chains?.[2]).not.toHaveProperty("generated_at");
    expect(board.chains?.[2]).not.toHaveProperty("recent_jobs");
    expect(board.chains?.[2]?.counts).toEqual({ jobs: 1, assets: 1 });
    expect(board.chains?.[1]?.project_name).toBe("Side Quest");
  });

  it("reuses the canonical pipeline-stats breakdowns unmodified", () => {
    const source = seeds();
    const board = deriveWorkspacePipelines(source);
    const stats = derivePipelineStats(source.chains, REFERENCE_NOW);
    expect(board.by_kind).toEqual(stats.by_kind);
    expect(board.by_project).toEqual(stats.by_project);
  });

  it("bounds only the page: total and breakdowns describe the whole scope", () => {
    const board = deriveWorkspacePipelines(seeds(), { limit: 1 });
    expect((board.chains ?? []).map((row) => row.chain_id)).toEqual([
      "0b5c1e2a-4000-4000-8000-000000000002",
    ]);
    expect(board.total).toBe(3);
    expect(board.by_kind).toEqual(derivePipelineStats(seeds().chains, REFERENCE_NOW).by_kind);
  });

  it("narrows rows, total and breakdowns together for a project scope", () => {
    const board = deriveWorkspacePipelines(seeds(), { projectId: PROJECT_B });
    expect((board.chains ?? []).map((row) => row.chain_id)).toEqual([
      "0b5c1e2a-4000-4000-8000-000000000003",
    ]);
    expect(board.total).toBe(1);
    const stats = derivePipelineStats(seeds().chains, REFERENCE_NOW, { projectId: PROJECT_B });
    expect(board.by_kind).toEqual(stats.by_kind);
    expect(board.by_project).toEqual(stats.by_project);
    expect(board.chains?.[0]?.project_name).toBe("Side Quest");
  });

  it("returns an empty board for a scope with no chains (never an error)", () => {
    const board = deriveWorkspacePipelines(seeds(), {
      projectId: "0b5c1e2a-1000-4000-8000-000000000099",
    });
    expect(board.chains).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect(board.by_project).toEqual([]);
    expect(board.by_kind).toEqual(
      derivePipelineStats(seeds().chains, REFERENCE_NOW, {
        projectId: "0b5c1e2a-1000-4000-8000-000000000099",
      }).by_kind,
    );
    expect(derivePipelineFeed(seeds().chains, seeds().projects, REFERENCE_NOW, {
      projectId: "0b5c1e2a-1000-4000-8000-000000000099",
    }).total).toBe(0);
  });

  it("returns a zero-filled board for empty stores", () => {
    const board = deriveWorkspacePipelines({ chains: [], jobs: [], assets: [], projects: [], now: REFERENCE_NOW });
    expect(board.chains).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_kind).toEqual(derivePipelineStats([], REFERENCE_NOW).by_kind);
    expect(board.by_project).toEqual([]);
  });

  it("uses the stable unknown-project fallback for an orphan chain", () => {
    const board = deriveWorkspacePipelines(
      seeds({ chains: [chain({ project_id: "0b5c1e2a-1000-4000-8000-000000000099" })] }),
    );
    expect(board.chains?.[0]?.project_name).toBe("Unknown project");
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_PIPELINES_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspacePipelinesBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspacePipelinesBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspacePipelinesBoardArgs({ projectId: PROJECT_A, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { projectId: "not-a-uuid" },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() =>
      validateWorkspacePipelinesBoardArgs(bad as WorkspacePipelinesBoardOptions),
    ).toThrowError(ApiError);
    try {
      validateWorkspacePipelinesBoardArgs(bad as WorkspacePipelinesBoardOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspacePipelinesBoardQueryParams", () => {
  it("maps only the supplied scope and page into query-string values", () => {
    expect(workspacePipelinesBoardQueryParams()).toEqual({
      project_id: undefined,
      limit: undefined,
    });
    expect(workspacePipelinesBoardQueryParams({ projectId: PROJECT_A, limit: 5 })).toEqual({
      project_id: PROJECT_A,
      limit: 5,
    });
  });
});

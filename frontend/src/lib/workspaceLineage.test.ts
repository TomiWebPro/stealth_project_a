import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveLineageOverview } from "./lineageOverview";
import type { AssetRelationshipRecord } from "./lineageStats";
import type { Asset, Project } from "./types";
import {
  DEFAULT_WORKSPACE_LINEAGE_BOARD_LIMIT,
  deriveWorkspaceLineageBoard,
  validateWorkspaceLineageBoardArgs,
  workspaceLineageBoardQueryParams,
} from "./workspaceLineage";
import type { WorkspaceLineageBoardOptions } from "./workspaceLineage";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "00000000-0000-4000-8000-000000000000";
const A1 = "0b5c1e2a-2000-4000-8000-000000000001";
const A2 = "0b5c1e2a-2000-4000-8000-000000000002";
const A3 = "0b5c1e2a-2000-4000-8000-000000000003";
const DELETED = "0b5c1e2a-2000-4000-8000-0000000000ff";
const CREATOR = "0b5c1e2a-0000-4000-8000-0000000000aa";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name,
    created_by: CREATOR,
    created_at: at(600),
    updated_at: at(600),
  };
}

function asset(
  id: string,
  projectId: string,
  type: Asset["type"] = "image",
  status: Asset["status"] = "ready",
): Asset {
  return {
    id,
    project_id: projectId,
    type,
    name: `asset_${id.slice(-4)}`,
    status,
    creator_id: CREATOR,
    version: 1,
    storage: {
      key: `Publish/Projects/Default/Assets/Char/asset_${id.slice(-4)}.v1.png`,
      size_bytes: 1_000,
      content_type: "image/png",
    },
    created_at: at(500),
    updated_at: at(10),
  };
}

function relationship(
  id: string,
  from: string,
  to: string,
  type: AssetRelationshipRecord["type"],
  minutesAgo: number,
): AssetRelationshipRecord {
  return { id, from_asset_id: from, to_asset_id: to, type, created_at: at(minutesAgo) };
}

const projects = [project(P1, "Film"), project(P2, "Archive")];
const assets = [
  asset(A1, P1, "image"),
  asset(A2, P1, "lora"),
  asset(A3, P2, "image"),
  asset(DELETED, P1, "image", "deleted"),
];
const relationships = [
  // R1 newest: A2 (LoRA) derived from A1 (design frame) in P1.
  relationship("0b5c1e2a-3000-4000-8000-000000000001", A2, A1, "derived_from", 5),
  // R2: A1 uses A2 as input (P1).
  relationship("0b5c1e2a-3000-4000-8000-000000000002", A1, A2, "uses_input", 30),
  // R3: A3 (P2) related to A1.
  relationship("0b5c1e2a-3000-4000-8000-000000000003", A3, A1, "related_to", 90),
  // R4: target is unknown — kept with a stable fallback.
  relationship("0b5c1e2a-3000-4000-8000-000000000004", A1, UNKNOWN_PROJECT, "variant_of", 120),
  // R5: source is soft-deleted — excluded from every board view.
  relationship("0b5c1e2a-3000-4000-8000-000000000005", DELETED, A1, "derived_from", 2),
  // R6: source is unknown — excluded from every board view.
  relationship("0b5c1e2a-3000-4000-8000-000000000006", UNKNOWN_PROJECT, A1, "derived_from", 1),
  // R7: duplicate_of bucket, oldest canonical link.
  relationship("0b5c1e2a-3000-4000-8000-000000000007", A2, A3, "duplicate_of", 200),
];

function derive(options: WorkspaceLineageBoardOptions = {}) {
  return deriveWorkspaceLineageBoard(
    { relationships, assets, projects, now: NOW },
    options,
  );
}

describe("deriveWorkspaceLineageBoard", () => {
  it("pages canonical relationships newest-first with a whole-scope total and zero-filled by_type buckets", () => {
    const result = derive();
    expect(result.total).toBe(5);
    expect((result.relationships ?? []).map((row) => row.id)).toEqual([
      relationships[0]!.id,
      relationships[1]!.id,
      relationships[2]!.id,
      relationships[3]!.id,
      relationships[6]!.id,
    ]);
    expect(result.generated_at).toBe(NOW);
    expect(result.by_type).toEqual([
      { type: "derived_from", count: 1 },
      { type: "variant_of", count: 1 },
      { type: "uses_input", count: 1 },
      { type: "related_to", count: 1 },
      { type: "duplicate_of", count: 1 },
    ]);
  });

  it("breaks equal timestamp ties by descending relationship id", () => {
    const sameTime = at(30);
    const tied = [
      { ...relationships[1]!, created_at: sameTime },
      { ...relationships[2]!, created_at: sameTime },
    ];
    const result = deriveWorkspaceLineageBoard(
      { relationships: tied, assets, projects, now: NOW },
      {},
    );
    expect((result.relationships ?? []).map((row) => row.id)).toEqual([
      relationships[2]!.id,
      relationships[1]!.id,
    ]);
  });

  it("scopes to a project with a whole-scope total and by_type for that project only", () => {
    const result = derive({ projectId: P1 });
    expect(result.total).toBe(4);
    expect((result.relationships ?? []).every((row) => row.project_id === P1)).toBe(true);
    expect(result.by_type).toEqual([
      { type: "derived_from", count: 1 },
      { type: "variant_of", count: 1 },
      { type: "uses_input", count: 1 },
      { type: "related_to", count: 0 },
      { type: "duplicate_of", count: 1 },
    ]);
  });

  it("excludes links from soft-deleted and unknown source assets", () => {
    const result = derive({ limit: 100 });
    const ids = (result.relationships ?? []).map((row) => row.id);
    expect(ids).not.toContain(relationships[4]!.id);
    expect(ids).not.toContain(relationships[5]!.id);
  });

  it("composes each row from the canonical single-relationship overview derivation", () => {
    const result = derive();
    const row = result.relationships![0]!;
    const overview = deriveLineageOverview(
      relationships[0]!.id,
      { relationships, assets, projects, now: NOW },
      { recentLimit: 0 },
    );
    expect(row).toEqual({
      id: overview.id,
      from_asset_id: overview.from_asset_id,
      to_asset_id: overview.to_asset_id,
      from_asset_name: overview.from_asset_name,
      to_asset_name: overview.to_asset_name,
      from_asset_type: overview.from_asset_type,
      to_asset_type: overview.to_asset_type,
      project_id: overview.project_id,
      project_name: overview.project_name,
      type: overview.type,
      created_at: overview.created_at,
      counts: overview.counts,
    });
    expect(row.counts).toEqual({
      source_upstream: 1,
      source_downstream: 2,
      source_types: 3,
      project_relationships: 4,
    });
  });

  it("keeps a deleted/unknown target with stable fallbacks", () => {
    const result = derive();
    const row = result.relationships!.find((item) => item.id === relationships[3]!.id)!;
    expect(row.to_asset_name).toBe("Unknown asset");
    expect(row.to_asset_type).toBeNull();
  });

  it("falls back to a stable project name for a source whose project is missing", () => {
    const orphanProjectAsset = { ...asset(A1, UNKNOWN_PROJECT) };
    const result = deriveWorkspaceLineageBoard(
      {
        relationships: [relationships[1]!],
        assets: [orphanProjectAsset, asset(A2, P1, "lora")],
        projects,
        now: NOW,
      },
      {},
    );
    expect(result.relationships?.[0]?.project_name).toBe("Unknown project");
  });

  it("bounds only the page: total and by_type stay whole-scope", () => {
    const result = derive({ limit: 2 });
    expect(result.relationships).toHaveLength(2);
    expect(result.total).toBe(5);
    expect((result.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(5);
  });

  it("returns a zero-filled board with an empty page for an empty store", () => {
    const result = deriveWorkspaceLineageBoard(
      { relationships: [], assets: [], projects: [], now: NOW },
      {},
    );
    expect(result.relationships).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.by_type).toEqual([
      { type: "derived_from", count: 0 },
      { type: "variant_of", count: 0 },
      { type: "uses_input", count: 0 },
      { type: "related_to", count: 0 },
      { type: "duplicate_of", count: 0 },
    ]);
    expect(result.generated_at).toBe(NOW);
  });

  it("returns an empty board for an empty filtered scope", () => {
    const result = derive({ projectId: UNKNOWN_PROJECT });
    expect(result.relationships).toEqual([]);
    expect(result.total).toBe(0);
  });

  it("uses the canonical default page size", () => {
    expect(DEFAULT_WORKSPACE_LINEAGE_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceLineageBoardArgs", () => {
  it("accepts omitted, valid and fully specified options", () => {
    expect(() => validateWorkspaceLineageBoardArgs()).not.toThrow();
    expect(() => validateWorkspaceLineageBoardArgs({ projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validateWorkspaceLineageBoardArgs({ projectId: P1, limit: 100 })).not.toThrow();
  });

  it.each([
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects invalid options %j with the shared 422 envelope", (options, field) => {
    try {
      validateWorkspaceLineageBoardArgs(options as WorkspaceLineageBoardOptions);
      throw new Error("expected a validation error");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field }],
      });
    }
  });
});

describe("workspaceLineageBoardQueryParams", () => {
  it("maps camelCase options to the authoritative query parameter names", () => {
    expect(workspaceLineageBoardQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(workspaceLineageBoardQueryParams({ projectId: P1, limit: 2 })).toEqual({
      project_id: P1,
      limit: 2,
    });
  });
});

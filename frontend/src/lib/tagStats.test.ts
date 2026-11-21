import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { Asset, AssetStatus, Project } from "./types";
import {
  deriveTagStats,
  tagStatsQueryParams,
  validateTagStatsArgs,
} from "./tagStats";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "00000000-0000-4000-8000-000000000000";
const A1 = "0b5c1e2a-2000-4000-8000-000000000001";
const A2 = "0b5c1e2a-2000-4000-8000-000000000002";
const A3 = "0b5c1e2a-2000-4000-8000-000000000003";
const A4 = "0b5c1e2a-2000-4000-8000-000000000004";
const A5 = "0b5c1e2a-2000-4000-8000-000000000005";
const A6 = "0b5c1e2a-2000-4000-8000-000000000006";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
];

function asset(
  id: string,
  projectId: string,
  tags: string[],
  status: AssetStatus = "ready",
): Asset {
  return {
    id,
    project_id: projectId,
    type: "lora",
    name: `asset-${id}`,
    status,
    creator_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    version: 1,
    tags,
    storage: {
      key: `assets/${id}.safetensors`,
      size_bytes: 1024,
      content_type: "application/octet-stream",
    },
    created_at: NOW,
    updated_at: NOW,
  };
}

const ASSETS: readonly Asset[] = [
  asset(A1, P1, ["lora", "character"]),
  asset(A2, P1, ["lora", "prop"]),
  asset(A3, P1, ["lora", "lora", "environment"]), // duplicate tag counts once
  asset(A4, P2, ["lora"]),
  asset(A5, P1, ["other"]),
  asset(A6, P1, ["deleted-tag"], "deleted"), // excluded
];

const SEEDS = { assets: ASSETS, projects: PROJECTS, now: NOW };

describe("deriveTagStats", () => {
  it("derives workspace-wide counts, most-used tag and per-project activity", () => {
    expect(deriveTagStats(SEEDS)).toEqual({
      total_tags: 5,
      tagged_assets: 5,
      total_assignments: 8,
      average_tags_per_asset: 1.6,
      most_used_tag: "lora",
      most_used_count: 4,
      by_project: [
        { project_id: P1, tags: 5, tagged_assets: 4, assignments: 7 },
        { project_id: P2, tags: 1, tagged_assets: 1, assignments: 1 },
      ],
      generated_at: NOW,
    });
  });

  it("scopes the same derivation to one project", () => {
    expect(deriveTagStats(SEEDS, { projectId: P1 })).toEqual({
      total_tags: 5,
      tagged_assets: 4,
      total_assignments: 7,
      average_tags_per_asset: 1.75,
      most_used_tag: "lora",
      most_used_count: 3,
      by_project: [{ project_id: P1, tags: 5, tagged_assets: 4, assignments: 7 }],
      generated_at: NOW,
    });
  });

  it("returns a zero-filled snapshot for an empty index", () => {
    expect(deriveTagStats({ assets: [], projects: [], now: NOW })).toEqual({
      total_tags: 0,
      tagged_assets: 0,
      total_assignments: 0,
      average_tags_per_asset: 0,
      most_used_tag: null,
      most_used_count: 0,
      by_project: [],
      generated_at: NOW,
    });
  });

  it("breaks most-used-tag ties with a stable case-insensitive lexical order", () => {
    const tied = [
      asset(A1, P1, ["Alpha"]),
      asset(A2, P1, ["alpha"]),
      asset(A3, P1, ["beta"]),
    ];
    const stats = deriveTagStats({ assets: tied, projects: PROJECTS, now: NOW });
    expect(stats.most_used_count).toBe(1);
    expect(stats.most_used_tag).toBe("Alpha");
  });

  it("excludes deleted assets and assets whose tags are all empty", () => {
    const onlyDeleted = [asset(A1, P1, ["x"], "deleted"), asset(A2, P1, [])];
    expect(deriveTagStats({ assets: onlyDeleted, projects: PROJECTS, now: NOW })).toMatchObject({
      total_tags: 0,
      tagged_assets: 0,
      total_assignments: 0,
      most_used_tag: null,
    });
  });

  it("throws a 404 for an unknown project scope", () => {
    expect(() => deriveTagStats(SEEDS, { projectId: UNKNOWN })).toThrowError(ApiError);
    try {
      deriveTagStats(SEEDS, { projectId: UNKNOWN });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });
});

describe("validateTagStatsArgs", () => {
  it("accepts no scope and a well-formed project id", () => {
    expect(() => validateTagStatsArgs()).not.toThrow();
    expect(() => validateTagStatsArgs({ projectId: P1 })).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    expect(() => validateTagStatsArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
  });
});

describe("tagStatsQueryParams", () => {
  it("maps the optional project scope to the wire query", () => {
    expect(tagStatsQueryParams()).toEqual({ project_id: undefined });
    expect(tagStatsQueryParams({ projectId: P1 })).toEqual({ project_id: P1 });
  });
});

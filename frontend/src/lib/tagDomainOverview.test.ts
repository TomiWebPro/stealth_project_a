import { describe, expect, it } from "vitest";

import { deriveTagFeed } from "./tagFeed";
import { deriveTagStats } from "./tagStats";
import {
  DEFAULT_TAG_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveTagDomainOverview,
  tagDomainOverviewQueryParams,
  validateTagDomainOverviewArgs,
} from "./tagDomainOverview";
import type { Asset, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "0b5c1e2a-1000-4000-8000-0000000000ff";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
];

function asset(
  id: string,
  projectId: string,
  createdAt: string,
  tags: string[],
  status: Asset["status"] = "ready",
): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: id,
    status,
    creator_id: "0b5c1e2a-0000-4000-8000-0000000000bb",
    tags,
    storage: { key: `Output/${id}`, size_bytes: 1, content_type: "image/png" },
    created_at: createdAt,
    updated_at: createdAt,
  };
}

const ASSETS: readonly Asset[] = [
  asset("0b5c1e2a-2000-4000-8000-000000000001", P1, "2026-03-18T08:00:00.000Z", ["Alpha", "Shared", "Alpha"]),
  asset("0b5c1e2a-2000-4000-8000-000000000002", P1, "2026-03-18T07:00:00.000Z", ["beta", "Shared"]),
  asset("0b5c1e2a-2000-4000-8000-000000000003", P2, "2026-03-18T09:00:00.000Z", ["Alpha", "gamma"]),
  asset("0b5c1e2a-2000-4000-8000-000000000004", P2, "2026-03-18T10:00:00.000Z", ["deleted-tag"], "deleted"),
  asset("0b5c1e2a-2000-4000-8000-000000000005", P1, "2026-03-18T06:00:00.000Z", []),
];

const seeds = { assets: ASSETS, projects: PROJECTS, now: NOW };

describe("deriveTagDomainOverview", () => {
  it("returns a zero-filled snapshot when no live asset has a tag", () => {
    expect(deriveTagDomainOverview({ assets: [], projects: PROJECTS, now: NOW })).toEqual({
      counts: { total_tags: 0, tagged_assets: 0, total_assignments: 0, most_used_count: 0 },
      by_project: [],
      recent_tags: [],
      most_used_tag: null,
      newest_tag_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveTagDomainOverview(seeds);
    const stats = deriveTagStats(seeds);
    const feed = deriveTagFeed(seeds, { limit: DEFAULT_TAG_DOMAIN_OVERVIEW_RECENT_LIMIT });

    expect(overview.counts).toEqual({
      total_tags: stats.total_tags,
      tagged_assets: stats.tagged_assets,
      total_assignments: stats.total_assignments,
      most_used_count: stats.most_used_count,
    });
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_tags).toEqual(feed.items);
    expect(overview.most_used_tag).toBe(stats.most_used_tag);
    expect(overview.newest_tag_at).toBe(feed.items?.[0]?.newest_asset_at);
    expect(overview.generated_at).toBe(NOW);
    // The most-used tag has a stable count/rank; recency comes from the newest
    // carrying asset of the first feed row.
    expect(overview.counts.total_tags).toBe(4);
    expect(overview.counts.tagged_assets).toBe(3);
    expect(overview.counts.total_assignments).toBe(6);
    expect(overview.newest_tag_at).toBe("2026-03-18T09:00:00.000Z");
    expect(overview.recent_tags?.map((item) => item.tag)).toEqual(["Alpha", "gamma", "Shared", "beta"]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveTagDomainOverview(seeds);
    const limited = deriveTagDomainOverview(seeds, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.most_used_tag).toBe(whole.most_used_tag);
    expect(limited.newest_tag_at).toBe(whole.newest_tag_at);
    expect(limited.recent_tags).toEqual(whole.recent_tags?.slice(0, 1));
  });

  it("scopes the whole snapshot to one project", () => {
    const overview = deriveTagDomainOverview(seeds, { projectId: P2 });

    expect(overview.recent_tags?.every((item) => item.project_count >= 1)).toBe(true);
    expect(overview.recent_tags?.map((item) => item.tag)).toEqual(["Alpha", "gamma"]);
    expect(overview.counts.total_tags).toBe(2);
    expect(overview.counts.tagged_assets).toBe(1);
    expect(overview.by_project).toEqual(deriveTagStats(seeds, { projectId: P2 }).by_project);
  });

  it("throws a normalized 404 for an unknown project scope", () => {
    try {
      deriveTagDomainOverview(seeds, { projectId: UNKNOWN });
      throw new Error("expected derivation to throw");
    } catch (error) {
      expect(error).toMatchObject({ status: 404, code: "not_found" });
    }
  });
});

describe("validateTagDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateTagDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateTagDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateTagDomainOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateTagDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("tagDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(tagDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(tagDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});

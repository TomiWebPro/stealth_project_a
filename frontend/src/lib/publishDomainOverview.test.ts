import { describe, expect, it } from "vitest";

import { derivePublishFeed } from "./publishFeed";
import { derivePublishStats } from "./publishStats";
import {
  DEFAULT_PUBLISH_OVERVIEW_RECENT_LIMIT,
  derivePublishDomainOverview,
  publishDomainOverviewQueryParams,
  validatePublishDomainOverviewArgs,
} from "./publishDomainOverview";
import type { Asset, AssetStatus, Metadata, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "0b5c1e2a-1000-4000-8000-0000000000ff";
const A1 = "0b5c1e2a-2000-4000-8000-000000000001";
const A2 = "0b5c1e2a-2000-4000-8000-000000000002";
const A3 = "0b5c1e2a-2000-4000-8000-000000000003";
const A4 = "0b5c1e2a-2000-4000-8000-000000000004";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
];

function receipt(version: number, sizeBytes: number, publishedAt: string): Metadata {
  return { version, size_bytes: sizeBytes, published_at: publishedAt };
}

function asset(
  id: string,
  projectId: string,
  publishReceipt?: Metadata,
  status: AssetStatus = "ready",
): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `asset-${id}`,
    status,
    creator_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    version: 1,
    tags: [],
    storage: { key: `assets/${id}.png`, size_bytes: 1024, content_type: "image/png" },
    created_at: "2026-03-18T08:00:00.000Z",
    updated_at: "2026-03-18T08:00:00.000Z",
    ...(publishReceipt !== undefined ? { metadata: { publish_receipt: publishReceipt } } : {}),
  };
}

const ASSETS: readonly Asset[] = [
  asset(A1, P1, receipt(1, 100, "2026-03-18T08:00:00.000Z")),
  asset(A2, P2, receipt(2, 200, "2026-03-18T09:00:00.000Z")),
  asset(A3, P2, receipt(1, 300, "2026-03-18T07:00:00.000Z")),
  // Soft-deleted assets and malformed receipts are excluded by both projections.
  asset(A4, P1, receipt(3, 999, "2026-03-18T10:00:00.000Z"), "deleted"),
  asset("0b5c1e2a-2000-4000-8000-000000000005", P1, { version: "nope" }),
];

describe("derivePublishDomainOverview", () => {
  it("returns a zero-filled snapshot when nothing is published", () => {
    expect(derivePublishDomainOverview([], PROJECTS, NOW)).toEqual({
      counts: { total_published: 0, total_bytes: 0 },
      by_version: [],
      by_project: [],
      recent_publishes: [],
      newest_published_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = derivePublishDomainOverview(ASSETS, PROJECTS, NOW);
    const stats = derivePublishStats(ASSETS, NOW);
    const feed = derivePublishFeed(ASSETS, PROJECTS, NOW, {
      limit: DEFAULT_PUBLISH_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_published: stats.total_published,
      total_bytes: stats.total_bytes,
    });
    expect(overview.counts.total_published).toBe(3);
    expect(overview.counts.total_bytes).toBe(600);
    expect(overview.by_version).toEqual(stats.by_version);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_publishes).toEqual(feed.items);
    expect(overview.newest_published_at).toBe(stats.newest_published_at);
    expect(overview.newest_published_at).toBe("2026-03-18T09:00:00.000Z");
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (published_at, asset_id) tie-break.
    expect(overview.recent_publishes?.map((item) => item.asset_id)).toEqual([A2, A1, A3]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = derivePublishDomainOverview(ASSETS, PROJECTS, NOW);
    const limited = derivePublishDomainOverview(ASSETS, PROJECTS, NOW, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_version).toEqual(whole.by_version);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_published_at).toBe(whole.newest_published_at);
    expect(limited.recent_publishes).toEqual(whole.recent_publishes?.slice(0, 1));
  });

  it("scopes counts, breakdowns and recent publications to one project", () => {
    const overview = derivePublishDomainOverview(ASSETS, PROJECTS, NOW, { projectId: P2 });

    expect(overview.counts).toEqual({ total_published: 2, total_bytes: 500 });
    expect(overview.recent_publishes?.every((item) => item.project_id === P2)).toBe(true);
    expect(overview.recent_publishes?.map((item) => item.asset_id)).toEqual([A2, A3]);
    expect(overview.newest_published_at).toBe("2026-03-18T09:00:00.000Z");

    // An unknown scope yields a zero-filled snapshot, never an error. Fetch-layer
    // validation is what turns an unknown project into a normalized 404.
    const empty = derivePublishDomainOverview(ASSETS, PROJECTS, NOW, { projectId: UNKNOWN });
    expect(empty.counts).toEqual({ total_published: 0, total_bytes: 0 });
    expect(empty.by_version).toEqual([]);
    expect(empty.by_project).toEqual([]);
    expect(empty.recent_publishes).toEqual([]);
    expect(empty.newest_published_at).toBeNull();
  });
});

describe("validatePublishDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validatePublishDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validatePublishDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validatePublishDomainOverviewArgs({ projectId: "not-a-uuid" });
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
    expect(() => validatePublishDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("publishDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(publishDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(publishDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});

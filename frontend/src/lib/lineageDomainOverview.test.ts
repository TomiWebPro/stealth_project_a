import { describe, expect, it } from "vitest";

import {
  DEFAULT_LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveLineageDomainOverview,
  lineageDomainOverviewQueryParams,
  validateLineageDomainOverviewArgs,
} from "./lineageDomainOverview";
import { deriveLineageFeed } from "./lineageFeed";
import { deriveLineageStats, type AssetRelationshipRecord } from "./lineageStats";
import type { Asset, AssetStatus, Project, RelationshipType } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const A1 = "0b5c1e2a-2000-4000-8000-000000000001";
const A2 = "0b5c1e2a-2000-4000-8000-000000000002";
const A3 = "0b5c1e2a-2000-4000-8000-000000000003";
const CREATOR = "0b5c1e2a-0000-4000-8000-0000000000aa";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: CREATOR, created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: CREATOR, created_at: NOW, updated_at: NOW },
];

function asset(id: string, projectId: string, status: AssetStatus = "ready"): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `asset-${id}`,
    status,
    creator_id: CREATOR,
    version: 1,
    tags: [],
    storage: { key: `assets/${id}.png`, size_bytes: 1024, content_type: "image/png" },
    created_at: "2026-03-18T08:00:00.000Z",
    updated_at: "2026-03-18T08:00:00.000Z",
  };
}

function rel(
  id: string,
  from: string,
  to: string,
  type: RelationshipType,
  createdAt: string,
): AssetRelationshipRecord {
  return { id, from_asset_id: from, to_asset_id: to, type, created_at: createdAt };
}

const ASSETS: readonly Asset[] = [asset(A1, P1), asset(A2, P2), asset(A3, P2)];

const RELATIONSHIPS: readonly AssetRelationshipRecord[] = [
  rel("0b5c1e2a-5000-4000-8000-000000000003", A1, A2, "derived_from", "2026-03-18T08:00:00.000Z"),
  rel("0b5c1e2a-5000-4000-8000-000000000001", A2, A1, "derived_from", "2026-03-18T07:00:00.000Z"),
  rel("0b5c1e2a-5000-4000-8000-000000000002", A3, A2, "uses_input", "2026-03-18T09:00:00.000Z"),
];

describe("deriveLineageDomainOverview", () => {
  it("returns a zero-filled snapshot when there are no relationships", () => {
    const overview = deriveLineageDomainOverview([], ASSETS, PROJECTS, NOW);

    expect(overview.counts).toEqual({ total_relationships: 0, total_linked_assets: 0 });
    expect(overview.by_type).toEqual(deriveLineageStats([], ASSETS, NOW).by_type);
    expect(overview.by_project).toEqual([]);
    expect(overview.recent_relationships).toEqual([]);
    expect(overview.newest_relationship_at).toBeNull();
    expect(overview.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveLineageDomainOverview(RELATIONSHIPS, ASSETS, PROJECTS, NOW);
    const stats = deriveLineageStats(RELATIONSHIPS, ASSETS, NOW);
    const feed = deriveLineageFeed(RELATIONSHIPS, ASSETS, PROJECTS, NOW, {
      limit: DEFAULT_LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_relationships: stats.total_relationships,
      total_linked_assets: stats.total_linked_assets,
    });
    expect(overview.by_type).toEqual(stats.by_type);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_relationships).toEqual(feed.items);
    expect(overview.newest_relationship_at).toBe(stats.newest_relationship_at);
    expect(overview.generated_at).toBe(NOW);
    expect(overview.counts.total_relationships).toBe(3);
    // 09:00 relationship is newest; it is also the first recent row.
    expect(overview.newest_relationship_at).toBe("2026-03-18T09:00:00.000Z");
    expect(overview.recent_relationships?.[0]?.id).toBe(
      "0b5c1e2a-5000-4000-8000-000000000002",
    );
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveLineageDomainOverview(RELATIONSHIPS, ASSETS, PROJECTS, NOW);
    const limited = deriveLineageDomainOverview(RELATIONSHIPS, ASSETS, PROJECTS, NOW, {
      recentLimit: 1,
    });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_type).toEqual(whole.by_type);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_relationship_at).toBe(whole.newest_relationship_at);
    expect(limited.recent_relationships).toEqual(whole.recent_relationships?.slice(0, 1));
  });

  it("scopes the whole snapshot by project and zero-fills empty scopes", () => {
    const scoped = deriveLineageDomainOverview(RELATIONSHIPS, ASSETS, PROJECTS, NOW, {
      projectId: P2,
    });
    const stats = deriveLineageStats(RELATIONSHIPS, ASSETS, NOW, { projectId: P2 });

    expect(scoped.counts).toEqual({
      total_relationships: stats.total_relationships,
      total_linked_assets: stats.total_linked_assets,
    });
    expect(scoped.by_type).toEqual(stats.by_type);
    expect(scoped.by_project).toEqual(stats.by_project);
    // A2→A1 and A3→A2 both originate in P2.
    expect(scoped.recent_relationships).toHaveLength(2);
    expect(scoped.recent_relationships?.every((item) => item.project_id === P2)).toBe(true);

    const empty = deriveLineageDomainOverview(RELATIONSHIPS, ASSETS, PROJECTS, NOW, {
      projectId: P1,
    });
    // The single P1 relationship (A1→A2) still counts as one link.
    expect(empty.counts.total_relationships).toBe(1);
    expect(empty.recent_relationships).toHaveLength(1);
  });

  it("excludes links from soft-deleted source assets", () => {
    const withDeleted = [...ASSETS.slice(0, 2), asset(A3, P2, "deleted")];
    const overview = deriveLineageDomainOverview(RELATIONSHIPS, withDeleted, PROJECTS, NOW);

    // Only the two links whose sources (A1, A2) are live remain.
    expect(overview.counts.total_relationships).toBe(2);
    expect(overview.recent_relationships).toHaveLength(2);
  });
});

describe("validateLineageDomainOverviewArgs", () => {
  it("accepts absent options and valid scope/page bounds", () => {
    expect(() => validateLineageDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateLineageDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("shares the canonical 422 envelope for a malformed project id", () => {
    try {
      validateLineageDomainOverviewArgs({ projectId: "not-a-uuid" });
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
        validateLineageDomainOverviewArgs({ recentLimit });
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

describe("lineageDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(lineageDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(lineageDomainOverviewQueryParams({ projectId: P2, recentLimit: 2 })).toEqual({
      project_id: P2,
      recent_limit: 2,
    });
  });
});

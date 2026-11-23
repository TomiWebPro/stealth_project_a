import { describe, expect, it } from "vitest";

import {
  DEFAULT_SEARCH_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveSearchDomainOverview,
  searchDomainOverviewQueryParams,
  validateSearchDomainOverviewArgs,
} from "./searchDomainOverview";
import { deriveSearchFeed } from "./searchFeed";
import { deriveSearchStats } from "./searchStats";
import type { Asset, Conversation, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "00000000-0000-4000-8000-0000000000ff";
const U1 = "0b5c1e2a-2000-4000-8000-000000000001";

function project(id: string, updatedAt: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-3000-4000-8000-000000000001",
    name: `project-${id}`,
    created_by: U1,
    created_at: updatedAt,
    updated_at: updatedAt,
  };
}

function asset(
  id: string,
  projectId: string,
  updatedAt: string,
  status?: Asset["status"],
): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `asset-${id}`,
    creator_id: U1,
    storage: { key: `Output/${id}.png`, size_bytes: 12, content_type: "image/png" },
    ...(status ? { status } : {}),
    created_at: updatedAt,
    updated_at: updatedAt,
  };
}

function conversation(id: string, projectId: string, updatedAt: string): Conversation {
  return {
    id,
    project_id: projectId,
    title: `conversation-${id}`,
    created_by: U1,
    created_at: updatedAt,
    updated_at: updatedAt,
  };
}

const projects = [project(P1, "2026-03-18T08:00:00.000Z"), project(P2, "2026-03-18T09:00:00.000Z")];
const assets = [
  asset("a1", P1, "2026-03-18T07:00:00.000Z"),
  asset("a2", P1, "2026-03-18T06:00:00.000Z", "deleted"),
  asset("a3", P2, "2026-03-18T07:30:00.000Z"),
];
const conversations = [conversation("c1", P1, "2026-03-18T09:15:00.000Z")];

describe("deriveSearchDomainOverview", () => {
  it("returns a zero-filled snapshot when the document stores are empty", () => {
    expect(deriveSearchDomainOverview([], [], [], NOW)).toEqual({
      counts: { total_documents: 0 },
      by_kind: [
        { kind: "project", count: 0 },
        { kind: "asset", count: 0 },
        { kind: "conversation", count: 0 },
      ],
      recent_documents: [],
      newest_document_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveSearchDomainOverview(projects, assets, conversations, NOW);
    const stats = deriveSearchStats(projects, assets, conversations, NOW);
    const feed = deriveSearchFeed(projects, assets, conversations, NOW, {
      limit: DEFAULT_SEARCH_DOMAIN_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({ total_documents: stats.total_documents });
    expect(overview.counts).toEqual({ total_documents: 5 });
    expect(overview.by_kind).toEqual(stats.by_kind);
    expect(overview.recent_documents).toEqual(feed.items);
    expect((overview.recent_documents ?? []).length).toBeGreaterThan(0);
    expect(overview.newest_document_at).toBe(stats.newest_document_at);
    expect(overview.newest_document_at).toBe("2026-03-18T09:15:00.000Z");
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (updated_at, kind, id) tie-break; the deleted asset
    // is excluded exactly as in /search, /search/stats and /search/feed.
    expect(overview.recent_documents?.map((item) => item.id)).toEqual([
      "c1",
      P2,
      P1,
      "a3",
      "a1",
    ]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveSearchDomainOverview(projects, assets, conversations, NOW);
    const limited = deriveSearchDomainOverview(projects, assets, conversations, NOW, {
      recentLimit: 1,
    });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_kind).toEqual(whole.by_kind);
    expect(limited.newest_document_at).toBe(whole.newest_document_at);
    expect(limited.recent_documents).toEqual(whole.recent_documents?.slice(0, 1));
    expect(limited.recent_documents?.map((item) => item.id)).toEqual(["c1"]);
  });

  it("scopes counts, breakdowns and recent documents to one project", () => {
    const overview = deriveSearchDomainOverview(projects, assets, conversations, NOW, {
      projectId: P1,
    });

    expect(overview.counts).toEqual({ total_documents: 3 });
    expect(overview.by_kind).toEqual([
      { kind: "project", count: 1 },
      { kind: "asset", count: 1 },
      { kind: "conversation", count: 1 },
    ]);
    expect(overview.recent_documents?.every((item) => item.project_id === P1)).toBe(true);
    expect(overview.recent_documents?.map((item) => item.id)).toEqual(["c1", P1, "a1"]);
    expect(overview.newest_document_at).toBe("2026-03-18T09:15:00.000Z");

    // An unknown scope yields a zero-filled snapshot, never an error. Fetch-layer
    // validation is what turns an unknown project into a normalized 404.
    const empty = deriveSearchDomainOverview(projects, assets, conversations, NOW, {
      projectId: UNKNOWN,
    });
    expect(empty.counts).toEqual({ total_documents: 0 });
    expect(empty.recent_documents).toEqual([]);
    expect(empty.newest_document_at).toBeNull();
  });
});

describe("validateSearchDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateSearchDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateSearchDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateSearchDomainOverviewArgs({ projectId: "not-a-uuid" });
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
    expect(() => validateSearchDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("searchDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(searchDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(searchDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});

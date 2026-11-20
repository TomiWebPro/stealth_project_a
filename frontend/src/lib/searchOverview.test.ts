import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { Asset, Conversation, Project, SearchResultKind } from "./types";
import {
  DEFAULT_SEARCH_OVERVIEW_RECENT_LIMIT,
  deriveSearchOverview,
  searchOverviewQueryParams,
  validateSearchOverviewArgs,
} from "./searchOverview";

const NOW = "2026-11-20T12:00:00Z";
const PROJECT_A = "0b5c1e2a-1000-4000-8000-000000000001";
const PROJECT_B = "0b5c1e2a-1000-4000-8000-000000000002";
const ASSET_A = "0b5c1e2a-4000-4000-8000-000000000001";
const ASSET_B = "0b5c1e2a-4000-4000-8000-000000000002";
const ASSET_DELETED = "0b5c1e2a-4000-4000-8000-000000000003";
const CONVO_A = "0b5c1e2a-5000-4000-8000-000000000001";

function project(id: string, name: string, updated_at: string, description?: string): Project {
  return {
    id,
    org_id: "org-1",
    name,
    description,
    created_by: "user-1",
    created_at: updated_at,
    updated_at,
  };
}

function asset(
  id: string,
  project_id: string,
  name: string,
  updated_at: string,
  status: Asset["status"] = "ready",
): Asset {
  return {
    id,
    project_id,
    type: "image",
    name,
    status,
    creator_id: "user-1",
    storage: { key: "Output/x.png", size_bytes: 10, content_type: "image/png" },
    created_at: updated_at,
    updated_at,
  };
}

function conversation(id: string, project_id: string, title: string, updated_at: string): Conversation {
  return {
    id,
    project_id,
    title,
    created_by: "user-1",
    created_at: updated_at,
    updated_at,
  };
}

const seeds = {
  projects: [
    project(PROJECT_A, "Project A", "2026-01-01T00:00:00Z", "First project"),
    project(PROJECT_B, "Project B", "2026-01-05T00:00:00Z"),
  ],
  assets: [
    asset(ASSET_A, PROJECT_A, "Asset A", "2026-01-02T00:00:00Z"),
    asset(ASSET_B, PROJECT_B, "Asset B", "2026-01-06T00:00:00Z"),
    asset(ASSET_DELETED, PROJECT_A, "Deleted", "2026-01-07T00:00:00Z", "deleted"),
  ],
  conversations: [conversation(CONVO_A, PROJECT_A, "Chat A", "2026-01-04T00:00:00Z")],
  now: NOW,
};

describe("deriveSearchOverview", () => {
  it("projects a project document with joined name, counts and a newest-first sibling page", () => {
    const overview = deriveSearchOverview("project", PROJECT_A, seeds);
    expect(overview).toMatchObject({
      kind: "project",
      id: PROJECT_A,
      title: "Project A",
      subtitle: "First project",
      project_id: PROJECT_A,
      project_name: "Project A",
      updated_at: "2026-01-01T00:00:00Z",
      generated_at: NOW,
    });
    // Project A scope: project + one live asset + one conversation (deleted excluded).
    expect(overview.counts).toEqual({
      project_documents: 3,
      workspace_documents: 5,
      by_kind: [
        { kind: "project", count: 1 },
        { kind: "asset", count: 1 },
        { kind: "conversation", count: 1 },
      ],
    });
    expect((overview.recent_documents ?? []).map((item) => item.id)).toEqual([
      CONVO_A,
      ASSET_A,
      PROJECT_A,
    ]);
  });

  it("projects an asset document with its type subtitle and project context", () => {
    const overview = deriveSearchOverview("asset", ASSET_B, seeds);
    expect(overview).toMatchObject({
      kind: "asset",
      id: ASSET_B,
      title: "Asset B",
      subtitle: "image",
      project_id: PROJECT_B,
      project_name: "Project B",
      updated_at: "2026-01-06T00:00:00Z",
    });
    expect(overview.counts.project_documents).toBe(2);
    expect(overview.counts.workspace_documents).toBe(5);
  });

  it("projects a conversation document with a null subtitle", () => {
    const overview = deriveSearchOverview("conversation", CONVO_A, seeds);
    expect(overview).toMatchObject({
      kind: "conversation",
      id: CONVO_A,
      title: "Chat A",
      subtitle: null,
      project_id: PROJECT_A,
      project_name: "Project A",
    });
  });

  it("keeps counts whole while bounding only the sibling page", () => {
    const overview = deriveSearchOverview("project", PROJECT_A, seeds, { recentLimit: 1 });
    expect(overview.counts.project_documents).toBe(3);
    expect(overview.counts.workspace_documents).toBe(5);
    expect(overview.recent_documents).toHaveLength(1);
    expect(overview.recent_documents?.[0]?.id).toBe(CONVO_A);
  });

  it("uses the canonical default page size when none is supplied", () => {
    const overview = deriveSearchOverview("project", PROJECT_B, seeds);
    expect(overview.recent_documents?.length).toBeLessThanOrEqual(
      DEFAULT_SEARCH_OVERVIEW_RECENT_LIMIT,
    );
  });

  it("throws a 404 for an unknown document", () => {
    try {
      deriveSearchOverview("asset", "0b5c1e2a-4000-4000-8000-999999999999", seeds);
      expect.unreachable("expected a 404");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({ status: 404, code: "search_document_not_found" });
    }
  });

  it("excludes soft-deleted assets so a deleted asset resolves to a 404", () => {
    expect(() => deriveSearchOverview("asset", ASSET_DELETED, seeds)).toThrowError(
      expect.objectContaining({ status: 404, code: "search_document_not_found" }),
    );
  });

  it("scopes an orphan document to its own (unknown) project with a workspace total", () => {
    const orphan = asset("0b5c1e2a-4000-4000-8000-000000000009", "missing-project", "Orphan", NOW);
    const withOrphan = { ...seeds, assets: [...seeds.assets, orphan] };
    const overview = deriveSearchOverview("asset", orphan.id, withOrphan);
    expect(overview.counts.project_documents).toBe(1);
    expect(overview.counts.workspace_documents).toBe(6);
    expect((overview.recent_documents ?? []).map((item) => item.id)).toEqual([orphan.id]);
    expect(overview.project_name).toBe("Unknown project");
  });
});

describe("validateSearchOverviewArgs", () => {
  it("accepts a canonical kind, a well-formed id and a valid page bound", () => {
    expect(() =>
      validateSearchOverviewArgs("asset", ASSET_A, { recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects an unknown kind with a 422", () => {
    try {
      validateSearchOverviewArgs("mystery" as SearchResultKind, ASSET_A);
      expect.unreachable("expected a 422");
    } catch (cause) {
      expect(cause).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "kind" }],
      });
    }
  });

  it("rejects a malformed id with a 422", () => {
    expect(() => validateSearchOverviewArgs("asset", "not-a-uuid")).toThrowError(ApiError);
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent_limit (%s) with a 422", (recentLimit) => {
    expect(() => validateSearchOverviewArgs("asset", ASSET_A, { recentLimit })).toThrowError(
      ApiError,
    );
  });
});

describe("searchOverviewQueryParams", () => {
  it("maps the page bound to the wire query string", () => {
    expect(searchOverviewQueryParams({ recentLimit: 3 })).toEqual({ recent_limit: 3 });
    expect(searchOverviewQueryParams()).toEqual({ recent_limit: undefined });
  });
});

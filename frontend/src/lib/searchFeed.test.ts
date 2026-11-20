import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { Asset, Conversation, Project } from "./types";
import {
  deriveSearchFeed,
  searchFeedQueryParams,
  validateSearchFeedArgs,
} from "./searchFeed";

const NOW = "2026-11-20T12:00:00Z";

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

const projects: Project[] = [
  project("project-a", "Project A", "2026-01-01T00:00:00Z", "First project"),
  project("project-b", "Project B", "2026-01-05T00:00:00Z"),
];
const assets: Asset[] = [
  asset("asset-a", "project-a", "Asset A", "2026-01-02T00:00:00Z"),
  asset("asset-deleted", "project-a", "Deleted", "2026-01-06T00:00:00Z", "deleted"),
  asset("asset-b", "project-missing", "Orphan Asset", "2026-01-03T00:00:00Z"),
];
const conversations: Conversation[] = [
  conversation("convo-a", "project-a", "Chat A", "2026-01-04T00:00:00Z"),
];

describe("deriveSearchFeed", () => {
  it("projects documents newest-first with joined project names and subtitles", () => {
    const feed = deriveSearchFeed(projects, assets, conversations, NOW);
    expect(feed.total).toBe(5);
    expect((feed.items ?? []).map((item) => item.id)).toEqual([
      "project-b",
      "convo-a",
      "asset-b",
      "asset-a",
      "project-a",
    ]);
    expect(feed.items?.[0]).toMatchObject({
      kind: "project",
      id: "project-b",
      title: "Project B",
      project_id: "project-b",
      project_name: "Project B",
      updated_at: "2026-01-05T00:00:00Z",
    });
    expect(feed.items?.find((item) => item.id === "asset-b")).toMatchObject({
      kind: "asset",
      project_name: "Unknown project",
      subtitle: "image",
    });
    expect(feed.items?.find((item) => item.id === "convo-a")).toMatchObject({
      kind: "conversation",
      subtitle: null,
      project_name: "Project A",
    });
    expect(feed.generated_at).toBe(NOW);
  });

  it("excludes soft-deleted assets", () => {
    const feed = deriveSearchFeed(projects, assets, conversations, NOW);
    expect(feed.items?.some((item) => item.id === "asset-deleted")).toBe(false);
  });

  it("breaks equal-timestamp ties by descending kind then descending id", () => {
    const stamp = "2026-02-01T00:00:00Z";
    const tied = [
      project("same", "Project", stamp),
      asset("same", "project-a", "Asset", stamp),
      conversation("same", "project-a", "Chat", stamp),
    ];
    const feed = deriveSearchFeed([tied[0] as Project], [tied[1] as Asset], [tied[2] as Conversation], NOW);
    expect((feed.items ?? []).map((item) => item.kind)).toEqual([
      "conversation",
      "asset",
      "project",
    ]);
  });

  it("filters by kind and project independently", () => {
    expect(deriveSearchFeed(projects, assets, conversations, NOW, { kind: "asset" }).total).toBe(2);
    expect(deriveSearchFeed(projects, assets, conversations, NOW, { kind: "project" }).total).toBe(2);
    expect(deriveSearchFeed(projects, assets, conversations, NOW, { kind: "conversation" }).total).toBe(1);
    expect(deriveSearchFeed(projects, assets, conversations, NOW, { projectId: "project-a" }).total).toBe(3);
    const both = deriveSearchFeed(projects, assets, conversations, NOW, {
      projectId: "project-a",
      kind: "asset",
    });
    expect(both.total).toBe(1);
    expect(both.items?.[0]?.id).toBe("asset-a");
    expect(
      deriveSearchFeed(projects, assets, conversations, NOW, {
        projectId: "project-b",
        kind: "asset",
      }).total,
    ).toBe(0);
  });

  it("counts the project itself as the only project document when scoped", () => {
    const feed = deriveSearchFeed(projects, assets, conversations, NOW, { projectId: "project-a" });
    expect(feed.items?.filter((item) => item.kind === "project").map((item) => item.id)).toEqual([
      "project-a",
    ]);
    expect(feed.total).toBe(3);
  });

  it("bounds the page with a whole-scope total counted before paging", () => {
    const feed = deriveSearchFeed(projects, assets, conversations, NOW, { limit: 2 });
    expect(feed.total).toBe(5);
    expect(feed.items ?? []).toHaveLength(2);
  });

  it("returns an empty feed for an empty scope", () => {
    expect(deriveSearchFeed([], [], [], NOW)).toEqual({ items: [], total: 0, generated_at: NOW });
  });
});

describe("validateSearchFeedArgs", () => {
  it("accepts empty options and well-formed filters and limits", () => {
    expect(() => validateSearchFeedArgs()).not.toThrow();
    expect(() =>
      validateSearchFeedArgs({
        projectId: "0b5c1e2a-1000-4000-8000-000000000001",
        kind: "asset",
        limit: 200,
      }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with a 422", () => {
    expect(() => validateSearchFeedArgs({ projectId: "not-a-uuid" })).toThrowError(ApiError);
    try {
      validateSearchFeedArgs({ projectId: "not-a-uuid" });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("rejects an unknown kind with a 422", () => {
    expect(() => validateSearchFeedArgs({ kind: "mystery" as never })).toThrowError(ApiError);
  });

  it.each([0, 201, -1, 1.5])("rejects an out-of-range limit (%s) with a 422", (limit) => {
    expect(() => validateSearchFeedArgs({ limit })).toThrowError(ApiError);
  });
});

describe("searchFeedQueryParams", () => {
  it("maps options to the wire query string", () => {
    expect(
      searchFeedQueryParams({
        projectId: "project-1",
        kind: "conversation",
        limit: 5,
      }),
    ).toEqual({ project_id: "project-1", kind: "conversation", limit: 5 });
    expect(searchFeedQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      limit: undefined,
    });
  });
});

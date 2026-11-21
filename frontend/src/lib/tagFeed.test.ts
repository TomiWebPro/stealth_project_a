import { describe, expect, it } from "vitest";

import {
  deriveTagFeed,
  tagFeedQueryParams,
  validateTagFeedArgs,
} from "./tagFeed";
import type { Asset, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";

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

describe("deriveTagFeed", () => {
  it("returns an empty feed when no live asset has a tag", () => {
    expect(deriveTagFeed({ assets: [], projects: PROJECTS, now: NOW })).toEqual({
      items: [],
      total: 0,
      generated_at: NOW,
    });
  });

  it("orders newest-first with a case-insensitive tag tie-break and counts distinct assets/projects", () => {
    const feed = deriveTagFeed(seeds);
    expect(feed.generated_at).toBe(NOW);
    expect(feed.total).toBe(4);
    // Alpha and gamma both have a newest asset at 09:00 -> casefold asc puts
    // Alpha first; then Shared (08:00) and beta (07:00) by descending recency.
    expect((feed.items ?? []).map((item) => item.tag)).toEqual(["Alpha", "gamma", "Shared", "beta"]);
    expect((feed.items ?? [])[0]).toMatchObject({
      tag: "Alpha",
      asset_count: 2,
      project_count: 2,
      newest_asset_at: "2026-03-18T09:00:00.000Z",
    });
    // A repeated tag on one asset counts once, and the deleted asset's tag is excluded.
    expect((feed.items ?? []).find((item) => item.tag === "Shared")).toMatchObject({
      asset_count: 2,
      project_count: 1,
    });
    expect((feed.items ?? []).some((item) => item.tag === "deleted-tag")).toBe(false);
  });

  it("is deterministic regardless of input order", () => {
    expect(deriveTagFeed({ ...seeds, assets: [...ASSETS].reverse() })).toEqual(deriveTagFeed(seeds));
  });

  it("scopes to one project and counts the whole feed before the limit page", () => {
    const scoped = deriveTagFeed(seeds, { projectId: P2 });
    expect(scoped.total).toBe(2);
    expect((scoped.items ?? []).map((item) => item.tag)).toEqual(["Alpha", "gamma"]);

    // A known project whose assets carry no tags yields an empty feed (not an error).
    const untagged = deriveTagFeed({
      assets: [asset("0b5c1e2a-2000-4000-8000-000000000009", P1, NOW, [])],
      projects: PROJECTS,
      now: NOW,
    }, { projectId: P1 });
    expect(untagged).toEqual({ items: [], total: 0, generated_at: NOW });

    const paged = deriveTagFeed(seeds, { limit: 2 });
    expect(paged.total).toBe(4);
    expect((paged.items ?? []).map((item) => item.tag)).toEqual(["Alpha", "gamma"]);
  });

  it("throws a normalized 404 for a well-formed but unknown project scope", () => {
    try {
      deriveTagFeed(seeds, { projectId: "00000000-0000-4000-8000-000000000000" });
      throw new Error("expected a 404");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });
});

describe("tag feed query helpers", () => {
  it("mirrors router validation for a malformed project id or limit", () => {
    expect(() => validateTagFeedArgs()).not.toThrow();
    expect(() => validateTagFeedArgs({ projectId: P1, limit: 10 })).not.toThrow();
    for (const bad of [
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 201 },
      { limit: 1.5 },
    ]) {
      try {
        validateTagFeedArgs(bad);
        throw new Error("expected validation to fail");
      } catch (cause) {
        expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      }
    }
  });

  it("maps the scope and page onto the live query string", () => {
    expect(tagFeedQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(tagFeedQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });
});

import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { JOBS, PROJECTS, REFERENCE_NOW } from "./mock/data";
import {
  deriveOperationJobFeed,
  operationJobFeedQueryParams,
  validateOperationJobFeedArgs,
} from "./operationJobFeed";

const MOONSHOT = "0b5c1e2a-1000-4000-8000-000000000005";
const BRAND = "0b5c1e2a-1000-4000-8000-000000000001";

describe("operationJobFeed derivation", () => {
  it("derives a populated, newest-first feed for one operation only", () => {
    const feed = deriveOperationJobFeed("lora-train", JOBS, PROJECTS, REFERENCE_NOW);

    expect(feed.operation_id).toBe("lora-train");
    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect(feed.total).toBe(3);
    expect(feed.items).toHaveLength(3);
    expect(feed.items?.every((item) => item.operation_id === "lora-train")).toBe(true);
    expect(feed.items?.every((item) => item.project_id === MOONSHOT)).toBe(true);
    // Same canonical JobFeedItem projection as /jobs/feed: joined project name.
    expect(feed.items?.[0]?.project_name).toBe(
      PROJECTS.find((project) => project.id === MOONSHOT)?.name,
    );
    const times = feed.items?.map((item) => item.created_at) ?? [];
    expect([...times].sort().reverse()).toEqual(times);
  });

  it("narrows the feed by project and status without losing canonical fields", () => {
    const scoped = deriveOperationJobFeed("lora-train", JOBS, PROJECTS, REFERENCE_NOW, {
      projectId: MOONSHOT,
    });
    expect(scoped.total).toBe(3);

    const brand = deriveOperationJobFeed("lora-train", JOBS, PROJECTS, REFERENCE_NOW, {
      projectId: BRAND,
    });
    expect(brand.total).toBe(0);
    expect(brand.items).toEqual([]);

    const failed = deriveOperationJobFeed("lora-train", JOBS, PROJECTS, REFERENCE_NOW, {
      status: "failed",
    });
    expect(failed.total).toBe(1);
    expect(failed.items?.[0]?.status).toBe("failed");
    expect(failed.items?.[0]?.job_id).toBe("0b5c1e2a-3000-4000-8000-000000000016");
  });

  it("bounds the page with limit but keeps the whole-scope total", () => {
    const feed = deriveOperationJobFeed("lora-train", JOBS, PROJECTS, REFERENCE_NOW, {
      limit: 2,
    });
    expect(feed.total).toBe(3);
    expect(feed.items).toHaveLength(2);
  });

  it("yields an empty feed for an operation with no jobs or an empty scope", () => {
    const noJobs = deriveOperationJobFeed("flf2v", JOBS, PROJECTS, REFERENCE_NOW);
    expect(noJobs).toEqual({
      operation_id: "flf2v",
      items: [],
      total: 0,
      generated_at: REFERENCE_NOW,
    });
    const emptyScope = deriveOperationJobFeed("lora-train", JOBS, PROJECTS, REFERENCE_NOW, {
      projectId: BRAND,
      status: "succeeded",
    });
    expect(emptyScope.total).toBe(0);
  });

  it("falls back to a stable project name for a missing project", () => {
    const orphan = {
      ...JOBS[0]!,
      id: "0b5c1e2a-3000-4000-8000-000000000099",
      operation_id: "text-to-image",
      project_id: "0b5c1e2a-1000-4000-8000-000000000099",
    };
    const feed = deriveOperationJobFeed("text-to-image", [orphan], [], REFERENCE_NOW);
    expect(feed.items?.[0]?.project_name).toBe("Unknown project");
  });
});

describe("operationJobFeed validation and query params", () => {
  it("mirrors the router's 422 envelope for bad scopes and limits", () => {
    expect(() => validateOperationJobFeedArgs({ projectId: "not-a-uuid" })).toThrow(ApiError);
    expect(() => validateOperationJobFeedArgs({ status: "bogus" as never })).toThrow(ApiError);
    expect(() => validateOperationJobFeedArgs({ limit: 0 })).toThrow(ApiError);
    expect(() => validateOperationJobFeedArgs({ limit: 201 })).toThrow(ApiError);
    try {
      validateOperationJobFeedArgs({ projectId: "not-a-uuid" });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
    expect(() => validateOperationJobFeedArgs({ projectId: MOONSHOT, limit: 10 })).not.toThrow();
  });

  it("serializes only the provided query params", () => {
    expect(operationJobFeedQueryParams()).toEqual({
      project_id: undefined,
      status: undefined,
      limit: undefined,
    });
    expect(
      operationJobFeedQueryParams({ projectId: MOONSHOT, status: "running", limit: 5 }),
    ).toEqual({ project_id: MOONSHOT, status: "running", limit: 5 });
  });
});

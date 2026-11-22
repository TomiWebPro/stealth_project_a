import { describe, expect, it } from "vitest";

import { deriveUploadFeed } from "./uploadFeed";
import type { UploadFeedRecord } from "./uploadFeed";
import { deriveUploadStats } from "./uploadStats";
import {
  DEFAULT_UPLOAD_OVERVIEW_RECENT_LIMIT,
  deriveUploadDomainOverview,
  uploadDomainOverviewQueryParams,
  validateUploadDomainOverviewArgs,
} from "./uploadDomainOverview";
import type { Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "0b5c1e2a-1000-4000-8000-0000000000ff";
const CREATOR = "0b5c1e2a-0000-4000-8000-0000000000aa";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: CREATOR, created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: CREATOR, created_at: NOW, updated_at: NOW },
];

function upload(
  id: string,
  projectId: string,
  status: "pending" | "complete",
  sizeBytes: number,
  createdAt: string,
): UploadFeedRecord {
  return {
    upload_id: id,
    project_id: projectId,
    status,
    size_bytes: sizeBytes,
    created_at: createdAt,
    filename: `${id}.png`,
    content_type: "image/png",
    declared_size: sizeBytes,
    expires_at: "2026-03-19T10:30:00.000Z",
  };
}

const UPLOADS: readonly UploadFeedRecord[] = [
  upload("0b5c1e2a-5000-4000-8000-000000000001", P1, "complete", 100, "2026-03-18T08:00:00.000Z"),
  upload("0b5c1e2a-5000-4000-8000-000000000002", P1, "pending", 50, "2026-03-18T09:00:00.000Z"),
  upload("0b5c1e2a-5000-4000-8000-000000000003", P2, "complete", 200, "2026-03-18T07:00:00.000Z"),
  upload("0b5c1e2a-5000-4000-8000-000000000004", P2, "complete", 75, "2026-03-18T07:00:00.000Z"),
];

describe("deriveUploadDomainOverview", () => {
  it("returns a zero-filled snapshot when there are no tickets", () => {
    expect(deriveUploadDomainOverview([], PROJECTS, NOW)).toEqual({
      counts: { total_tickets: 0, pending: 0, completed: 0, bytes_uploaded: 0 },
      by_status: [
        { status: "pending", count: 0 },
        { status: "complete", count: 0 },
      ],
      by_project: [],
      recent_uploads: [],
      newest_upload_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveUploadDomainOverview(UPLOADS, PROJECTS, NOW);
    const stats = deriveUploadStats(UPLOADS, NOW);
    const feed = deriveUploadFeed(UPLOADS, PROJECTS, NOW, {
      limit: DEFAULT_UPLOAD_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_tickets: stats.total_tickets,
      pending: stats.pending,
      completed: stats.completed,
      bytes_uploaded: stats.bytes_uploaded,
    });
    expect(overview.counts).toEqual({ total_tickets: 4, pending: 1, completed: 3, bytes_uploaded: 375 });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_uploads).toEqual(feed.items);
    expect(overview.newest_upload_at).toBe(stats.newest_upload_at);
    expect(overview.newest_upload_at).toBe("2026-03-18T09:00:00.000Z");
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (created_at, upload_id) tie-break.
    expect(overview.recent_uploads?.map((item) => item.upload_id)).toEqual([
      "0b5c1e2a-5000-4000-8000-000000000002",
      "0b5c1e2a-5000-4000-8000-000000000001",
      "0b5c1e2a-5000-4000-8000-000000000004",
      "0b5c1e2a-5000-4000-8000-000000000003",
    ]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveUploadDomainOverview(UPLOADS, PROJECTS, NOW);
    const limited = deriveUploadDomainOverview(UPLOADS, PROJECTS, NOW, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_upload_at).toBe(whole.newest_upload_at);
    expect(limited.recent_uploads).toEqual(whole.recent_uploads?.slice(0, 1));
  });

  it("scopes counts, breakdowns and recent tickets to one project", () => {
    const overview = deriveUploadDomainOverview(UPLOADS, PROJECTS, NOW, { projectId: P2 });

    expect(overview.counts).toEqual({ total_tickets: 2, pending: 0, completed: 2, bytes_uploaded: 275 });
    expect(overview.recent_uploads?.every((item) => item.project_id === P2)).toBe(true);
    expect(overview.newest_upload_at).toBe("2026-03-18T07:00:00.000Z");

    // An unknown scope yields a zero-filled snapshot, never an error. Fetch-layer
    // validation is what turns an unknown project into a normalized 404.
    const empty = deriveUploadDomainOverview(UPLOADS, PROJECTS, NOW, { projectId: UNKNOWN });
    expect(empty.counts).toEqual({ total_tickets: 0, pending: 0, completed: 0, bytes_uploaded: 0 });
    expect(empty.by_project).toEqual([]);
    expect(empty.recent_uploads).toEqual([]);
    expect(empty.newest_upload_at).toBeNull();
  });
});

describe("validateUploadDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateUploadDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateUploadDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateUploadDomainOverviewArgs({ projectId: "not-a-uuid" });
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
    expect(() => validateUploadDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("uploadDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(uploadDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(uploadDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});

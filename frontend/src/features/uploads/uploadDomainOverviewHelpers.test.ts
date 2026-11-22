import { describe, expect, it } from "vitest";
import type { UploadDomainOverview, UploadFeedItem } from "../../lib/types";
import {
  buildUploadDomainOverviewOptions,
  DEFAULT_UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasUploadDomainOverviewData,
  UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMITS,
  uploadDomainOverviewAsFeed,
  uploadDomainOverviewAsStats,
  uploadDomainOverviewEmptyDescription,
  uploadDomainOverviewGeneratedAtLabel,
  uploadDomainOverviewLimitChipLabel,
  uploadDomainOverviewProjectRows,
  uploadDomainOverviewRecentRows,
  uploadDomainOverviewStatRows,
  uploadDomainOverviewStatusRows,
  uploadDomainOverviewSummary,
} from "./uploadDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT = "11111111-1111-4111-8111-111111111111";
const OTHER_PROJECT = "cccccccc-3333-4333-8333-333333333333";
const U1 = "aaaaaaaa-1111-4111-8111-111111111111";
const U2 = "bbbbbbbb-2222-4222-8222-222222222222";

function ticket(id: string, overrides: Partial<UploadFeedItem> = {}): UploadFeedItem {
  return {
    upload_id: id,
    project_id: PROJECT,
    project_name: "Studio Org",
    filename: "shot_hero.exr",
    content_type: "image/x-exr",
    status: "complete",
    declared_size: 2048,
    size_bytes: 1024,
    created_at: "2026-01-01T00:45:00Z",
    expires_at: "2026-01-02T00:45:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<UploadDomainOverview> = {}): UploadDomainOverview {
  return {
    counts: { total_tickets: 12, pending: 4, completed: 8, bytes_uploaded: 8192 },
    by_status: [
      { status: "pending", count: 4 },
      { status: "complete", count: 8 },
    ],
    by_project: [
      { project_id: PROJECT, total: 7, completed: 5, bytes_uploaded: 4096 },
      { project_id: OTHER_PROJECT, total: 5, completed: 3, bytes_uploaded: 4096 },
    ],
    recent_uploads: [
      ticket(U1),
      ticket(U2, {
        project_id: OTHER_PROJECT,
        project_name: "Second Project",
        filename: "plate.mov",
        content_type: "video/quicktime",
        status: "pending",
        declared_size: 512,
        size_bytes: 0,
        created_at: "2026-01-01T00:30:00Z",
        expires_at: "2026-01-02T00:30:00Z",
      }),
    ],
    newest_upload_at: "2026-01-01T00:45:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

const emptyOverview: UploadDomainOverview = {
  counts: { total_tickets: 0, pending: 0, completed: 0, bytes_uploaded: 0 },
  by_status: [],
  by_project: [],
  recent_uploads: [],
  newest_upload_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildUploadDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildUploadDomainOverviewOptions(PROJECT, 25)).toEqual({
      projectId: PROJECT,
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMITS.map(uploadDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the UploadStats view model", () => {
    const stats = uploadDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total_tickets: 12,
      pending: 4,
      completed: 8,
      bytes_uploaded: 8192,
      newest_upload_at: "2026-01-01T00:45:00Z",
      generated_at: "2026-01-01T00:59:30Z",
    });
    expect(stats.by_status).toHaveLength(2);
    expect(stats.by_project).toHaveLength(2);
  });

  it("zero-fills every UploadStats field for a missing snapshot", () => {
    expect(uploadDomainOverviewAsStats(undefined)).toEqual({
      total_tickets: 0,
      pending: 0,
      completed: 0,
      bytes_uploaded: 0,
      by_status: [],
      by_project: [],
      newest_upload_at: null,
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: {
        total_tickets: -4,
        pending: Number.NaN,
        completed: -2,
        bytes_uploaded: Number.POSITIVE_INFINITY,
      },
    });
    const stats = uploadDomainOverviewAsStats(bad);
    expect(stats.total_tickets).toBe(0);
    expect(stats.pending).toBe(0);
    expect(stats.completed).toBe(0);
    expect(stats.bytes_uploaded).toBe(0);
  });

  it("maps the bounded recent page onto the UploadFeed view model with a whole-scope total", () => {
    const feed = uploadDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(12);
    expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.upload_id).toBe(U1);
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(uploadDomainOverviewAsFeed(null)).toEqual({ items: [], total: 0, generated_at: "" });
  });
});

describe("stat cards, breakdowns and recent rows", () => {
  it("renders the four canonical upload cards plus the bounded recent count", () => {
    const rows = uploadDomainOverviewStatRows(overview(), NOW);
    expect(rows.map((row) => row.key)).toEqual([
      "tickets",
      "uploaded",
      "completion",
      "newest",
      "recent",
    ]);
    expect(rows[0]).toMatchObject({ label: "Tickets", value: "12" });
    expect(rows[1]).toMatchObject({ label: "Uploaded", value: "8.0 KB" });
    expect(rows[2]).toMatchObject({ label: "Completion", value: "67%" });
    expect(rows[3]).toMatchObject({ label: "Newest upload", value: "15 minutes ago" });
    expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = uploadDomainOverviewStatRows(undefined, NOW);
    expect(rows.map((row) => row.value)).toEqual(["0", "0 B", "0%", "—", "0"]);
  });

  it("reuses the canonical zero-filled pending/complete distribution", () => {
    const rows = uploadDomainOverviewStatusRows(overview());
    expect(rows.map((row) => row.status)).toEqual(["pending", "complete"]);
    expect(rows[0]).toMatchObject({ count: 4, percent: 33, fraction: 4 / 12 });
    expect(rows[1]).toMatchObject({ count: 8, percent: 67, fraction: 8 / 12 });
    expect(rows.every((row) => row.fraction >= 0 && row.fraction <= 1)).toBe(true);
    expect(uploadDomainOverviewStatusRows(undefined).map((row) => row.count)).toEqual([0, 0]);
  });

  it("reuses the canonical descending project distribution with completion signals", () => {
    const rows = uploadDomainOverviewProjectRows(overview());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      projectId: PROJECT,
      total: 7,
      completed: 5,
      completionPercent: 71,
      bytesLabel: "4.0 KB",
    });
    expect(rows[1]).toMatchObject({ total: 5, completed: 3, completionPercent: 60 });
    expect(uploadDomainOverviewProjectRows(null)).toEqual([]);
  });

  it("maps recent tickets to render-ready rows in wire order", () => {
    const rows = uploadDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      uploadId: U1,
      projectName: "Studio Org",
      filename: "shot_hero.exr",
      statusLabel: "Complete",
      sizeLabel: "1.0 KB",
      relativeTime: "15 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      uploadId: U2,
      projectName: "Second Project",
      statusLabel: "Pending",
      sizeLabel: "0 B",
      relativeTime: "30 minutes ago",
    });
    expect(uploadDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasUploadDomainOverviewData(overview())).toBe(true);
    expect(hasUploadDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasUploadDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a generated-at label", () => {
    expect(uploadDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
    expect(uploadDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(uploadDomainOverviewSummary(overview())).toBe(
      "12 tickets · 4 pending · 8.0 KB uploaded",
    );
    expect(uploadDomainOverviewSummary(emptyOverview)).toBe(
      "0 tickets · 0 pending · 0 B uploaded",
    );
  });

  it("provides scope-aware empty-state copy", () => {
    expect(uploadDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(uploadDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});

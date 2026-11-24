import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { UploadFeedRecord } from "./uploadFeed";
import { deriveUploadOverview } from "./uploadOverview";
import type { Project, UploadStatus } from "./types";
import {
  DEFAULT_WORKSPACE_UPLOAD_BOARD_LIMIT,
  deriveWorkspaceUploadBoard,
  validateWorkspaceUploadBoardArgs,
  workspaceUploadBoardQueryParams,
} from "./workspaceUploads";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "00000000-0000-4000-8000-000000000000";
const U1 = "0b5c1e2a-7000-4000-8000-000000000001";
const U2 = "0b5c1e2a-7000-4000-8000-000000000002";
const U3 = "0b5c1e2a-7000-4000-8000-000000000003";
const U4 = "0b5c1e2a-7000-4000-8000-000000000004";
const U5 = "0b5c1e2a-7000-4000-8000-000000000005";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name,
    created_by: "creator",
    created_at: at(600),
    updated_at: at(600),
  };
}

function ticket(
  upload_id: string,
  project_id: string,
  status: UploadStatus,
  size_bytes: number,
  minutesAgo: number,
  overrides: Partial<UploadFeedRecord> = {},
): UploadFeedRecord {
  return {
    upload_id,
    project_id,
    status,
    size_bytes,
    declared_size: status === "complete" ? size_bytes : size_bytes * 2,
    filename: `ticket-${upload_id.slice(-1)}.png`,
    content_type: "image/png",
    created_at: at(minutesAgo),
    expires_at: at(minutesAgo - 2_880),
    ...overrides,
  };
}

function seeds(): UploadFeedRecord[] {
  return [
    ticket(U1, P1, "complete", 1_000, 120),
    ticket(U2, P1, "pending", 600, 60),
    ticket(U3, P2, "complete", 2_000, 30),
    ticket(U4, P2, "complete", 500, 10),
    // Orphan project -> the canonical "Unknown project" fallback.
    ticket(U5, UNKNOWN_PROJECT, "pending", 300, 5),
  ];
}

const projects = [project(P1, "Film"), project(P2, "Archive")];

describe("deriveWorkspaceUploadBoard", () => {
  it("pages tickets newest-first with a whole-scope total and zero-filled status buckets", () => {
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW);
    expect(result.total).toBe(5);
    expect(result.uploads?.map((row) => row.upload_id)).toEqual([U5, U4, U3, U2, U1]);
    expect(result.generated_at).toBe(NOW);
    expect(result.by_status).toEqual([
      { status: "pending", count: 2 },
      { status: "complete", count: 3 },
    ]);
  });

  it("breaks equal created_at ties by descending upload id for deterministic ordering", () => {
    const sameTime = at(10);
    const result = deriveWorkspaceUploadBoard(
      [
        ticket(U1, P1, "complete", 1_000, 10, { created_at: sameTime }),
        ticket(U2, P1, "complete", 1_000, 10, { created_at: sameTime }),
      ],
      projects,
      NOW,
    );
    expect(result.uploads?.map((row) => row.upload_id)).toEqual([U2, U1]);
  });

  it("filters by status while keeping whole-filtered-scope totals and buckets", () => {
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW, { status: "pending" });
    expect(result.total).toBe(2);
    expect(result.uploads?.map((row) => row.upload_id)).toEqual([U5, U2]);
    expect(result.uploads?.every((row) => row.status === "pending")).toBe(true);
    expect(result.by_status).toEqual([
      { status: "pending", count: 2 },
      { status: "complete", count: 0 },
    ]);
  });

  it("scopes to a project and joins the authoritative project display name", () => {
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW, { projectId: P2 });
    expect(result.total).toBe(2);
    expect(result.uploads?.map((row) => row.upload_id)).toEqual([U4, U3]);
    expect(result.uploads?.every((row) => row.project_id === P2)).toBe(true);
    expect(result.uploads?.[0]?.project_name).toBe("Archive");
  });

  it("combines status, project and limit filters", () => {
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW, {
      status: "complete",
      projectId: P1,
      limit: 1,
    });
    expect(result.total).toBe(1);
    expect(result.uploads?.map((row) => row.upload_id)).toEqual([U1]);
  });

  it("uses a stable fallback name for an orphan ticket's missing project", () => {
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW);
    expect(result.uploads?.[0]?.upload_id).toBe(U5);
    expect(result.uploads?.[0]?.project_name).toBe("Unknown project");
  });

  it("composes each row from the canonical single-ticket overview derivation", () => {
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW);
    const row = (result.uploads ?? []).find((item) => item.upload_id === U2)!;
    const overview = deriveUploadOverview(U2, seeds(), projects, NOW);
    expect(row).toEqual({
      upload_id: overview.upload_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      filename: overview.filename,
      content_type: overview.content_type,
      status: overview.status,
      declared_size: overview.declared_size,
      size_bytes: overview.size_bytes,
      bytes_remaining: overview.bytes_remaining,
      progress: overview.progress,
      expired: overview.expired,
      created_at: overview.created_at,
      expires_at: overview.expires_at,
      counts: overview.counts,
    });
  });

  it("derives byte accounting, progress and expiry from the authoritative ticket fields", () => {
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW);
    const pending = (result.uploads ?? []).find((item) => item.upload_id === U2)!;
    const complete = (result.uploads ?? []).find((item) => item.upload_id === U4)!;
    expect(pending.bytes_remaining).toBe(600);
    expect(pending.progress).toBe(0.5);
    expect(complete.bytes_remaining).toBe(0);
    expect(complete.progress).toBe(1);
    // TTL is 48h after creation and the clock is far from expiry in these seeds.
    expect(pending.expired).toBe(false);
    const expired = deriveWorkspaceUploadBoard(
      [ticket(U1, P1, "complete", 1_000, 60, { expires_at: at(1) })],
      projects,
      NOW,
    );
    expect(expired.uploads?.[0]?.expired).toBe(true);
  });

  it("reuses whole-project overview counts, not the filtered board scope", () => {
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW, {
      status: "complete",
      projectId: P1,
    });
    // P1 has one complete ticket, but the overview counts the whole project
    // (two tickets, one complete) from the authoritative store.
    expect(result.uploads?.[0]?.counts).toEqual({
      project_tickets: 2,
      project_completed: 1,
      project_bytes_uploaded: 1_000,
    });
  });

  it("bounds only the page: total and status buckets stay whole-scope", () => {
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW, { limit: 2 });
    expect(result.uploads?.map((row) => row.upload_id)).toEqual([U5, U4]);
    expect(result.total).toBe(5);
    expect(result.by_status).toEqual([
      { status: "pending", count: 2 },
      { status: "complete", count: 3 },
    ]);
  });

  it("returns a zero-filled board with an empty page for an empty store", () => {
    const result = deriveWorkspaceUploadBoard([], [], NOW);
    expect(result.uploads).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.by_status).toEqual([
      { status: "pending", count: 0 },
      { status: "complete", count: 0 },
    ]);
    expect(result.generated_at).toBe(NOW);
  });

  it("returns a zero-filled board for an empty filtered scope", () => {
    const emptyProject = "0b5c1e2a-1000-4000-8000-000000000009";
    const result = deriveWorkspaceUploadBoard(seeds(), projects, NOW, { projectId: emptyProject });
    expect(result.uploads).toEqual([]);
    expect(result.total).toBe(0);
    expect((result.by_status ?? []).every((bucket) => bucket.count === 0)).toBe(true);
  });
});

describe("validateWorkspaceUploadBoardArgs", () => {
  it("accepts omitted, valid and fully specified filters", () => {
    expect(() => validateWorkspaceUploadBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceUploadBoardArgs({ status: "pending", projectId: P1, limit: 1 }),
    ).not.toThrow();
    expect(() =>
      validateWorkspaceUploadBoardArgs({ status: "complete", projectId: P1, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    [{ status: "archived" as UploadStatus }, "status"],
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects invalid options %j with the shared 422 envelope", (options, field) => {
    try {
      validateWorkspaceUploadBoardArgs(options);
      throw new Error("expected a validation error");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field }],
      });
    }
  });
});

describe("workspaceUploadBoardQueryParams", () => {
  it("maps camelCase options to the authoritative query parameter names", () => {
    expect(workspaceUploadBoardQueryParams()).toEqual({
      status: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(
      workspaceUploadBoardQueryParams({ status: "complete", projectId: P1, limit: 5 }),
    ).toEqual({ status: "complete", project_id: P1, limit: 5 });
  });

  it("uses the same default page size as the backend router", () => {
    expect(DEFAULT_WORKSPACE_UPLOAD_BOARD_LIMIT).toBe(20);
  });
});

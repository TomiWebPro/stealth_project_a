import { describe, expect, it } from "vitest";
import type { WorkspaceOverview } from "../../lib/types";
import {
  WORKSPACE_OVERVIEW_RECENT_LIMITS,
  buildWorkspaceOverviewOptions,
  hasWorkspaceOverviewData,
  workspaceOverviewActivityRows,
  workspaceOverviewActivitySummary,
  workspaceOverviewCountCards,
  workspaceOverviewGeneratedAtLabel,
  workspaceOverviewHealthSummary,
  workspaceOverviewReadiness,
  workspaceOverviewScope,
  workspaceOverviewStorage,
} from "./workspaceOverviewHelpers";

const NOW = "2026-11-23T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function overview(overrides: Partial<WorkspaceOverview> = {}): WorkspaceOverview {
  return {
    project_id: null,
    project_name: null,
    counts: {
      projects: 3,
      assets: 12,
      conversations: 4,
      jobs: 9,
      comments: 7,
      enabled_extensions: 2,
    },
    health: {
      providers: { total: 3, available: 2, degraded: 1, unavailable: 0 },
      jobs: { total: 9, queued: 2, running: 1, failed: 1, active: 3 },
      storage: {
        used_bytes: 2 * 1024 * 1024 * 1024,
        quota_bytes: 10 * 1024 * 1024 * 1024,
        utilization: 0.2,
        over_quota: false,
        object_count: 12,
      },
      extensions: { installed: 4, enabled: 2, signed: 2, verified: 1 },
      issues: ["failed_jobs_present"],
      ready: true,
      generated_at: NOW,
    },
    recent_activity: [
      {
        id: "asset-a",
        kind: "asset",
        project_id: "p1",
        actor_id: "u1",
        label: "Design frame",
        detail: "Created",
        timestamp: "2026-11-23T11:00:00.000Z",
        tone: "info",
      },
      {
        id: "job-b",
        kind: "job",
        project_id: "p2",
        actor_id: "u1",
        label: "LoRA train",
        detail: "Failed",
        timestamp: "2026-11-22T11:00:00.000Z",
        tone: "danger",
      },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

function emptyOverview(overrides: Partial<WorkspaceOverview> = {}): WorkspaceOverview {
  return overview({
    counts: {
      projects: 0,
      assets: 0,
      conversations: 0,
      jobs: 0,
      comments: 0,
      enabled_extensions: 0,
    },
    health: {
      providers: { total: 0, available: 0, degraded: 0, unavailable: 0 },
      jobs: { total: 0, queued: 0, running: 0, failed: 0, active: 0 },
      storage: {
        used_bytes: 0,
        quota_bytes: 10 * 1024 * 1024 * 1024,
        utilization: 0,
        over_quota: false,
        object_count: 0,
      },
      extensions: { installed: 0, enabled: 0, signed: 0, verified: 0 },
      issues: [],
      ready: false,
      generated_at: NOW,
    },
    recent_activity: [],
    ...overrides,
  });
}

describe("buildWorkspaceOverviewOptions", () => {
  it("defaults to the endpoint's recent-limit with no project scope", () => {
    expect(buildWorkspaceOverviewOptions()).toEqual({ recentLimit: 5 });
  });

  it("passes the project scope and page size through to the hook", () => {
    expect(buildWorkspaceOverviewOptions("p1", 10)).toEqual({
      projectId: "p1",
      recentLimit: 10,
    });
  });

  it("exposes only in-range page-size chips", () => {
    expect(WORKSPACE_OVERVIEW_RECENT_LIMITS.every((value) => value >= 1 && value <= 50)).toBe(true);
  });
});

describe("workspaceOverviewScope", () => {
  it("labels a snapshot with no project as workspace-wide", () => {
    expect(workspaceOverviewScope(overview())).toEqual({
      label: "Whole workspace",
      projectId: null,
      workspaceWide: true,
    });
  });

  it("labels a project-scoped snapshot with its joined name", () => {
    expect(
      workspaceOverviewScope(overview({ project_id: "p1", project_name: "Short Film" })),
    ).toEqual({
      label: "Short Film",
      projectId: "p1",
      workspaceWide: false,
    });
  });

  it("falls back to a generic label when a scoped name is missing", () => {
    expect(workspaceOverviewScope(overview({ project_id: "p1", project_name: null })).label).toBe(
      "Selected project",
    );
  });
});

describe("workspaceOverviewCountCards", () => {
  it("derives the six whole-scope counts with canonical tones", () => {
    const cards = workspaceOverviewCountCards(overview());
    expect(cards).toHaveLength(6);
    expect(cards.map((card) => [card.key, card.value])).toEqual([
      ["projects", "3"],
      ["assets", "12"],
      ["conversations", "4"],
      ["jobs", "9"],
      ["comments", "7"],
      ["extensions", "2"],
    ]);
    expect(cards[0]?.hint).toContain("workspace");
    expect(cards[5]?.tone).toBe("success");
  });

  it("uses scoped copy when a project id is present", () => {
    const cards = workspaceOverviewCountCards(overview({ project_id: "p1" }));
    expect(cards[0]?.hint).toContain("Projects in scope");
  });

  it("is zero-filled and render-safe when the snapshot is missing", () => {
    const cards = workspaceOverviewCountCards(undefined);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "0", "0", "0", "0"]);
    expect(cards.every((card) => card.tone === "neutral")).toBe(true);
  });

  it("clamps negative counts to zero", () => {
    const cards = workspaceOverviewCountCards(
      overview({ counts: { ...overview().counts, assets: -5 } }),
    );
    expect(cards[1]?.value).toBe("0");
  });
});

describe("workspaceOverviewHealthSummary", () => {
  it("composites the health block into one canonical readout", () => {
    expect(workspaceOverviewHealthSummary(overview())).toBe(
      "2/3 providers available · 3 active jobs · 20% storage used · 2 extensions enabled",
    );
  });

  it("is zero-filled when health is absent", () => {
    expect(workspaceOverviewHealthSummary(undefined)).toBe(
      "0/0 providers available · 0 active jobs · 0% storage used · 0 extensions enabled",
    );
  });
});

describe("workspaceOverviewStorage", () => {
  it("reuses the canonical storage-versus-quota model", () => {
    const storage = workspaceOverviewStorage(overview());
    expect(storage).toMatchObject({ usedPercent: 20, overQuota: false, objectCount: 12 });
    expect(storage.fraction).toBeCloseTo(0.2);
  });

  it("flags over-quota storage", () => {
    const snapshot = overview();
    snapshot.health = {
      ...snapshot.health,
      storage: {
        used_bytes: 12 * 1024 * 1024 * 1024,
        quota_bytes: 10 * 1024 * 1024 * 1024,
        utilization: 1.2,
        over_quota: true,
        object_count: 12,
      },
    };
    expect(workspaceOverviewStorage(snapshot).overQuota).toBe(true);
  });
});

describe("workspaceOverviewReadiness", () => {
  it("reflects the authoritative ready gate", () => {
    expect(workspaceOverviewReadiness(overview()).label).toBe("Ready");
    expect(workspaceOverviewReadiness(emptyOverview()).label).toBe("Needs attention");
    expect(workspaceOverviewReadiness(undefined)).toMatchObject({
      label: "Needs attention",
      tone: "warning",
    });
  });
});

describe("workspaceOverviewActivityRows", () => {
  it("maps bounded events through the canonical feed helper with stable tones", () => {
    const rows = workspaceOverviewActivityRows(overview(), NOW_MS);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      id: "asset-a",
      kind: "asset",
      kindLabel: "Asset",
      label: "Design frame",
      tone: "info",
      relativeTime: "1 hour ago",
    });
    expect(rows[1]).toMatchObject({ kindLabel: "Job", tone: "danger" });
  });

  it("returns no rows for a missing or empty snapshot", () => {
    expect(workspaceOverviewActivityRows(undefined)).toEqual([]);
    expect(workspaceOverviewActivityRows(emptyOverview())).toEqual([]);
  });
});

describe("workspaceOverviewActivitySummary", () => {
  it("summarizes the visible rows and handles the empty state", () => {
    const rows = workspaceOverviewActivityRows(overview(), NOW_MS);
    expect(workspaceOverviewActivitySummary(rows)).toBe("2 events · latest: Design frame");
    expect(workspaceOverviewActivitySummary([])).toBe("No workspace activity");
  });
});

describe("hasWorkspaceOverviewData", () => {
  it("detects populated, empty and missing snapshots", () => {
    expect(hasWorkspaceOverviewData(overview())).toBe(true);
    expect(hasWorkspaceOverviewData(emptyOverview())).toBe(false);
    expect(hasWorkspaceOverviewData(undefined)).toBe(false);
  });

  it("detects activity-only and health-only snapshots", () => {
    expect(hasWorkspaceOverviewData(emptyOverview({ recent_activity: overview().recent_activity }))).toBe(true);
    expect(hasWorkspaceOverviewData(emptyOverview({ health: overview().health }))).toBe(true);
  });
});

describe("workspaceOverviewGeneratedAtLabel", () => {
  it("derives a compact relative label with an injectable clock", () => {
    expect(workspaceOverviewGeneratedAtLabel(overview(), NOW_MS)).toBe("now");
    expect(workspaceOverviewGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});

import { describe, expect, it } from "vitest";
import type { WorkspaceHealth } from "../../lib/types";
import {
  buildWorkspaceHealthOptions,
  extensionHealthRows,
  hasWorkspaceHealthData,
  jobHealthRows,
  providerHealthRows,
  workspaceHealthGeneratedAtLabel,
  workspaceHealthHeadlineCards,
  workspaceHealthIssueRows,
  workspaceHealthStorageModel,
  workspaceReadiness,
} from "./workspaceHealthHelpers";

const NOW = "2026-11-23T12:00:00.000Z";

function health(overrides: Partial<WorkspaceHealth> = {}): WorkspaceHealth {
  return {
    providers: { total: 3, available: 2, degraded: 1, unavailable: 0 },
    jobs: { total: 6, queued: 2, running: 1, failed: 1, active: 3 },
    storage: {
      used_bytes: 2 * 1024 * 1024 * 1024,
      quota_bytes: 10 * 1024 * 1024 * 1024,
      utilization: 0.2,
      over_quota: false,
      object_count: 12,
    },
    extensions: { installed: 4, enabled: 3, signed: 2, verified: 1 },
    issues: ["failed_jobs_present"],
    ready: true,
    generated_at: NOW,
    ...overrides,
  };
}

function emptyHealth(): WorkspaceHealth {
  return health({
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
  });
}

describe("buildWorkspaceHealthOptions", () => {
  it("omits the scope for a workspace-wide snapshot", () => {
    expect(buildWorkspaceHealthOptions()).toEqual({});
  });

  it("passes a project id through to the hook", () => {
    expect(buildWorkspaceHealthOptions("p1")).toEqual({ projectId: "p1" });
  });
});

describe("workspaceHealthHeadlineCards", () => {
  it("derives the four headline values with tones from a populated snapshot", () => {
    const cards = workspaceHealthHeadlineCards(health());
    expect(cards).toHaveLength(4);
    expect(cards[0]).toMatchObject({ key: "providers", value: "2", tone: "success" });
    expect(cards[0]?.hint).toContain("3");
    expect(cards[1]).toMatchObject({ key: "jobs", value: "3", tone: "warning" });
    expect(cards[1]?.hint).toContain("1 failed");
    expect(cards[2]).toMatchObject({ key: "storage", value: "20%" });
    expect(cards[3]).toMatchObject({ key: "extensions", value: "3", tone: "success" });
  });

  it("is zero-filled and render-safe when the snapshot is missing", () => {
    const cards = workspaceHealthHeadlineCards(undefined);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "0%", "0"]);
    expect(cards[0]?.tone).toBe("danger");
  });

  it("flags over-quota storage with a danger tone", () => {
    const cards = workspaceHealthHeadlineCards(
      health({
        storage: {
          used_bytes: 12 * 1024 * 1024 * 1024,
          quota_bytes: 10 * 1024 * 1024 * 1024,
          utilization: 1.2,
          over_quota: true,
          object_count: 12,
        },
      }),
    );
    expect(cards[2]).toMatchObject({ tone: "danger", value: "120%" });
  });
});

describe("providerHealthRows", () => {
  it("derives zero-filled shares with the canonical status tones", () => {
    const rows = providerHealthRows(health());
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => [row.key, row.count, row.percent, row.tone])).toEqual([
      ["available", 2, 67, "success"],
      ["degraded", 1, 33, "warning"],
      ["unavailable", 0, 0, "danger"],
    ]);
  });

  it("returns zero shares when no providers are registered", () => {
    expect(providerHealthRows(emptyHealth()).every((row) => row.fraction === 0)).toBe(true);
  });
});

describe("jobHealthRows", () => {
  it("derives zero-filled active/failed shares with the canonical job tones", () => {
    const rows = jobHealthRows(health());
    expect(rows.map((row) => [row.key, row.count, row.tone])).toEqual([
      ["queued", 2, "neutral"],
      ["running", 1, "info"],
      ["failed", 1, "danger"],
    ]);
    expect(rows.reduce((sum, row) => sum + row.percent, 0)).toBe(100);
  });
});

describe("extensionHealthRows", () => {
  it("expresses trust flags as a share of installed extensions", () => {
    const rows = extensionHealthRows(health());
    expect(rows.map((row) => [row.key, row.count, row.percent])).toEqual([
      ["enabled", 3, 75],
      ["signed", 2, 50],
      ["verified", 1, 25],
    ]);
  });

  it("avoids division by zero when nothing is installed", () => {
    expect(extensionHealthRows(emptyHealth()).every((row) => row.fraction === 0)).toBe(true);
  });
});

describe("workspaceHealthStorageModel", () => {
  it("derives human labels, a clamped bar and a neutral tone for normal usage", () => {
    const model = workspaceHealthStorageModel(health());
    expect(model).toMatchObject({
      usedLabel: "2 GB",
      quotaLabel: "10 GB",
      freeLabel: "8 GB",
      objectCount: 12,
      usedPercent: 20,
      fraction: 0.2,
      overQuota: false,
      tone: "info",
    });
  });

  it("clamps the bar but keeps the real percentage over quota", () => {
    const model = workspaceHealthStorageModel(
      health({
        storage: {
          used_bytes: 12 * 1024 * 1024 * 1024,
          quota_bytes: 10 * 1024 * 1024 * 1024,
          utilization: 1.2,
          over_quota: true,
          object_count: 12,
        },
      }),
    );
    expect(model).toMatchObject({
      usedPercent: 120,
      fraction: 1,
      freeLabel: "0 B",
      overQuota: true,
      tone: "danger",
    });
  });

  it("is render-safe for a missing snapshot", () => {
    expect(workspaceHealthStorageModel(undefined)).toMatchObject({
      usedLabel: "0 B",
      quotaLabel: "0 B",
      usedPercent: 0,
      fraction: 0,
      overQuota: false,
    });
  });
});

describe("workspaceHealthIssueRows", () => {
  it("maps canonical codes to friendly messages with blocking severity", () => {
    const rows = workspaceHealthIssueRows(
      health({ issues: ["storage_over_quota", "failed_jobs_present", "no_available_provider"] }),
    );
    expect(rows.map((row) => row.code)).toEqual([
      "failed_jobs_present",
      "no_available_provider",
      "storage_over_quota",
    ]);
    expect(rows[0]).toMatchObject({ blocking: false, tone: "warning" });
    expect(rows[1]).toMatchObject({ blocking: true, tone: "danger", message: "No available provider" });
    expect(rows[2]).toMatchObject({ blocking: true, tone: "danger", message: "Storage over quota" });
  });

  it("tolerates unknown issue codes", () => {
    const rows = workspaceHealthIssueRows(health({ issues: ["mystery_issue"] }));
    expect(rows[0]).toMatchObject({ message: "mystery issue", blocking: false });
  });
});

describe("workspaceReadiness", () => {
  it("reports a ready workspace", () => {
    expect(workspaceReadiness(health())).toMatchObject({ label: "Ready", tone: "success" });
  });

  it("reports a blocked workspace", () => {
    expect(workspaceReadiness(health({ ready: false }))).toMatchObject({
      label: "Needs attention",
      tone: "warning",
    });
  });
});

describe("hasWorkspaceHealthData", () => {
  it("is false for a fully empty snapshot", () => {
    expect(hasWorkspaceHealthData(emptyHealth())).toBe(false);
  });

  it("is true when any activity or issue exists", () => {
    expect(hasWorkspaceHealthData(health())).toBe(true);
    expect(hasWorkspaceHealthData(health({ issues: ["no_available_provider"] }))).toBe(true);
  });

  it("is false for a missing snapshot", () => {
    expect(hasWorkspaceHealthData(undefined)).toBe(false);
  });
});

describe("workspaceHealthGeneratedAtLabel", () => {
  it("formats the snapshot timestamp relative to now", () => {
    const label = workspaceHealthGeneratedAtLabel(health(), Date.parse(NOW) + 3 * 60 * 1000);
    expect(label).toMatch(/3 minutes ago/);
  });

  it("returns an empty label when the snapshot is missing", () => {
    expect(workspaceHealthGeneratedAtLabel(undefined)).toBe("");
  });
});

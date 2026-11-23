import { describe, expect, it } from "vitest";
import type { ExtensionDomainOverview, ExtensionFeedItem } from "../../lib/types";
import {
  buildExtensionDomainOverviewOptions,
  DEFAULT_EXTENSION_DOMAIN_OVERVIEW_LIMIT,
  EXTENSION_DOMAIN_OVERVIEW_LIMITS,
  extensionDomainOverviewAsFeed,
  extensionDomainOverviewAsStats,
  extensionDomainOverviewEmptyDescription,
  extensionDomainOverviewGeneratedAtLabel,
  extensionDomainOverviewLimitChipLabel,
  extensionDomainOverviewPermissionRows,
  extensionDomainOverviewRecentRows,
  extensionDomainOverviewStatRows,
  extensionDomainOverviewStatusRows,
  extensionDomainOverviewSummary,
  extensionDomainOverviewTrustRows,
  extensionDomainOverviewTypeRows,
  hasExtensionDomainOverviewData,
} from "./extensionDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

function extension(
  id: string,
  overrides: Partial<ExtensionFeedItem> = {},
): ExtensionFeedItem {
  return {
    extension_id: id,
    manifest_id: `manifest.${id.slice(0, 4)}`,
    name: `Extension ${id.slice(0, 4)}`,
    version: "1.0.0",
    publisher: "studio",
    type: "capability",
    status: "enabled",
    signed: true,
    verified: true,
    installed_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<ExtensionDomainOverview> = {}): ExtensionDomainOverview {
  return {
    counts: {
      total_registered: 5,
      total_installed: 4,
      enabled: 3,
      signed: 4,
      verified: 2,
      total_permissions: 6,
      unique_permissions: 2,
      total_capabilities: 8,
    },
    by_type: [
      { type: "capability", count: 3 },
      { type: "ui", count: 2 },
      { type: "provider", count: 0 },
      { type: "runtime", count: 0 },
      { type: "bundle", count: 0 },
    ],
    by_status: [
      { status: "installed", count: 1 },
      { status: "enabled", count: 3 },
      { status: "disabled", count: 0 },
      { status: "update_available", count: 0 },
    ],
    by_permission: [
      { permission: "files:read", extensions: 3 },
      { permission: "network", extensions: 1 },
    ],
    extensions: [
      extension("11111111-1111-4111-8111-111111111111"),
      extension("22222222-2222-4222-8222-222222222222", {
        name: "Render Bridge",
        type: "provider",
        status: "disabled",
        signed: false,
        verified: false,
      }),
    ],
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: ExtensionDomainOverview = {
  counts: {
    total_registered: 0,
    total_installed: 0,
    enabled: 0,
    signed: 0,
    verified: 0,
    total_permissions: 0,
    unique_permissions: 0,
    total_capabilities: 0,
  },
  by_type: [],
  by_status: [],
  by_permission: [],
  extensions: [],
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested page size", () => {
    expect(buildExtensionDomainOverviewOptions(undefined, undefined, 50)).toEqual({ limit: 50 });
  });

  it("builds scoped options from the active filters", () => {
    expect(buildExtensionDomainOverviewOptions("ui", "enabled", 25)).toEqual({
      type: "ui",
      status: "enabled",
      limit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips within the router bound", () => {
    expect(DEFAULT_EXTENSION_DOMAIN_OVERVIEW_LIMIT).toBe(50);
    expect(EXTENSION_DOMAIN_OVERVIEW_LIMITS).toEqual([10, 25, 50]);
    for (const value of EXTENSION_DOMAIN_OVERVIEW_LIMITS) {
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(200);
    }
    expect(EXTENSION_DOMAIN_OVERVIEW_LIMITS.map(extensionDomainOverviewLimitChipLabel)).toEqual([
      "10",
      "25",
      "50",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the ExtensionStats view model", () => {
    const stats = extensionDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total_registered: 5,
      total_installed: 4,
      enabled: 3,
      signed: 4,
      verified: 2,
      total_permissions: 6,
      unique_permissions: 2,
      total_capabilities: 8,
      generated_at: "2026-01-01T01:00:00Z",
    });
    expect(stats.by_type).toHaveLength(5);
    expect(stats.by_status).toHaveLength(4);
    expect(stats.by_permission).toHaveLength(2);
  });

  it("zero-fills every ExtensionStats field for a missing snapshot", () => {
    expect(extensionDomainOverviewAsStats(undefined)).toEqual({
      total_registered: 0,
      total_installed: 0,
      enabled: 0,
      signed: 0,
      verified: 0,
      total_permissions: 0,
      unique_permissions: 0,
      total_capabilities: 0,
      by_type: [],
      by_status: [],
      by_permission: [],
      generated_at: "",
    });
  });

  it("sanitizes non-finite and negative counts", () => {
    const stats = extensionDomainOverviewAsStats({
      ...emptyOverview,
      counts: {
        total_registered: -2,
        total_installed: Number.NaN,
        enabled: 2.9,
        signed: 0,
        verified: 0,
        total_permissions: Number.POSITIVE_INFINITY,
        unique_permissions: 1,
        total_capabilities: 3,
      },
    });
    expect(stats.total_registered).toBe(0);
    expect(stats.total_installed).toBe(0);
    expect(stats.enabled).toBe(2);
    expect(stats.total_permissions).toBe(0);
  });

  it("maps the bounded extension page onto the ExtensionFeed view model with a whole-scope total", () => {
    const feed = extensionDomainOverviewAsFeed(overview());
    expect(feed.items).toHaveLength(2);
    expect(feed.total).toBe(4);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
  });

  it("zero-fills the feed bridge when the page is absent", () => {
    expect(extensionDomainOverviewAsFeed(undefined)).toEqual({
      items: [],
      total: 0,
      generated_at: "",
    });
  });
});

describe("render-ready rows", () => {
  it("offers the four fleet cards plus a recent-shown card", () => {
    const rows = extensionDomainOverviewStatRows(overview());
    expect(rows.map((row) => row.key)).toEqual([
      "registered",
      "installed",
      "enabled",
      "permissions",
      "recent",
    ]);
    expect(rows.find((row) => row.key === "registered")?.value).toBe("5");
    expect(rows.find((row) => row.key === "recent")?.value).toBe("2");
  });

  it("reports zero recent extensions for a missing snapshot", () => {
    expect(extensionDomainOverviewStatRows(undefined).find((row) => row.key === "recent")?.value).toBe(
      "0",
    );
  });

  it("keeps the zero-filled five-type and four-status breakdowns", () => {
    expect(extensionDomainOverviewTypeRows(overview()).map((row) => row.type)).toEqual([
      "capability",
      "ui",
      "provider",
      "runtime",
      "bundle",
    ]);
    expect(extensionDomainOverviewTypeRows(undefined).every((row) => row.count === 0)).toBe(true);
    expect(extensionDomainOverviewStatusRows(overview()).map((row) => row.status)).toEqual([
      "installed",
      "enabled",
      "disabled",
      "update_available",
    ]);
    expect(extensionDomainOverviewStatusRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("keeps busiest-first permission coverage shared with the stats panel", () => {
    const rows = extensionDomainOverviewPermissionRows(overview());
    expect(rows.map((row) => row.permission)).toEqual(["files:read", "network"]);
    expect(rows[0]).toMatchObject({ extensions: 3, percent: 60 });
    expect(extensionDomainOverviewPermissionRows(undefined)).toEqual([]);
  });

  it("keeps signed/verified trust flags shared with the stats panel", () => {
    const rows = extensionDomainOverviewTrustRows(overview());
    expect(rows.map((row) => row.key)).toEqual(["signed", "verified"]);
    expect(rows[0]).toMatchObject({ count: 4, percent: 100, tone: "success" });
    expect(rows[1]).toMatchObject({ count: 2, percent: 50 });
  });

  it("maps the extension page to render-ready feed rows in feed order", () => {
    const rows = extensionDomainOverviewRecentRows(overview());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Extension 1111",
      type: "capability",
      status: "enabled",
    });
    expect(extensionDomainOverviewRecentRows(undefined)).toEqual([]);
  });
});

describe("state and labels", () => {
  it("detects populated and empty snapshots", () => {
    expect(hasExtensionDomainOverviewData(overview())).toBe(true);
    expect(hasExtensionDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasExtensionDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a one-line summary from whole-scope counters", () => {
    expect(extensionDomainOverviewSummary(overview())).toBe(
      "5 registered · 4 installed · 3 enabled",
    );
    expect(extensionDomainOverviewSummary(undefined)).toBe(
      "0 registered · 0 installed · 0 enabled",
    );
  });

  it("derives a relative generated-at label, empty when absent", () => {
    expect(extensionDomainOverviewGeneratedAtLabel(overview(), NOW)).toBeTruthy();
    expect(extensionDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("gives scope-aware empty-state copy", () => {
    expect(extensionDomainOverviewEmptyDescription(true)).toContain("filters");
    expect(extensionDomainOverviewEmptyDescription(false)).toContain("registry");
  });
});

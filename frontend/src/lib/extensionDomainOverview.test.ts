import { describe, expect, it } from "vitest";

import {
  DEFAULT_EXTENSION_DOMAIN_OVERVIEW_LIMIT,
  deriveExtensionDomainOverview,
  extensionDomainOverviewQueryParams,
  validateExtensionDomainOverviewArgs,
} from "./extensionDomainOverview";
import { deriveExtensionFeed } from "./extensionFeed";
import { deriveExtensionStats } from "./extensionStats";
import type { Extension } from "./types";

const NOW = "2026-11-19T12:00:00Z";

function extension(
  id: string,
  type: Extension["manifest"]["type"],
  status: Extension["status"],
  installedAt: string | null,
  opts: {
    permissions?: readonly string[];
    capabilities?: readonly string[];
    signed?: boolean;
    verified?: boolean;
  } = {},
): Extension {
  return {
    manifest: {
      id,
      name: `Extension ${id}`,
      version: "1.0.0",
      publisher: "Studio Core",
      type,
      requirements: {
        app_versions: ">=0.1.0",
        permissions: (opts.permissions ?? []).map((name) => ({ name })),
        capabilities: [...(opts.capabilities ?? [])],
      },
    },
    status,
    installed_at: installedAt,
    signed: opts.signed,
    verified: opts.verified,
  } as Extension;
}

const EXTENSIONS: readonly Extension[] = [
  extension("com.studio.alpha", "ui", "enabled", "2026-01-05T00:00:00Z", {
    permissions: ["assets.read", "storage.write"],
    capabilities: ["splat-preview"],
    signed: true,
    verified: true,
  }),
  extension("com.studio.beta", "provider", "disabled", "2026-01-03T00:00:00Z", {
    permissions: ["provider.access", "assets.read"],
    capabilities: ["text-to-image"],
    signed: true,
  }),
  extension("com.studio.gamma", "capability", "installed", "2026-01-02T00:00:00Z"),
];

describe("deriveExtensionDomainOverview", () => {
  it("returns a zero-filled snapshot when there are no extensions", () => {
    const overview = deriveExtensionDomainOverview([], NOW);
    expect(overview.counts).toEqual({
      total_registered: 0,
      total_installed: 0,
      enabled: 0,
      signed: 0,
      verified: 0,
      total_permissions: 0,
      unique_permissions: 0,
      total_capabilities: 0,
    });
    expect(overview.by_type).toEqual(deriveExtensionStats([], NOW).by_type);
    expect(overview.by_status).toEqual(deriveExtensionStats([], NOW).by_status);
    expect(overview.by_permission).toEqual([]);
    expect(overview.extensions).toEqual([]);
    expect(overview.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveExtensionDomainOverview(EXTENSIONS, NOW);
    const stats = deriveExtensionStats(EXTENSIONS, NOW);
    const feed = deriveExtensionFeed(EXTENSIONS, NOW, {
      limit: DEFAULT_EXTENSION_DOMAIN_OVERVIEW_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_registered: stats.total_registered,
      total_installed: stats.total_installed,
      enabled: stats.enabled,
      signed: stats.signed,
      verified: stats.verified,
      total_permissions: stats.total_permissions,
      unique_permissions: stats.unique_permissions,
      total_capabilities: stats.total_capabilities,
    });
    expect(overview.by_type).toEqual(stats.by_type);
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_permission).toEqual(stats.by_permission);
    expect(overview.extensions).toEqual(feed.items);
    expect(overview.generated_at).toBe(NOW);
    expect(overview.counts.total_registered).toBe(3);
    expect(overview.counts.total_installed).toBe(3);
    expect(overview.counts.unique_permissions).toBe(3);
  });

  it("bounds only the extension page while counts and breakdowns stay whole-scope", () => {
    const whole = deriveExtensionDomainOverview(EXTENSIONS, NOW);
    const limited = deriveExtensionDomainOverview(EXTENSIONS, NOW, { limit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_type).toEqual(whole.by_type);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_permission).toEqual(whole.by_permission);
    expect(limited.extensions).toEqual(whole.extensions?.slice(0, 1));
  });

  it("scopes the whole snapshot by both filters and zero-fills empty scopes", () => {
    const scoped = deriveExtensionDomainOverview(EXTENSIONS, NOW, {
      type: "ui",
      status: "enabled",
    });
    const stats = deriveExtensionStats(EXTENSIONS, NOW, { type: "ui", status: "enabled" });

    expect(scoped.counts.total_registered).toBe(1);
    expect(scoped.counts.enabled).toBe(1);
    expect(scoped.counts.total_installed).toBe(1);
    expect(scoped.counts).toEqual({
      total_registered: stats.total_registered,
      total_installed: stats.total_installed,
      enabled: stats.enabled,
      signed: stats.signed,
      verified: stats.verified,
      total_permissions: stats.total_permissions,
      unique_permissions: stats.unique_permissions,
      total_capabilities: stats.total_capabilities,
    });
    expect(scoped.extensions).toHaveLength(1);
    expect(scoped.extensions?.[0]?.manifest_id).toBe("com.studio.alpha");

    const empty = deriveExtensionDomainOverview(EXTENSIONS, NOW, {
      type: "runtime",
      status: "update_available",
    });
    expect(empty.counts.total_registered).toBe(0);
    expect(empty.counts.total_installed).toBe(0);
    expect(empty.extensions).toEqual([]);
  });
});

describe("validateExtensionDomainOverviewArgs", () => {
  it("accepts absent options and valid filters/page bounds", () => {
    expect(() => validateExtensionDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateExtensionDomainOverviewArgs({ type: "ui", status: "enabled", limit: 200 }),
    ).not.toThrow();
  });

  it("shares the canonical 422 envelopes for invalid filters", () => {
    expect(() => validateExtensionDomainOverviewArgs({ type: "mystery" as never })).toThrowError();
    expect(() => validateExtensionDomainOverviewArgs({ status: "bogus" as never })).toThrowError();
  });

  it.each([0, 201, -1, 1.5])(
    "rejects an out-of-range limit (%s) with the shared 422 envelope",
    (limit) => {
      try {
        validateExtensionDomainOverviewArgs({ limit });
        throw new Error("expected validation to throw");
      } catch (error) {
        expect(error).toMatchObject({
          status: 422,
          code: "validation_error",
          details: [{ field: "limit" }],
        });
      }
    },
  );
});

describe("extensionDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(extensionDomainOverviewQueryParams()).toEqual({
      type: undefined,
      status: undefined,
      limit: undefined,
    });
  });

  it("forwards both filters and the page bound", () => {
    expect(
      extensionDomainOverviewQueryParams({ type: "ui", status: "enabled", limit: 2 }),
    ).toEqual({ type: "ui", status: "enabled", limit: 2 });
  });
});

import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { extensionId } from "./extensionFeed";
import { EXTENSION_STATUSES, EXTENSION_TYPES } from "./extensionStats";
import type { Extension, ExtensionStatus, ExtensionType } from "./types";
import {
  DEFAULT_WORKSPACE_EXTENSIONS_BOARD_LIMIT,
  deriveWorkspaceExtensions,
  validateWorkspaceExtensionsBoardArgs,
  workspaceExtensionsBoardQueryParams,
} from "./workspaceExtensions";
import type { WorkspaceExtensionsBoardOptions } from "./workspaceExtensions";

const NOW = "2026-11-19T12:00:00.000Z";

function extension(
  id: string,
  type: ExtensionType,
  status: ExtensionStatus,
  installedAt: string | null,
  overrides: Partial<Extension> = {},
): Extension {
  return {
    manifest: {
      id,
      name: `Name ${id}`,
      version: "1.0.0",
      publisher: "Studio Core",
      type,
      requirements: {
        app_versions: ">=0.1.0",
        permissions: [{ name: "assets.write", description: "Write" }],
        capabilities: ["text-to-image"],
        provider_ids: ["prov_comfy"],
      },
    },
    status,
    installed_at: installedAt,
    signed: true,
    verified: true,
    ...overrides,
  };
}

const E1 = extension("ext-provider", "provider", "enabled", "2026-01-03T00:00:00Z");
const E2 = extension("ext-capability", "capability", "installed", "2026-01-02T00:00:00Z");
const E3 = extension("ext-ui", "ui", "disabled", "2026-01-01T00:00:00Z");
const E_NO_TIME = extension("ext-no-time", "runtime", "enabled", null);
const extensions = [E1, E2, E3, E_NO_TIME];
const seeds = { extensions, now: NOW };

const zeroStatuses = EXTENSION_STATUSES.map((status) => ({ status, count: 0 }));
const zeroTypes = EXTENSION_TYPES.map((type) => ({ type, count: 0 }));

describe("deriveWorkspaceExtensions", () => {
  it("pages installed extensions newest-first with a whole-scope total and zero-filled breakdowns", () => {
    const board = deriveWorkspaceExtensions(seeds);
    expect(board.total).toBe(3);
    expect(board.generated_at).toBe(NOW);
    expect((board.extensions ?? []).map((row) => row.manifest_id)).toEqual([
      "ext-provider",
      "ext-capability",
      "ext-ui",
    ]);
    expect(board.by_status).toEqual(
      zeroStatuses.map((bucket) =>
        bucket.status === "enabled"
          ? { status: "enabled", count: 1 }
          : bucket.status === "installed"
            ? { status: "installed", count: 1 }
            : bucket.status === "disabled"
              ? { status: "disabled", count: 1 }
              : bucket,
      ),
    );
    expect(board.by_type).toEqual(
      zeroTypes.map((bucket) =>
        bucket.type === "provider" || bucket.type === "capability" || bucket.type === "ui"
          ? { type: bucket.type, count: 1 }
          : bucket,
      ),
    );
  });

  it("reuses the canonical single-extension overview for every row (identity/trust/counts cannot drift)", () => {
    const board = deriveWorkspaceExtensions(seeds);
    expect(board.extensions?.[0]).toMatchObject({
      extension_id: extensionId("ext-provider"),
      manifest_id: "ext-provider",
      name: "Name ext-provider",
      version: "1.0.0",
      publisher: "Studio Core",
      type: "provider",
      status: "enabled",
      signed: true,
      verified: true,
      installed_at: "2026-01-03T00:00:00Z",
      counts: {
        permissions: 1,
        capabilities: 1,
        provider_ids: 1,
        ui_contributions: 0,
        dependencies: 0,
      },
    });
  });

  it("skips installations with no recorded install time (agreeing with the feed)", () => {
    const board = deriveWorkspaceExtensions(seeds);
    expect(board.total).toBe(3);
    expect((board.extensions ?? []).some((row) => row.manifest_id === "ext-no-time")).toBe(false);
    expect((board.by_type ?? []).find((bucket) => bucket.type === "runtime")?.count).toBe(0);
  });

  it("bounds only the page: total and breakdowns describe the whole scope", () => {
    const board = deriveWorkspaceExtensions(seeds, { limit: 2 });
    expect((board.extensions ?? []).map((row) => row.manifest_id)).toEqual([
      "ext-provider",
      "ext-capability",
    ]);
    expect(board.total).toBe(3);
    expect(board.by_status?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(3);
    expect(board.by_type?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(3);
  });

  it("filters by canonical extension type with zero-filled buckets for the others", () => {
    const board = deriveWorkspaceExtensions(seeds, { type: "provider" });
    expect((board.extensions ?? []).map((row) => row.manifest_id)).toEqual(["ext-provider"]);
    expect(board.total).toBe(1);
    expect(board.by_type).toEqual(
      zeroTypes.map((bucket) => (bucket.type === "provider" ? { type: "provider", count: 1 } : bucket)),
    );
  });

  it("filters by canonical lifecycle status", () => {
    const board = deriveWorkspaceExtensions(seeds, { status: "disabled" });
    expect((board.extensions ?? []).map((row) => row.manifest_id)).toEqual(["ext-ui"]);
    expect(board.total).toBe(1);
    expect(board.by_status).toEqual(
      zeroStatuses.map((bucket) => (bucket.status === "disabled" ? { status: "disabled", count: 1 } : bucket)),
    );
  });

  it("combines type, status and limit filters", () => {
    const board = deriveWorkspaceExtensions(seeds, { type: "provider", status: "enabled", limit: 1 });
    expect((board.extensions ?? []).map((row) => row.manifest_id)).toEqual(["ext-provider"]);
    expect(board.total).toBe(1);
  });

  it("returns a zero-filled empty board for an empty scope (never an error)", () => {
    const board = deriveWorkspaceExtensions({ extensions: [], now: NOW });
    expect(board.extensions).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_status).toEqual(zeroStatuses);
    expect(board.by_type).toEqual(zeroTypes);
    expect(board.generated_at).toBe(NOW);
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_EXTENSIONS_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceExtensionsBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceExtensionsBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceExtensionsBoardArgs({ type: "provider", status: "enabled", limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { type: "not-a-type" as "provider" },
    { status: "not-a-status" as "enabled" },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceExtensionsBoardArgs(bad)).toThrowError(ApiError);
    try {
      validateWorkspaceExtensionsBoardArgs(bad);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceExtensionsBoardQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceExtensionsBoardQueryParams()).toEqual({
      type: undefined,
      status: undefined,
      limit: undefined,
    });
    const options: WorkspaceExtensionsBoardOptions = { type: "ui", status: "disabled", limit: 5 };
    expect(workspaceExtensionsBoardQueryParams(options)).toEqual({
      type: "ui",
      status: "disabled",
      limit: 5,
    });
  });
});

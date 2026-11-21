import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { ASSETS, PROJECTS } from "./mock/data";
import {
  deriveAssetExports,
  deriveProjectExports,
  validateExportAssetArgs,
  validateExportProjectArgs,
  type ExportSeeds,
} from "./exports";

const SEEDS: ExportSeeds = { assets: ASSETS, projects: PROJECTS };
const film = PROJECTS.find((project) => project.name.startsWith("Moonshot")) ?? PROJECTS[0]!;
const published = ASSETS.find(
  (asset) => asset.project_id === film.id && asset.storage.key.includes("/Publish/"),
)!;
const unfilteredProjectWithNoPublishes = PROJECTS.find(
  (project) => !ASSETS.some((asset) => asset.project_id === project.id && asset.storage.key.includes("/Publish/")),
);

describe("export-path derivation", () => {
  it("derives published-asset rows with both engine targets and stable ids", () => {
    const rows = deriveProjectExports(film.id, SEEDS);
    expect(rows.length).toBeGreaterThan(0);
    const ids = rows.map((row) => row.asset_id);
    expect(ids).toEqual([...ids].sort());
    for (const row of rows) {
      expect(row.source_key).toContain("/Publish/");
      expect(row.targets.map((target) => target.target)).toEqual(["unreal", "blender"]);
      expect(row.targets[0]?.label).toBe("Unreal Engine");
      expect(row.targets[1]?.label).toBe("Blender");
      expect(row.targets[0]?.path).toMatch(/^Content\/Studio\//);
      expect(row.targets[1]?.path).toMatch(/^\/\/exports\//);
    }
  });

  it("marks seeded published bytes as present and readiness by asset type", () => {
    const rows = deriveProjectExports(film.id, SEEDS);
    expect(rows.every((row) => row.targets.every((target) => target.source_exists))).toBe(true);
    const video = rows.find((row) => row.asset_type === "video");
    expect(video?.targets[0]?.ready).toBe(true);
    expect(video?.targets[1]?.ready).toBe(false);
    const lora = rows.find((row) => row.asset_type === "lora");
    expect(lora?.targets[0]?.ready).toBe(false);
    expect(lora?.targets[1]?.ready).toBe(false);
  });

  it("yields a single asset's row and undefined for an unknown asset", () => {
    const rows = deriveAssetExports(published.id, SEEDS);
    expect(rows).toHaveLength(1);
    expect(rows?.[0]?.asset_id).toBe(published.id);
    expect(deriveAssetExports("00000000-0000-4000-8000-000000000000", SEEDS)).toBeUndefined();
  });

  it("returns an empty feed for a project with no published assets and 404s for an unknown project", () => {
    if (unfilteredProjectWithNoPublishes) {
      expect(deriveProjectExports(unfilteredProjectWithNoPublishes.id, SEEDS)).toEqual([]);
    }
    expect(() => deriveProjectExports("00000000-0000-4000-8000-000000000000", SEEDS)).toThrowError(
      ApiError,
    );
    try {
      deriveProjectExports("00000000-0000-4000-8000-000000000000", SEEDS);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });

  it("mirrors router UUID validation for both project and asset ids", () => {
    expect(() => validateExportProjectArgs(film.id)).not.toThrow();
    expect(() => validateExportAssetArgs(published.id)).not.toThrow();
    for (const bad of ["not-a-uuid", "", "123"]) {
      expect(() => validateExportProjectArgs(bad)).toThrowError(ApiError);
      expect(() => validateExportAssetArgs(bad)).toThrowError(ApiError);
    }
    try {
      validateExportProjectArgs("not-a-uuid");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

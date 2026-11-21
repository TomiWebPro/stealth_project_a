/**
 * Authoritative engine export-path derivation + query helpers.
 *
 * The backend (`GET /projects/{project_id}/exports` and
 * `GET /assets/{asset_id}/exports`, C14) projects one `ExportRow` per published
 * asset — an asset whose storage key contains `/Publish/` — from the
 * authoritative asset/project stores (no second index). Each row carries the
 * deterministic Unreal/Blender path convention also used by the provisional
 * UI helper, plus a `source_exists` flag for whether the published bytes are
 * present. `lib/exports` reproduces that derivation over the same seeds so
 * mock mode stays at feature parity with live mode and the parity guard can
 * drive both transports over identical data.
 *
 * The backend models (`ExportRow` / `ExportTargetInfo`) are router-local rather
 * than published schemas, so their wire shape is declared here (in `lib`, not
 * `types`) and uses the exact snake_case field names the routers emit.
 */

import { ApiError } from "../api/client";
import type { Asset, AssetType, Project } from "./types";

export type ExportTarget = "unreal" | "blender";

export interface ExportTargetInfo {
  readonly target: ExportTarget;
  readonly label: string;
  readonly path: string;
  readonly ready: boolean;
  readonly source_exists: boolean;
}

export interface ExportRow {
  readonly asset_id: string;
  readonly asset_name: string;
  readonly asset_type: AssetType;
  readonly source_key: string;
  readonly targets: readonly ExportTargetInfo[];
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface ExportSeeds {
  readonly assets: readonly Asset[];
  readonly projects: readonly Project[];
}

const TARGET_LABEL: Readonly<Record<ExportTarget, string>> = {
  unreal: "Unreal Engine",
  blender: "Blender",
};
const UNREAL_READY: ReadonlySet<string> = new Set(["video", "image", "splat"]);
const BLENDER_READY: ReadonlySet<string> = new Set(["image", "splat", "scene"]);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Mirror the router's UUID path validation so mock and live fail identically. */
export function validateExportProjectArgs(projectId: string): void {
  if (!UUID_PATTERN.test(projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
}

/** Mirror the router's UUID path validation so mock and live fail identically. */
export function validateExportAssetArgs(assetId: string): void {
  if (!UUID_PATTERN.test(assetId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid asset id.",
      details: [{ field: "asset_id", message: "asset_id must be a valid UUID" }],
    });
  }
}

function slug(value: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned || "asset";
}

function basename(key: string): string {
  const segment = key.split("/").pop() ?? key;
  return segment.replace(/\.[^.]+$/, "").replace(/_v\d+$/i, "");
}

function typeFolder(type: AssetType): string {
  if (type === "video") return "Video";
  if (type === "splat") return "Splat";
  return "Image";
}

/**
 * Derive the export rows for one project exactly as the backend service does:
 * published assets first (storage key contains `/Publish/`), deterministic
 * slug/name/version paths, sorted by asset id. `source_exists` treats a publish
 * receipt as the local signal that the published bytes are present (all
 * seeded published assets carry one). An unknown project throws a normalized
 * 404, matching the backend `get_or_raise`.
 */
export function deriveProjectExports(
  projectId: string,
  seeds: ExportSeeds,
): readonly ExportRow[] {
  const project = seeds.projects.find((candidate) => candidate.id === projectId);
  if (!project) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${projectId}' was not found.`,
    });
  }
  const projectSlug = slug(project.name);
  const rows = seeds.assets
    .filter((asset) => asset.project_id === projectId && asset.storage.key.includes("/Publish/"))
    .map((asset): ExportRow => {
      const name = slug(basename(asset.storage.key));
      const folder = typeFolder(asset.type);
      const version = typeof asset.version === "number" ? asset.version : 1;
      const sourceExists = asset.metadata?.["publish_receipt"] !== undefined;
      return {
        asset_id: asset.id,
        asset_name: asset.name,
        asset_type: asset.type,
        source_key: asset.storage.key,
        targets: [
          {
            target: "unreal",
            label: TARGET_LABEL.unreal,
            path: `Content/Studio/${projectSlug}/${folder}/${name}_v${version}`,
            ready: UNREAL_READY.has(asset.type),
            source_exists: sourceExists,
          },
          {
            target: "blender",
            label: TARGET_LABEL.blender,
            path: `//exports/${projectSlug}/${folder}/${name}_v${version}`,
            ready: BLENDER_READY.has(asset.type),
            source_exists: sourceExists,
          },
        ],
      };
    })
    .sort((a, b) => a.asset_id.localeCompare(b.asset_id));
  return rows;
}

/**
 * Derive the export row(s) for a single asset. An unknown asset resolves to
 * `undefined` (the live client maps the router's 404 to undefined), while the
 * rows themselves are the project-scoped derivation filtered to that asset.
 */
export function deriveAssetExports(
  assetId: string,
  seeds: ExportSeeds,
): readonly ExportRow[] | undefined {
  const asset = seeds.assets.find((candidate) => candidate.id === assetId);
  if (!asset) return undefined;
  return deriveProjectExports(asset.project_id, seeds).filter((row) => row.asset_id === assetId);
}

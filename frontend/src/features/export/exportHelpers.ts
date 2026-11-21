/**
 * Display models for the authoritative engine export paths (C14/C323/C324
 * follow-up). `ExportRow` is the router-local wire shape declared in
 * `lib/exports` (snake_case); every value rendered by `ExportPanel` is derived
 * here so JSX stays free of inline derivation and mock/live transports render
 * identically. All helpers tolerate an undefined payload so loading/error and
 * empty states stay render-safe.
 */

import type { ExportRow, ExportTarget } from "../../lib/exports";
import type { BadgeTone } from "../../ui/Badge";

export type { ExportTarget } from "../../lib/exports";

export interface ExportTargetDisplay {
  readonly target: ExportTarget;
  readonly label: string;
  readonly path: string;
  readonly ready: boolean;
  readonly sourceExists: boolean;
  readonly tone: BadgeTone;
  readonly statusLabel: string;
  readonly sourceLabel: string;
}

export interface ExportDisplayRow {
  readonly assetId: string;
  readonly assetIdLabel: string;
  readonly assetName: string;
  readonly assetTypeLabel: string;
  readonly sourceKey: string;
  readonly targets: readonly ExportTargetDisplay[];
  readonly readyCount: number;
}

export const EXPORT_TARGET_FILTERS = [
  { id: "all", label: "All" },
  { id: "unreal", label: "Unreal" },
  { id: "blender", label: "Blender" },
] as const;

export type ExportTargetFilter = (typeof EXPORT_TARGET_FILTERS)[number]["id"];

/** Short, human-friendly label for an asset UUID in a compact header. */
export function shortAssetId(id: string): string {
  if (!id) return "—";
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

/** Human-friendly asset-type label, falling back to a capitalised token. */
export function assetTypeLabel(type: string): string {
  if (!type) return "asset";
  return type.charAt(0).toUpperCase() + type.slice(1);
}

/** Badge status for one target: compatibility first, then published-byte signal. */
export function targetStatusLabel(ready: boolean, sourceExists: boolean): string {
  if (!ready) return "unsupported";
  return sourceExists ? "ready" : "missing source";
}

/** Tone for a target status badge. */
export function targetTone(ready: boolean, sourceExists: boolean): BadgeTone {
  if (!ready) return "neutral";
  return sourceExists ? "success" : "warning";
}

/** Compact label describing whether published bytes are present for a target. */
export function targetSourceLabel(sourceExists: boolean): string {
  return sourceExists ? "source present" : "source missing";
}

/** Derive all display fields for one authoritative export target. */
export function exportTargetDisplay(target: {
  readonly target: ExportTarget;
  readonly label: string;
  readonly path: string;
  readonly ready: boolean;
  readonly source_exists: boolean;
}): ExportTargetDisplay {
  return {
    target: target.target,
    label: target.label,
    path: target.path,
    ready: target.ready,
    sourceExists: target.source_exists,
    tone: targetTone(target.ready, target.source_exists),
    statusLabel: targetStatusLabel(target.ready, target.source_exists),
    sourceLabel: targetSourceLabel(target.source_exists),
  };
}

/** Derive all display fields for one authoritative export row. */
export function exportDisplayRow(row: ExportRow): ExportDisplayRow {
  const targets = row.targets.map(exportTargetDisplay);
  return {
    assetId: row.asset_id,
    assetIdLabel: shortAssetId(row.asset_id),
    assetName: row.asset_name,
    assetTypeLabel: assetTypeLabel(row.asset_type),
    sourceKey: row.source_key,
    targets,
    readyCount: targets.filter((target) => target.ready && target.sourceExists).length,
  };
}

/** Filter and derive authoritative rows for display (never mutates the input). */
export function exportDisplayRows(
  rows: readonly ExportRow[] | undefined,
  filter: ExportTargetFilter,
): readonly ExportDisplayRow[] {
  return (rows ?? [])
    .map(exportDisplayRow)
    .map((row) => ({
      ...row,
      targets: row.targets.filter(
        (target) => filter === "all" || target.target === filter,
      ),
    }));
}

/** Count of ready-and-present targets across every authoritative row. */
export function exportReadyCount(rows: readonly ExportRow[] | undefined): number {
  return (rows ?? []).reduce(
    (total, row) =>
      total + row.targets.filter((target) => target.ready && target.source_exists).length,
    0,
  );
}

/** One-line summary for the panel header. */
export function exportSummaryLabel(rows: readonly ExportRow[] | undefined): string {
  if (!rows || rows.length === 0) return "No published assets to export";
  const targets = new Set(
    rows.flatMap((row) =>
      row.targets
        .filter((target) => target.ready && target.source_exists)
        .map((target) => target.target),
    ),
  );
  const ready = Array.from(targets).sort().join(", ");
  return `${rows.length} published asset${rows.length === 1 ? "" : "s"} · ${
    ready || "no ready targets"
  }`;
}

/** True when the authoritative feed carries at least one published asset. */
export function hasExportRows(rows: readonly ExportRow[] | undefined): boolean {
  return Boolean(rows && rows.length > 0);
}

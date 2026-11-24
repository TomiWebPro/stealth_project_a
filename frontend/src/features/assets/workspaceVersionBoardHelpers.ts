/**
 * Display models for the authoritative workspace version board (C616 backend /
 * C620 mocks / C618 CI follow-up). Every value rendered by
 * `WorkspaceVersionBoardPanel` is derived here from the raw
 * `WorkspaceVersionBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Asset-type labels/tones, `vN` version labels,
 * short creator ids and whole-asset version counts come from the canonical
 * asset/version helpers, and the ascending `by_version` order mirrors
 * `lib/versionStats` — so this view cannot drift from `/versions/stats` or the
 * canonical `/assets/{asset_id}/versions/{version}/overview` each row reuses.
 */

import type { WorkspaceVersionBoardOptions } from "../../lib/workspaceVersions";
import type {
  AssetType,
  VersionNumberCount,
  WorkspaceVersionBoard,
  WorkspaceVersionRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { assetTypeTone, formatRelative } from "../home/format";
import { assetTypeLabel } from "./assetStatsHelpers";
import { versionNumberLabel } from "./versionStatsHelpers";
import {
  versionOverviewActorLabel,
  versionOverviewVersionLabel,
} from "./versionOverviewHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_VERSION_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Hook query options from the active project scope and page size. */
export function buildWorkspaceVersionBoardOptions(
  projectId?: string,
  limit: number = 20,
): WorkspaceVersionBoardOptions {
  return {
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined | null): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  if (/[^aeiou]y$/.test(noun)) return `${value} ${noun.slice(0, -1)}ies`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/**
 * Compact whole-asset count line derived from the canonical single-version
 * overview counts. Both buckets are shown (they are never bounded by the page)
 * and a missing row renders as an entirely zero-filled line.
 */
export function workspaceVersionBoardCountsLabel(row?: WorkspaceVersionRow): string {
  return [
    plural(count(row?.counts?.asset_versions), "version"),
    plural(count(row?.counts?.revisions), "revision"),
  ].join(" · ");
}

/** Render-ready row for one asset version on the board. */
export interface WorkspaceVersionBoardRowModel {
  readonly id: string;
  readonly assetId: string;
  readonly assetName: string;
  readonly assetType: AssetType;
  readonly typeLabel: string;
  readonly typeTone: BadgeTone;
  readonly projectId: string;
  readonly projectName: string;
  readonly versionLabel: string;
  readonly latestLabel: string;
  readonly latestTone: BadgeTone;
  readonly creatorLabel: string;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspaceVersionBoardRows(
  board?: WorkspaceVersionBoard,
  now: number = Date.now(),
): readonly WorkspaceVersionBoardRowModel[] {
  const versions: readonly WorkspaceVersionRow[] = board?.versions ?? [];
  return versions.map((row) => {
    const latest = row.is_latest === true;
    return {
      id: `${row.asset_id}:${row.version}`,
      assetId: row.asset_id,
      assetName: row.asset_name?.trim() || "Untitled asset",
      assetType: row.asset_type,
      typeLabel: assetTypeLabel(row.asset_type),
      typeTone: assetTypeTone(row.asset_type),
      projectId: row.project_id,
      projectName: row.project_name?.trim() || "Unknown project",
      versionLabel: versionOverviewVersionLabel(row.version),
      latestLabel: latest ? "Latest" : "Earlier",
      latestTone: latest ? "success" : "neutral",
      creatorLabel: versionOverviewActorLabel(row.created_by),
      countsLabel: workspaceVersionBoardCountsLabel(row),
      timestamp: row.created_at,
      relativeTime: formatRelative(row.created_at, now),
    };
  });
}

export interface WorkspaceVersionBoardBreakdownChip {
  readonly key: number;
  readonly label: string;
  readonly count: number;
}

/**
 * Ascending version-number breakdown describing the whole filtered scope.
 * Unlike domain enums, version numbers are open-ended (v1, v2, …), so the
 * canonical buckets are rendered as returned rather than padded to a fixed set.
 */
export function workspaceVersionBoardVersionBreakdown(
  board?: WorkspaceVersionBoard,
): readonly WorkspaceVersionBoardBreakdownChip[] {
  const buckets = board?.by_version ?? [];
  return buckets
    .filter(
      (bucket): bucket is VersionNumberCount =>
        Boolean(bucket) && Number.isFinite(bucket.version) && Number.isFinite(bucket.count),
    )
    .sort((a, b) => a.version - b.version)
    .map((bucket) => ({
      key: bucket.version,
      label: versionNumberLabel(bucket.version),
      count: count(bucket.count),
    }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceVersionBoardSummary(
  rows: readonly WorkspaceVersionBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No asset versions";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "version")} in scope · latest: ${rows[0]?.assetName ?? "—"} ${rows[0]?.versionLabel ?? ""}`.trim();
}

/** True when the snapshot carries any version record (whole-scope count wins). */
export function hasWorkspaceVersionBoardData(board?: WorkspaceVersionBoard): boolean {
  return count(board?.total) > 0 || (board?.versions?.length ?? 0) > 0;
}

/** Scope-aware empty-state copy for the board. */
export function workspaceVersionBoardEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Version records for assets in this project will appear here."
    : "Asset version records will appear here as assets are registered and revised.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceVersionBoardGeneratedAtLabel(
  board?: WorkspaceVersionBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

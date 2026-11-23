/**
 * Display models for the authoritative workspace asset board (C588/C590/C591
 * follow-up). Every value rendered by `WorkspaceAssetBoardPanel` is derived here
 * from the raw `WorkspaceAssetBoard` payload so loading/error/missing/empty/
 * populated states stay consistent across mock and live transports and the JSX
 * stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Type/status labels, tones and the zero-filled
 * breakdown orders are reused from the canonical asset helpers and the
 * `/workspace/assets` contract literals, so this view cannot drift from the
 * assets browser, `/assets/{id}/overview` or `/assets/stats`.
 */

import { ASSET_STATUSES, ASSET_TYPES } from "../../lib/assetStats";
import type { WorkspaceAssetBoardOptions } from "../../lib/workspaceAssets";
import { DEFAULT_WORKSPACE_ASSET_BOARD_LIMIT } from "../../lib/workspaceAssets";
import type {
  AssetOverviewCounts,
  AssetStatus,
  AssetType,
  WorkspaceAssetBoard,
  WorkspaceAssetRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  assetStatusLabel,
  assetStatusTone,
  assetTypeLabel,
} from "../assets/assetStatsHelpers";
import { assetTypeTone } from "../home/format";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_ASSET_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Type chips offered above the board; `undefined` means "all types". */
export const WORKSPACE_ASSET_BOARD_TYPE_FILTERS: readonly (AssetType | undefined)[] = [
  undefined,
  ...ASSET_TYPES,
];

/** Status chips offered above the board; `undefined` means "all statuses". */
export const WORKSPACE_ASSET_BOARD_STATUS_FILTERS: readonly (AssetStatus | undefined)[] = [
  undefined,
  ...ASSET_STATUSES,
];

/** Hook query options from the active filters and page size. */
export function buildWorkspaceAssetBoardOptions(
  type?: AssetType,
  status?: AssetStatus,
  projectId?: string,
  limit: number = DEFAULT_WORKSPACE_ASSET_BOARD_LIMIT,
): WorkspaceAssetBoardOptions {
  return {
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/** Friendly label for a filter chip (`undefined` is the unfiltered "All" chip). */
export function workspaceAssetBoardTypeChipLabel(type: AssetType | undefined): string {
  return type ? assetTypeLabel(type) : "All";
}

export function workspaceAssetBoardStatusChipLabel(status: AssetStatus | undefined): string {
  return status ? assetStatusLabel(status) : "All";
}

/** `vN` badge label for the current asset version (defensive for bad values). */
export function workspaceAssetBoardVersionLabel(version: number): string {
  return Number.isInteger(version) && version >= 1 ? `v${version}` : "v?";
}

export interface WorkspaceAssetBoardPublishedBadge {
  readonly label: string;
  readonly tone: BadgeTone;
}

/** Published badge derived from the row's receipt flag. */
export function workspaceAssetBoardPublished(row?: WorkspaceAssetRow): WorkspaceAssetBoardPublishedBadge {
  return row?.published
    ? { label: "Published", tone: "success" }
    : { label: "Unpublished", tone: "neutral" };
}

/** Compact cross-domain count line for one board row (canonical overview counts). */
export function workspaceAssetBoardCountsLabel(row?: WorkspaceAssetRow): string {
  const counts: AssetOverviewCounts | undefined = row?.counts;
  return [
    plural(count(counts?.versions), "version"),
    plural(count(counts?.upstream) + count(counts?.downstream), "lineage link"),
    plural(count(counts?.comments), "comment"),
    plural(count(counts?.tags), "tag"),
  ].join(" · ");
}

export interface WorkspaceAssetBoardRowModel {
  readonly id: string;
  readonly assetId: string;
  readonly projectId: string;
  readonly name: string;
  readonly projectName: string;
  readonly type: AssetType;
  readonly typeLabel: string;
  readonly typeTone: BadgeTone;
  readonly status: AssetStatus;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone;
  readonly versionLabel: string;
  readonly published: WorkspaceAssetBoardPublishedBadge;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspaceAssetBoardRows(
  board?: WorkspaceAssetBoard,
  now: number = Date.now(),
): readonly WorkspaceAssetBoardRowModel[] {
  const assets: readonly WorkspaceAssetRow[] = board?.assets ?? [];
  return assets.map((row) => ({
    id: row.asset_id,
    assetId: row.asset_id,
    projectId: row.project_id,
    name: row.asset_name?.trim() || "Unnamed asset",
    projectName: row.project_name?.trim() || "Unknown project",
    type: row.asset_type,
    typeLabel: assetTypeLabel(row.asset_type),
    typeTone: assetTypeTone(row.asset_type) ?? "neutral",
    status: row.status,
    statusLabel: assetStatusLabel(row.status),
    statusTone: assetStatusTone(row.status),
    versionLabel: workspaceAssetBoardVersionLabel(row.version),
    published: workspaceAssetBoardPublished(row),
    countsLabel: workspaceAssetBoardCountsLabel(row),
    timestamp: row.created_at,
    relativeTime: formatRelative(row.created_at, now),
  }));
}

export interface WorkspaceAssetBoardBreakdownChip {
  readonly key: AssetType | AssetStatus;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled type breakdown describing the whole filtered scope. */
export function workspaceAssetBoardTypeBreakdown(
  board?: WorkspaceAssetBoard,
): readonly WorkspaceAssetBoardBreakdownChip[] {
  const buckets = board?.by_type ?? [];
  return ASSET_TYPES.map((type) => ({
    key: type,
    label: assetTypeLabel(type),
    count: count(buckets.find((bucket) => bucket.type === type)?.count),
    tone: assetTypeTone(type) ?? "neutral",
  }));
}

/** Zero-filled status breakdown describing the whole filtered scope. */
export function workspaceAssetBoardStatusBreakdown(
  board?: WorkspaceAssetBoard,
): readonly WorkspaceAssetBoardBreakdownChip[] {
  const buckets = board?.by_status ?? [];
  return ASSET_STATUSES.map((status) => ({
    key: status,
    label: assetStatusLabel(status),
    count: count(buckets.find((bucket) => bucket.status === status)?.count),
    tone: assetStatusTone(status),
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceAssetBoardSummary(
  rows: readonly WorkspaceAssetBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No assets";
  const scope = count(total ?? rows.length);
  const published = rows.filter((row) => row.published.label === "Published").length;
  return `${plural(scope, "asset")} in scope · ${published}/${rows.length} published · latest: ${rows[0]?.name ?? "—"}`;
}

/** True when the snapshot carries any asset (the whole-scope count is authoritative). */
export function hasWorkspaceAssetBoardData(board?: WorkspaceAssetBoard): boolean {
  return count(board?.total) > 0 || (board?.assets?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceAssetBoardEmptyDescription(filtered: boolean): string {
  return filtered
    ? "No assets match these filters. Try a different type or status, or clear them."
    : "Assets will appear here as they are registered in the studio.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceAssetBoardGeneratedAtLabel(
  board?: WorkspaceAssetBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}


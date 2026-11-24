/**
 * Display models for the authoritative workspace publish board (C609 backend /
 * C608 mocks / C610 CI follow-up). Every value rendered by
 * `WorkspacePublishBoardPanel` is derived here from the raw
 * `WorkspacePublishBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Asset-type labels/tones, byte and recency
 * formatting and the version label come from the canonical asset/publish
 * helpers, and the zero-filled type order mirrors the `ASSET_TYPES` literal
 * behind `/workspace/publishes` — so this view cannot drift from
 * `/publishes/{asset_id}/overview` or `/publishes` (each board row reuses the
 * single-publication overview derivation).
 */

import { ASSET_TYPES } from "../../lib/assetStats";
import type { WorkspacePublishBoardOptions } from "../../lib/workspacePublishes";
import type {
  AssetType,
  PublishOverviewCounts,
  WorkspacePublishBoard,
  WorkspacePublishRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { assetTypeTone, formatRelative } from "../home/format";
import { assetTypeLabel } from "./assetStatsHelpers";
import { formatByteSize, publishVersionLabel } from "./publishStatsHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_PUBLISH_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Asset-type chips offered above the board; `undefined` means "all types". */
export const WORKSPACE_PUBLISH_BOARD_TYPE_FILTERS: readonly (AssetType | undefined)[] = [
  undefined,
  ...ASSET_TYPES,
];

/** Hook query options from the active type filter, project scope and page size. */
export function buildWorkspacePublishBoardOptions(
  type?: AssetType,
  projectId?: string,
  limit: number = 20,
): WorkspacePublishBoardOptions {
  return {
    ...(type ? { type } : {}),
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

/** Friendly label for a filter chip (`undefined` is the unfiltered "All" chip). */
export function workspacePublishBoardTypeChipLabel(type: AssetType | undefined): string {
  return type ? assetTypeLabel(type) : "All";
}

/**
 * Compact per-publication count line derived from the canonical single-publication
 * overview counts. All three buckets are shown (they are never bounded by the
 * page) and a missing row renders as an entirely zero-filled line.
 */
export function workspacePublishBoardCountsLabel(row?: WorkspacePublishRow): string {
  const counts: PublishOverviewCounts | undefined = row?.counts;
  return [
    plural(count(counts?.project_published), "project publish"),
    `${formatByteSize(counts?.project_bytes)} in project`,
    plural(count(counts?.total_published), "total publish"),
  ].join(" · ");
}

/** Render-ready row for one publication on the board. */
export interface WorkspacePublishBoardRowModel {
  readonly id: string;
  readonly assetId: string;
  readonly assetName: string;
  readonly assetType: AssetType;
  readonly typeLabel: string;
  readonly typeTone: BadgeTone;
  readonly projectId: string;
  readonly projectName: string;
  readonly versionLabel: string;
  readonly sizeLabel: string;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspacePublishBoardRows(
  board?: WorkspacePublishBoard,
  now: number = Date.now(),
): readonly WorkspacePublishBoardRowModel[] {
  const publishes: readonly WorkspacePublishRow[] = board?.publishes ?? [];
  return publishes.map((row) => {
    const version = row.version;
    return {
      id: row.asset_id,
      assetId: row.asset_id,
      assetName: row.asset_name?.trim() || "Untitled asset",
      assetType: row.asset_type,
      typeLabel: assetTypeLabel(row.asset_type),
      typeTone: assetTypeTone(row.asset_type) ?? "neutral",
      projectId: row.project_id,
      projectName: row.project_name?.trim() || "Unknown project",
      versionLabel: Number.isInteger(version) && version >= 1 ? publishVersionLabel(version) : "v?",
      sizeLabel: formatByteSize(row.size_bytes),
      countsLabel: workspacePublishBoardCountsLabel(row),
      timestamp: row.published_at,
      relativeTime: formatRelative(row.published_at, now),
    };
  });
}

export interface WorkspacePublishBoardBreakdownChip {
  readonly key: AssetType;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled asset-type breakdown describing the whole filtered scope. */
export function workspacePublishBoardTypeBreakdown(
  board?: WorkspacePublishBoard,
): readonly WorkspacePublishBoardBreakdownChip[] {
  const buckets = board?.by_type ?? [];
  return ASSET_TYPES.map((type) => ({
    key: type,
    label: assetTypeLabel(type),
    count: count(buckets.find((bucket) => bucket?.type === type)?.count),
    tone: assetTypeTone(type) ?? "neutral",
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspacePublishBoardSummary(
  rows: readonly WorkspacePublishBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No published deliverables";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "published deliverable")} in scope · latest: ${rows[0]?.assetName ?? "—"}`;
}

/** True when the snapshot carries any publication (the whole-scope count is authoritative). */
export function hasWorkspacePublishBoardData(board?: WorkspacePublishBoard): boolean {
  return count(board?.total) > 0 || (board?.publishes?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspacePublishBoardEmptyDescription(
  typeFiltered: boolean,
  projectScoped: boolean,
): string {
  if (typeFiltered) {
    return "No publications match this type filter. Try a different type or clear it.";
  }
  return projectScoped
    ? "Publish receipts for assets in this project will appear here."
    : "Publish receipts will appear here as assets are published to the Publish folder.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspacePublishBoardGeneratedAtLabel(
  board?: WorkspacePublishBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

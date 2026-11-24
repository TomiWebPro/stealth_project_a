/**
 * Display models for the authoritative workspace lineage board (C619 backend /
 * C657 mocks follow-up). Every value rendered by `WorkspaceLineageBoardPanel`
 * is derived here from the raw `WorkspaceLineageBoard` payload so loading,
 * error, missing, empty and populated states stay consistent across mock and
 * live transports and the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Each board row is composed from the canonical
 * single-relationship overview derivation, so the type badge/label and the
 * overview count block reuse the canonical lineage feed/stats/overview helpers
 * and cannot drift from `/lineage/feed`, `/lineage/stats` or
 * `/lineage/{relationship_id}/overview`. The zero-filled `by_type` breakdown
 * iterates the canonical literal order from `lib/lineageStats`, matching the
 * board contract in `lib/workspaceLineage`.
 */

import { LINEAGE_RELATIONSHIP_TYPES } from "../../lib/lineageStats";
import {
  DEFAULT_WORKSPACE_LINEAGE_BOARD_LIMIT,
  type WorkspaceLineageBoardOptions,
} from "../../lib/workspaceLineage";
import type {
  AssetType,
  LineageOverviewCounts,
  RelationshipType,
  WorkspaceLineageBoard,
  WorkspaceLineageRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { lineageTargetKnown } from "./lineageFeedHelpers";
import { lineageTypeLabel, lineageTypeTone } from "./lineageStatsHelpers";

/** Stable display names the backend uses when an endpoint/project is missing. */
const UNKNOWN_ASSET_LABEL = "Unknown asset";
const UNKNOWN_PROJECT_LABEL = "Unknown project";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_LINEAGE_BOARD_LIMITS: readonly number[] = [10, 25, 50];

/** Hook query options from the active project scope and page size. */
export function buildWorkspaceLineageBoardOptions(
  projectId: string | undefined,
  limit: number = DEFAULT_WORKSPACE_LINEAGE_BOARD_LIMIT,
): WorkspaceLineageBoardOptions {
  return {
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

function quantity(value: unknown, singular: string, plural: string): string {
  const n = count(value);
  return `${n} ${n === 1 ? singular : plural}`;
}

function displayName(value: string, fallback: string): string {
  return typeof value === "string" && value.trim() !== "" ? value : fallback;
}

/** The canonical overview count block as one compact line for a board row. */
export function workspaceLineageBoardCountsLabel(counts?: LineageOverviewCounts): string {
  return [
    quantity(counts?.source_upstream, "upstream", "upstream"),
    quantity(counts?.source_downstream, "downstream", "downstream"),
    quantity(counts?.source_types, "link type", "link types"),
    quantity(counts?.project_relationships, "project link", "project links"),
  ].join(" · ");
}

/** Zero-filled copy of the canonical overview count block for a board row. */
export function workspaceLineageBoardCounts(counts?: LineageOverviewCounts): LineageOverviewCounts {
  return {
    source_upstream: count(counts?.source_upstream),
    source_downstream: count(counts?.source_downstream),
    source_types: count(counts?.source_types),
    project_relationships: count(counts?.project_relationships),
  };
}

/** Render-ready row for one typed asset relationship in the board. */
export interface WorkspaceLineageBoardRowModel {
  readonly id: string;
  readonly fromAssetId: string;
  readonly fromAssetName: string;
  readonly fromAssetType: AssetType;
  readonly toAssetId: string;
  readonly toAssetName: string;
  readonly toAssetType: AssetType | null;
  readonly hasTarget: boolean;
  readonly projectId: string;
  readonly projectName: string;
  readonly type: RelationshipType;
  readonly typeLabel: string;
  readonly typeTone: BadgeTone;
  readonly timestamp: string;
  readonly relativeTime: string;
  readonly counts: LineageOverviewCounts;
  readonly countsLabel: string;
}

/** Map the canonical (already newest-first) board page into render-ready rows. */
export function workspaceLineageBoardRows(
  board?: WorkspaceLineageBoard,
  now: number = Date.now(),
): readonly WorkspaceLineageBoardRowModel[] {
  const rows: readonly WorkspaceLineageRow[] = board?.relationships ?? [];
  const seen = new Set<string>();
  const result: WorkspaceLineageBoardRowModel[] = [];
  for (const row of rows) {
    if (!row || typeof row.id !== "string" || !row.id || seen.has(row.id)) continue;
    seen.add(row.id);
    const fromAssetName = displayName(row.from_asset_name, UNKNOWN_ASSET_LABEL);
    const toAssetName = displayName(row.to_asset_name, UNKNOWN_ASSET_LABEL);
    const counts = workspaceLineageBoardCounts(row.counts);
    result.push({
      id: row.id,
      fromAssetId: row.from_asset_id,
      fromAssetName,
      fromAssetType: row.from_asset_type,
      toAssetId: row.to_asset_id,
      toAssetName,
      toAssetType: row.to_asset_type ?? null,
      hasTarget: lineageTargetKnown(toAssetName),
      projectId: row.project_id,
      projectName: displayName(row.project_name, UNKNOWN_PROJECT_LABEL),
      type: row.type,
      typeLabel: lineageTypeLabel(row.type),
      typeTone: lineageTypeTone(row.type),
      timestamp: row.created_at,
      relativeTime: formatRelative(row.created_at, now),
      counts,
      countsLabel: workspaceLineageBoardCountsLabel(counts),
    });
  }
  return result;
}

/** One chip in the zero-filled whole-scope relationship-type breakdown. */
export interface WorkspaceLineageBoardBreakdownChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled per-type breakdown describing the whole filtered scope. */
export function workspaceLineageBoardTypeBreakdown(
  board?: WorkspaceLineageBoard,
): readonly WorkspaceLineageBoardBreakdownChip[] {
  const buckets: readonly { type: string; count: number }[] = board?.by_type ?? [];
  return LINEAGE_RELATIONSHIP_TYPES.map((type) => ({
    key: type,
    label: lineageTypeLabel(type),
    count: count(buckets.find((bucket) => bucket?.type === type)?.count),
    tone: lineageTypeTone(type),
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceLineageBoardSummary(
  rows: readonly WorkspaceLineageBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No relationships on the board";
  const scope = count(total ?? rows.length);
  const latest = rows[0];
  return `${quantity(scope, "relationship", "relationships")} in scope · latest: ${
    latest?.fromAssetName ?? "—"
  } → ${latest?.toAssetName ?? "—"}`;
}

/** True when the snapshot carries any relationship (the whole-scope total is authoritative). */
export function hasWorkspaceLineageBoardData(board?: WorkspaceLineageBoard): boolean {
  return count(board?.total) > 0 || (board?.relationships?.length ?? 0) > 0;
}

/** Filter-aware empty-state copy for the board. */
export function workspaceLineageBoardEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Typed asset relationships between assets in this project will appear here."
    : "Typed asset relationships will appear here as assets are derived and linked across the workspace.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceLineageBoardGeneratedAtLabel(
  board?: WorkspaceLineageBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

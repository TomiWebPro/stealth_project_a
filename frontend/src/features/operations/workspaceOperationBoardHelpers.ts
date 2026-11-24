/**
 * Display models for the authoritative workspace operation board (C663 backend /
 * C665 mocks / C666 CI follow-up). Every value rendered by
 * `WorkspaceOperationBoardPanel` is derived here from the raw
 * `WorkspaceOperationBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Row identity/shape labels and the zero-filled
 * asset-type breakdowns reuse the canonical operation feed, single-operation
 * overview and operation-stats helpers, so this board cannot drift from
 * `/operations/feed`, `/operations/{operation_id}/overview` or `/operations/stats`.
 */

import {
  DEFAULT_WORKSPACE_OPERATIONS_BOARD_LIMIT,
  type WorkspaceOperationsBoardOptions,
} from "../../lib/workspaceOperations";
import type {
  OperationOverview,
  OperationOverviewCounts,
  OperationStats,
  WorkspaceOperationBoard,
  WorkspaceOperationRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  OPERATION_FEED_STREAMING_FILTERS,
  operationFeedProviderLabel,
  operationFeedProviderPreview,
  operationFeedSettingsLabel,
  operationFeedStreamingChipLabel,
  operationFeedStreamingLabel,
  operationFeedStreamingTone,
  operationFeedTypeLabel,
} from "./operationFeedHelpers";
import {
  operationOverviewCounts,
  operationOverviewDeclaredProviderIds,
  operationOverviewIdentity,
  operationOverviewShortId,
} from "./operationOverviewHelpers";
import { operationTypeRows } from "./operationStatsHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_OPERATION_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Streaming chips reused verbatim from the canonical operation-feed filters. */
export const WORKSPACE_OPERATION_BOARD_STREAMING_FILTERS: readonly (boolean | undefined)[] =
  OPERATION_FEED_STREAMING_FILTERS;

/** Zero-filled shape totals used when a board row omits its overview counts. */
const EMPTY_COUNTS: OperationOverviewCounts = {
  settings: 0,
  input_types: 0,
  output_types: 0,
  provider_bindings: 0,
  matching_providers: 0,
};

/** Hook query options from the active streaming filter, provider id and page size. */
export function buildWorkspaceOperationBoardOptions(
  streaming: boolean | undefined,
  providerId: string | undefined,
  limit: number = DEFAULT_WORKSPACE_OPERATIONS_BOARD_LIMIT,
): WorkspaceOperationsBoardOptions {
  const trimmed = providerId?.trim();
  return {
    ...(streaming !== undefined ? { streaming } : {}),
    ...(trimmed ? { providerId: trimmed } : {}),
    limit,
  };
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

function plural(value: number, singular: string): string {
  return `${value} ${value === 1 ? singular : `${singular}s`}`;
}

/** Human label for a streaming chip (`undefined` is the unfiltered "All" chip). */
export function workspaceOperationBoardStreamingChipLabel(value: boolean | undefined): string {
  return operationFeedStreamingChipLabel(value);
}

/** Compact shape/coverage line from the canonical single-operation overview counts. */
export function workspaceOperationBoardCountsLabel(counts?: OperationOverviewCounts): string {
  const canonical = operationOverviewCounts({ counts } as OperationOverview);
  return [
    plural(canonical.settings, "setting"),
    plural(canonical.matching_providers, "matching provider"),
  ].join(" · ");
}

/** Render-ready row for one catalog operation in the board. */
export interface WorkspaceOperationBoardRowModel {
  readonly id: string;
  readonly title: string;
  readonly operationIdLabel: string;
  readonly description: string;
  readonly schemaLabel: string;
  readonly streaming: boolean;
  readonly streamingLabel: string;
  readonly streamingTone: BadgeTone;
  readonly settingsLabel: string;
  readonly providerLabel: string;
  readonly providerPreview: string;
  readonly inputLabel: string;
  readonly outputLabel: string;
  readonly countsLabel: string;
}

/**
 * Map the canonical board page into render-ready rows, preserving wire order.
 * Malformed ids are skipped and duplicate ids collapse so React keys stay stable.
 */
export function workspaceOperationBoardRows(
  board?: WorkspaceOperationBoard,
): readonly WorkspaceOperationBoardRowModel[] {
  const operations: readonly WorkspaceOperationRow[] = board?.operations ?? [];
  const seen = new Set<string>();
  const rows: WorkspaceOperationBoardRowModel[] = [];
  for (const row of operations) {
    if (
      !row ||
      typeof row.operation_id !== "string" ||
      row.operation_id === "" ||
      seen.has(row.operation_id)
    ) {
      continue;
    }
    seen.add(row.operation_id);
    const overviewLike: OperationOverview = {
      operation_id: row.operation_id,
      title: row.title ?? "",
      description: row.description,
      schema_version: row.schema_version ?? "",
      input_types: row.input_types ?? [],
      output_types: row.output_types ?? [],
      setting_keys: row.setting_keys ?? [],
      streaming: row.streaming ?? false,
      provider_ids: row.provider_ids ?? [],
      provider_bindings: row.provider_bindings ?? [],
      counts: row.counts ?? EMPTY_COUNTS,
      generated_at: board?.generated_at ?? "",
    };
    const identity = operationOverviewIdentity(overviewLike);
    const counts = operationOverviewCounts(overviewLike);
    rows.push({
      id: row.operation_id,
      title: identity.titleLabel,
      operationIdLabel: operationOverviewShortId(row.operation_id),
      description: identity.description,
      schemaLabel: identity.schemaLabel,
      streaming: overviewLike.streaming,
      streamingLabel: operationFeedStreamingLabel(overviewLike.streaming),
      streamingTone: operationFeedStreamingTone(overviewLike.streaming),
      settingsLabel: operationFeedSettingsLabel(counts.settings),
      providerLabel: operationFeedProviderLabel(counts.provider_bindings),
      providerPreview: operationFeedProviderPreview(
        operationOverviewDeclaredProviderIds(overviewLike),
      ),
      inputLabel: `In: ${operationFeedTypeLabel(row.input_types)}`,
      outputLabel: `Out: ${operationFeedTypeLabel(row.output_types)}`,
      countsLabel: workspaceOperationBoardCountsLabel(row.counts),
    });
  }
  return rows;
}

/** One chip in a zero-filled whole-scope asset-type breakdown. */
export interface WorkspaceOperationBoardTypeChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

/**
 * Zero-filled, count-descending asset-type breakdown describing the whole
 * filtered scope. Reuses the canonical operation-stats row projection so labels
 * and ordering agree with `/operations/stats` exactly.
 */
export function workspaceOperationBoardTypeBreakdown(
  board?: WorkspaceOperationBoard,
  kind: "output" | "input" = "output",
): readonly WorkspaceOperationBoardTypeChip[] {
  const statsLike: OperationStats = {
    total: count(board?.total),
    streaming: 0,
    with_provider: 0,
    without_provider: 0,
    total_settings: 0,
    unique_output_types: count(
      kind === "input" ? board?.by_input_type?.length : board?.by_output_type?.length,
    ),
    by_output_type: board?.by_output_type ?? [],
    by_input_type: board?.by_input_type ?? [],
    generated_at: board?.generated_at ?? "",
  };
  return operationTypeRows(statsLike, kind).map((row) => ({
    key: `${kind}:${row.assetType}`,
    label: row.label,
    count: row.operations,
    percent: row.percent,
    tone: "neutral" as BadgeTone,
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceOperationBoardSummary(
  rows: readonly WorkspaceOperationBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No operations on the board";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "operation")} in scope · first: ${rows[0]?.title ?? "—"}`;
}

/** True when the snapshot carries any operation (the whole-scope total is authoritative). */
export function hasWorkspaceOperationBoardData(board?: WorkspaceOperationBoard): boolean {
  return count(board?.total) > 0 || (board?.operations?.length ?? 0) > 0;
}

/** Filter-aware empty-state copy for the board. */
export function workspaceOperationBoardEmptyDescription(filtered: boolean): string {
  return filtered
    ? "No operations match these filters. Try a different streaming mode or provider, or clear them."
    : "Operations from the authoritative catalog will appear here as they are registered.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceOperationBoardGeneratedAtLabel(
  board?: WorkspaceOperationBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

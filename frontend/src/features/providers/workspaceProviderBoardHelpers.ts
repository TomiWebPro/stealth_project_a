/**
 * Display models for the authoritative workspace provider board (C643 backend /
 * C645 mocks / C646 CI follow-up). The backend derives the bounded, ascending
 * `(name, provider_id)` board fresh from the same authoritative `PROVIDERS`
 * registry `/providers/feed` pages and `/providers/stats` aggregates, composing
 * each row from the canonical single-provider overview derivation. This module
 * only turns the canonical `WorkspaceProviderBoard` payload into render-ready
 * rows so the panel JSX stays free of inline mapping and mock/live transports
 * render identically.
 *
 * Every helper tolerates `undefined` (query not settled / failed) and returns
 * zero-filled, render-safe values. Location/status labels and tones reuse the
 * canonical provider feed helpers, and the zero-filled `by_status`/`by_location`
 * breakdowns iterate the canonical literal orders from `lib/providerStats`, so
 * this board cannot drift from `/providers/feed`, `/providers/stats` or
 * `/providers/{id}/overview`.
 */

import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "../../lib/providerStats";
import {
  DEFAULT_WORKSPACE_PROVIDERS_BOARD_LIMIT,
  type WorkspaceProvidersBoardOptions,
} from "../../lib/workspaceProviders";
import type {
  ProviderLocation,
  ProviderOverviewCounts,
  ProviderStatus,
  WorkspaceProviderBoard,
  WorkspaceProviderRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  providerFeedDisplayName,
  providerFeedLocationChipLabel,
  providerFeedLocationTone,
  providerFeedOperationPreview,
  providerFeedStatusChipLabel,
  providerFeedStatusTone,
} from "./providerFeedHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_PROVIDER_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Runtime-location chips; `undefined` is the unfiltered "All" chip. */
export const WORKSPACE_PROVIDER_BOARD_LOCATION_FILTERS: readonly (ProviderLocation | undefined)[] = [
  undefined,
  ...PROVIDER_LOCATIONS,
];

/** Health-status chips; `undefined` is the unfiltered "All" chip. */
export const WORKSPACE_PROVIDER_BOARD_STATUS_FILTERS: readonly (ProviderStatus | undefined)[] = [
  undefined,
  ...PROVIDER_STATUSES,
];

/** Hook query options from the active location/status filters and page size. */
export function buildWorkspaceProviderBoardOptions(
  location?: ProviderLocation,
  status?: ProviderStatus,
  limit: number = DEFAULT_WORKSPACE_PROVIDERS_BOARD_LIMIT,
): WorkspaceProvidersBoardOptions {
  return {
    ...(location ? { location } : {}),
    ...(status ? { status } : {}),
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

/** Human label for a location chip (`undefined` is the unfiltered "All" chip). */
export function workspaceProviderBoardLocationChipLabel(location: ProviderLocation | undefined): string {
  return providerFeedLocationChipLabel(location);
}

/** Human label for a status chip (`undefined` is the unfiltered "All" chip). */
export function workspaceProviderBoardStatusChipLabel(status: ProviderStatus | undefined): string {
  return providerFeedStatusChipLabel(status);
}

/** Canonical overview coverage counts as one compact line for a board row. */
export function workspaceProviderBoardCountsLabel(counts?: ProviderOverviewCounts): string {
  return [
    quantity(counts?.capabilities, "capability", "capabilities"),
    quantity(counts?.advertised_operations, "advertised op", "advertised ops"),
    quantity(counts?.catalog_operations, "catalog op", "catalog ops"),
    quantity(counts?.schema_versions, "schema version", "schema versions"),
  ].join(" · ");
}

/** Render-ready row for one provider in the board. */
export interface WorkspaceProviderBoardRowModel {
  readonly id: string;
  readonly providerId: string;
  readonly name: string;
  readonly location: ProviderLocation;
  readonly locationLabel: string;
  readonly locationTone: BadgeTone;
  readonly status: ProviderStatus;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone;
  readonly operationIds: readonly string[];
  readonly operationPreview: string;
  readonly operationCount: number;
  readonly operationBadgeLabel: string;
  readonly countsLabel: string;
}

/** Map the canonical board page into render-ready rows, preserving wire order. */
export function workspaceProviderBoardRows(
  board?: WorkspaceProviderBoard,
): readonly WorkspaceProviderBoardRowModel[] {
  const providers: readonly WorkspaceProviderRow[] = board?.providers ?? [];
  return providers.map((row) => {
    const operationIds: readonly string[] = row.operation_ids ?? [];
    return {
      id: row.provider_id,
      providerId: row.provider_id,
      // Reuse the canonical feed fallback for a blank name; the extra field only
      // satisfies the feed row type and is never read by the helper.
      name: providerFeedDisplayName({ ...row, capability_count: 0 }),
      location: row.location,
      locationLabel: providerFeedLocationChipLabel(row.location),
      locationTone: providerFeedLocationTone(row.location),
      status: row.status,
      statusLabel: providerFeedStatusChipLabel(row.status),
      statusTone: providerFeedStatusTone(row.status),
      operationIds,
      operationPreview: providerFeedOperationPreview(operationIds),
      operationCount: operationIds.length,
      operationBadgeLabel: `${operationIds.length} op${operationIds.length === 1 ? "" : "s"}`,
      countsLabel: workspaceProviderBoardCountsLabel(row.counts),
    };
  });
}

/** One chip in a zero-filled whole-scope breakdown. */
export interface WorkspaceProviderBoardBreakdownChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled health-status breakdown describing the whole filtered scope. */
export function workspaceProviderBoardStatusBreakdown(
  board?: WorkspaceProviderBoard,
): readonly WorkspaceProviderBoardBreakdownChip[] {
  const buckets = board?.by_status ?? [];
  return PROVIDER_STATUSES.map((status) => ({
    key: status,
    label: providerFeedStatusChipLabel(status),
    count: count(buckets.find((bucket) => bucket.status === status)?.count),
    tone: providerFeedStatusTone(status),
  }));
}

/** Zero-filled runtime-location breakdown describing the whole filtered scope. */
export function workspaceProviderBoardLocationBreakdown(
  board?: WorkspaceProviderBoard,
): readonly WorkspaceProviderBoardBreakdownChip[] {
  const buckets = board?.by_location ?? [];
  return PROVIDER_LOCATIONS.map((location) => ({
    key: location,
    label: providerFeedLocationChipLabel(location),
    count: count(buckets.find((bucket) => bucket.location === location)?.count),
    tone: providerFeedLocationTone(location),
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceProviderBoardSummary(
  rows: readonly WorkspaceProviderBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No providers on the board";
  const scope = count(total ?? rows.length);
  return `${quantity(scope, "provider", "providers")} in scope · first: ${rows[0]?.name ?? "—"}`;
}

/** True when the snapshot carries any provider (the scope total is authoritative). */
export function hasWorkspaceProviderBoardData(board?: WorkspaceProviderBoard): boolean {
  return count(board?.total) > 0 || (board?.providers?.length ?? 0) > 0;
}

/** Filter-aware empty-state copy for the board. */
export function workspaceProviderBoardEmptyDescription(
  locationFiltered: boolean,
  statusFiltered: boolean,
): string {
  if (locationFiltered || statusFiltered) {
    return "No providers match these filters. Try a different location or status, or clear them.";
  }
  return "Providers from the authoritative registry will appear here.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceProviderBoardGeneratedAtLabel(
  board?: WorkspaceProviderBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

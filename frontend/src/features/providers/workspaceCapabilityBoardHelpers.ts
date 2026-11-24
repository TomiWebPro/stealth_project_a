/**
 * Display models for the authoritative workspace capability board (C653 backend
 * / C654 mocks follow-up). Every value rendered by
 * `WorkspaceCapabilityBoardPanel` is derived here from the raw
 * `WorkspaceCapabilityBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays
 * free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Capability titles reuse the canonical
 * single-capability overview humanizer, filter/breakdown labels reuse the
 * canonical capability-feed helpers, and the zero-filled `by_status`/
 * `by_location` breakdowns iterate the canonical literal orders from
 * `lib/providerStats` — so this board cannot drift from `/capabilities/feed`,
 * `/capabilities/stats` or `/capabilities/{operation_id}/overview`.
 *
 * The location/status filters narrow ONLY the breakdowns (the rows, per-row
 * provider ids/counts and the whole-scope total stay unfiltered), matching the
 * board contract documented in `lib/workspaceCapabilities`.
 */

import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "../../lib/providerStats";
import {
  DEFAULT_WORKSPACE_CAPABILITY_BOARD_LIMIT,
  type WorkspaceCapabilityBoard,
  type WorkspaceCapabilityBoardOptions,
  type WorkspaceCapabilityRow,
} from "../../lib/workspaceCapabilities";
import type {
  CapabilityOverviewCounts,
  ProviderLocation,
  ProviderStatus,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { capabilityFeedLocationChipLabel, capabilityFeedStatusChipLabel } from "./capabilityFeedHelpers";
import { capabilityHumanLabel } from "./capabilityOverviewHelpers";
import { providerFeedLocationTone, providerFeedStatusTone } from "./providerFeedHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_CAPABILITY_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Runtime-location chips; `undefined` is the unfiltered "All" chip. */
export const WORKSPACE_CAPABILITY_BOARD_LOCATION_FILTERS: readonly (ProviderLocation | undefined)[] = [
  undefined,
  ...PROVIDER_LOCATIONS,
];

/** Health-status chips; `undefined` is the unfiltered "All" chip. */
export const WORKSPACE_CAPABILITY_BOARD_STATUS_FILTERS: readonly (ProviderStatus | undefined)[] = [
  undefined,
  ...PROVIDER_STATUSES,
];

/** Hook query options from the active location/status filters and page size. */
export function buildWorkspaceCapabilityBoardOptions(
  location?: ProviderLocation,
  status?: ProviderStatus,
  limit: number = DEFAULT_WORKSPACE_CAPABILITY_BOARD_LIMIT,
): WorkspaceCapabilityBoardOptions {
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
export function workspaceCapabilityBoardLocationChipLabel(
  location: ProviderLocation | undefined,
): string {
  return capabilityFeedLocationChipLabel(location);
}

/** Human label for a status chip (`undefined` is the unfiltered "All" chip). */
export function workspaceCapabilityBoardStatusChipLabel(
  status: ProviderStatus | undefined,
): string {
  return capabilityFeedStatusChipLabel(status);
}

/** Canonical overview counts as one compact line for a board row. */
export function workspaceCapabilityBoardCountsLabel(counts?: CapabilityOverviewCounts): string {
  return [
    quantity(counts?.total_providers, "provider", "providers"),
    quantity(counts?.available, "available", "available"),
    quantity(counts?.degraded, "degraded", "degraded"),
    quantity(counts?.unavailable, "unavailable", "unavailable"),
    quantity(counts?.locations, "location", "locations"),
    quantity(counts?.schema_versions, "schema version", "schema versions"),
  ].join(" · ");
}

/** Sorted, deduplicated provider ids from the canonical single-capability row. */
export function workspaceCapabilityBoardProviderIds(ids?: readonly string[]): readonly string[] {
  return [...new Set((ids ?? []).filter((id) => typeof id === "string" && id.trim() !== ""))].sort();
}

/** Short preview of the advertising providers, or an explicit unadvertised hint. */
export function workspaceCapabilityBoardProviderPreview(ids?: readonly string[]): string {
  const values = workspaceCapabilityBoardProviderIds(ids);
  if (values.length === 0) return "Unadvertised";
  return values.slice(0, 3).join(", ") + (values.length > 3 ? ` +${values.length - 3} more` : "");
}

/** Render-ready row for one capability in the board. */
export interface WorkspaceCapabilityBoardRowModel {
  readonly id: string;
  readonly operationId: string;
  readonly title: string;
  readonly version: string;
  readonly inCatalog: boolean;
  readonly catalogBadge: string;
  readonly catalogTone: BadgeTone;
  readonly providerIds: readonly string[];
  readonly providerPreview: string;
  readonly providerBadge: string;
  readonly countsLabel: string;
  readonly countFields: CapabilityOverviewCounts;
}

/** Map the canonical board page into render-ready rows, preserving wire order. */
export function workspaceCapabilityBoardRows(
  board?: WorkspaceCapabilityBoard,
): readonly WorkspaceCapabilityBoardRowModel[] {
  const capabilities: readonly WorkspaceCapabilityRow[] = board?.capabilities ?? [];
  const seen = new Set<string>();
  const rows: WorkspaceCapabilityBoardRowModel[] = [];
  for (const row of capabilities) {
    if (!row || typeof row.operation_id !== "string" || !row.operation_id || seen.has(row.operation_id)) {
      continue;
    }
    seen.add(row.operation_id);
    const inCatalog = row.in_catalog === true;
    const providerIds = workspaceCapabilityBoardProviderIds(row.provider_ids);
    const rawCounts = row.counts;
    const countFields: CapabilityOverviewCounts = {
      total_providers: count(rawCounts?.total_providers),
      available: count(rawCounts?.available),
      degraded: count(rawCounts?.degraded),
      unavailable: count(rawCounts?.unavailable),
      locations: count(rawCounts?.locations),
      schema_versions: count(rawCounts?.schema_versions),
    };
    rows.push({
      id: row.operation_id,
      operationId: row.operation_id,
      title: (typeof row.catalog_title === "string" ? row.catalog_title.trim() : "") ||
        capabilityHumanLabel(row.operation_id),
      version: (typeof row.catalog_version === "string" ? row.catalog_version.trim() : "") || "—",
      inCatalog,
      catalogBadge: inCatalog ? "In catalog" : "Provider-only",
      catalogTone: inCatalog ? "info" : "warning",
      providerIds,
      providerPreview: workspaceCapabilityBoardProviderPreview(providerIds),
      providerBadge: quantity(providerIds.length, "provider", "providers"),
      countsLabel: workspaceCapabilityBoardCountsLabel(countFields),
      countFields,
    });
  }
  return rows;
}

/** One chip in a zero-filled whole-scope breakdown. */
export interface WorkspaceCapabilityBoardBreakdownChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled health-status breakdown describing the whole filtered scope. */
export function workspaceCapabilityBoardStatusBreakdown(
  board?: WorkspaceCapabilityBoard,
): readonly WorkspaceCapabilityBoardBreakdownChip[] {
  const buckets = board?.by_status ?? [];
  return PROVIDER_STATUSES.map((status) => ({
    key: status,
    label: workspaceCapabilityBoardStatusChipLabel(status),
    count: count(buckets.find((bucket) => bucket?.status === status)?.count),
    tone: providerFeedStatusTone(status),
  }));
}

/** Zero-filled runtime-location breakdown describing the whole filtered scope. */
export function workspaceCapabilityBoardLocationBreakdown(
  board?: WorkspaceCapabilityBoard,
): readonly WorkspaceCapabilityBoardBreakdownChip[] {
  const buckets = board?.by_location ?? [];
  return PROVIDER_LOCATIONS.map((location) => ({
    key: location,
    label: workspaceCapabilityBoardLocationChipLabel(location),
    count: count(buckets.find((bucket) => bucket?.location === location)?.count),
    tone: providerFeedLocationTone(location),
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceCapabilityBoardSummary(
  rows: readonly WorkspaceCapabilityBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No capabilities on the board";
  const scope = count(total ?? rows.length);
  return `${quantity(scope, "capability", "capabilities")} in scope · first: ${rows[0]?.title ?? "—"}`;
}

/** True when the snapshot carries any capability (the whole-scope total is authoritative). */
export function hasWorkspaceCapabilityBoardData(board?: WorkspaceCapabilityBoard): boolean {
  return count(board?.total) > 0 || (board?.capabilities?.length ?? 0) > 0;
}

/** Filter-aware empty-state copy for the board. */
export function workspaceCapabilityBoardEmptyDescription(
  locationFiltered: boolean,
  statusFiltered: boolean,
): string {
  if (locationFiltered || statusFiltered) {
    return "No capabilities match these filters. The filters narrow the breakdowns only — try a different location or status, or clear them.";
  }
  return "Catalog operations and provider-advertised capabilities will appear here as the studio is configured.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceCapabilityBoardGeneratedAtLabel(
  board?: WorkspaceCapabilityBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

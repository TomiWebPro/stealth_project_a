/**
 * Display models for the authoritative workspace extension board (C633 backend /
 * C641 mocks / C642 CI follow-up). The backend derives the bounded, newest-first
 * board fresh from the same authoritative `EXTENSIONS` store `/extensions/feed`
 * pages and `/extensions/stats` aggregates, composing each row from the canonical
 * single-extension overview derivation. This module only turns the canonical
 * `WorkspaceExtensionBoard` payload into render-ready rows so the panel JSX stays
 * free of inline mapping and mock/live transports render identically.
 *
 * Every helper tolerates `undefined` (query not settled / failed) and returns
 * zero-filled, render-safe values. Type/status labels, tones, trust and version
 * labels reuse the canonical extension feed helpers, and the zero-filled
 * `by_status`/`by_type` breakdowns iterate the canonical literal orders from
 * `lib/extensionStats`, so this board cannot drift from `/extensions/feed`,
 * `/extensions/stats` or `/extensions/{id}/overview`.
 */

import { EXTENSION_STATUSES, EXTENSION_TYPES } from "../../lib/extensionStats";
import { DEFAULT_WORKSPACE_EXTENSIONS_BOARD_LIMIT } from "../../lib/workspaceExtensions";
import type { WorkspaceExtensionsBoardOptions } from "../../lib/workspaceExtensions";
import type {
  ExtensionOverviewCounts,
  ExtensionStatus,
  ExtensionType,
  WorkspaceExtensionBoard,
  WorkspaceExtensionRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  extensionFeedDisplayName,
  extensionFeedStatusChipLabel,
  extensionFeedStatusTone,
  extensionFeedTrust,
  extensionFeedTypeChipLabel,
  extensionFeedTypeTone,
  extensionFeedVersionLabel,
} from "./extensionFeedHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_EXTENSION_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Extension-type chips; `undefined` is the unfiltered "All" chip. */
export const WORKSPACE_EXTENSION_BOARD_TYPE_FILTERS: readonly (ExtensionType | undefined)[] = [
  undefined,
  ...EXTENSION_TYPES,
];

/** Installation-status chips; `undefined` is the unfiltered "All" chip. */
export const WORKSPACE_EXTENSION_BOARD_STATUS_FILTERS: readonly (ExtensionStatus | undefined)[] = [
  undefined,
  ...EXTENSION_STATUSES,
];

/** Hook query options from the active type/status filters and page size. */
export function buildWorkspaceExtensionBoardOptions(
  type?: ExtensionType,
  status?: ExtensionStatus,
  limit: number = DEFAULT_WORKSPACE_EXTENSIONS_BOARD_LIMIT,
): WorkspaceExtensionsBoardOptions {
  return {
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    limit,
  };
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  if (/[^aeiou]y$/.test(noun)) return `${value} ${noun.slice(0, -1)}ies`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/** Human label for a type chip (`undefined` is the unfiltered "All" chip). */
export function workspaceExtensionBoardTypeChipLabel(type: ExtensionType | undefined): string {
  return extensionFeedTypeChipLabel(type);
}

/** Human label for a status chip (`undefined` is the unfiltered "All" chip). */
export function workspaceExtensionBoardStatusChipLabel(status: ExtensionStatus | undefined): string {
  return extensionFeedStatusChipLabel(status);
}

/** Render-safe version label (`v` prefix) for a board row. */
export function workspaceExtensionBoardVersionLabel(version: string | undefined): string {
  return extensionFeedVersionLabel(version);
}

/** Canonical overview declaration counts as one compact line for a board row. */
export function workspaceExtensionBoardCountsLabel(counts?: ExtensionOverviewCounts): string {
  return [
    plural(count(counts?.permissions), "permission"),
    plural(count(counts?.capabilities), "capability"),
    plural(count(counts?.provider_ids), "provider"),
    plural(count(counts?.ui_contributions), "UI contribution"),
    plural(count(counts?.dependencies), "dependency"),
  ].join(" · ");
}

/** Render-ready row for one installed extension in the board. */
export interface WorkspaceExtensionBoardRowModel {
  readonly id: string;
  readonly extensionId: string;
  readonly manifestId: string;
  readonly name: string;
  readonly versionLabel: string;
  readonly publisher: string;
  readonly type: ExtensionType;
  readonly typeLabel: string;
  readonly typeTone: BadgeTone;
  readonly status: ExtensionStatus;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone;
  readonly trustLabel: string;
  readonly trustTone: BadgeTone;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page into render-ready rows, preserving wire order. */
export function workspaceExtensionBoardRows(
  board?: WorkspaceExtensionBoard,
  now: number = Date.now(),
): readonly WorkspaceExtensionBoardRowModel[] {
  const extensions: readonly WorkspaceExtensionRow[] = board?.extensions ?? [];
  return extensions.map((row) => {
    const trust = extensionFeedTrust(row);
    return {
      id: row.extension_id,
      extensionId: row.extension_id,
      manifestId: row.manifest_id,
      name: extensionFeedDisplayName(row),
      versionLabel: workspaceExtensionBoardVersionLabel(row.version),
      publisher: row.publisher,
      type: row.type,
      typeLabel: extensionFeedTypeChipLabel(row.type),
      typeTone: extensionFeedTypeTone(row.type),
      status: row.status,
      statusLabel: extensionFeedStatusChipLabel(row.status),
      statusTone: extensionFeedStatusTone(row.status),
      trustLabel: trust.label,
      trustTone: trust.tone,
      countsLabel: workspaceExtensionBoardCountsLabel(row.counts),
      timestamp: row.installed_at,
      relativeTime: formatRelative(row.installed_at, now),
    };
  });
}

/** One chip in a zero-filled whole-scope breakdown. */
export interface WorkspaceExtensionBoardBreakdownChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled installation-status breakdown describing the whole filtered scope. */
export function workspaceExtensionBoardStatusBreakdown(
  board?: WorkspaceExtensionBoard,
): readonly WorkspaceExtensionBoardBreakdownChip[] {
  const buckets = board?.by_status ?? [];
  return EXTENSION_STATUSES.map((status) => ({
    key: status,
    label: extensionFeedStatusChipLabel(status),
    count: count(buckets.find((bucket) => bucket.status === status)?.count),
    tone: extensionFeedStatusTone(status),
  }));
}

/** Zero-filled extension-type breakdown describing the whole filtered scope. */
export function workspaceExtensionBoardTypeBreakdown(
  board?: WorkspaceExtensionBoard,
): readonly WorkspaceExtensionBoardBreakdownChip[] {
  const buckets = board?.by_type ?? [];
  return EXTENSION_TYPES.map((type) => ({
    key: type,
    label: extensionFeedTypeChipLabel(type),
    count: count(buckets.find((bucket) => bucket.type === type)?.count),
    tone: extensionFeedTypeTone(type),
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceExtensionBoardSummary(
  rows: readonly WorkspaceExtensionBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No installed extensions";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "extension")} in scope · latest: ${rows[0]?.name ?? "—"}`;
}

/** True when the snapshot carries any installed extension (the scope total is authoritative). */
export function hasWorkspaceExtensionBoardData(board?: WorkspaceExtensionBoard): boolean {
  return count(board?.total) > 0 || (board?.extensions?.length ?? 0) > 0;
}

/** Filter-aware empty-state copy for the board. */
export function workspaceExtensionBoardEmptyDescription(
  typeFiltered: boolean,
  statusFiltered: boolean,
): string {
  if (typeFiltered || statusFiltered) {
    return "No installed extensions match these filters. Try a different type or status, or clear them.";
  }
  return "Installed connectors and capability packages will appear here.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceExtensionBoardGeneratedAtLabel(
  board?: WorkspaceExtensionBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

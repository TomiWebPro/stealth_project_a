/**
 * Display models for the authoritative asset tag statistics (C319/C320/C321
 * follow-up). Every value rendered by `TagStatsPanel` is derived here from the
 * raw `TagStats` payload so empty, partial and populated states stay consistent
 * across mock and live transports and JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. Per-project ordering mirrors the
 * authoritative backend/mock derivation (descending assignments then project
 * id) so the UI cannot drift from the API.
 */

import type { TagProjectCount, TagStats } from "../../lib/types";

export interface TagStatsStat {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface TagProjectRow {
  readonly projectId: string;
  readonly label: string;
  readonly tags: number;
  readonly taggedAssets: number;
  readonly assignments: number;
  /** Fraction of all tag assignments, 0..1. */
  readonly fraction: number;
  /** Rounded share of all tag assignments, 0..100. */
  readonly percent: number;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Short, human-friendly label for a project UUID in a compact row. */
export function tagStatsProjectLabel(projectId: string): string {
  if (!projectId) return "Unknown";
  return projectId.length > 8 ? `${projectId.slice(0, 8)}…` : projectId;
}

/** Hash-prefixed display label for a tag token. */
export function tagStatsTagLabel(tag?: string | null): string {
  return tag ? `#${tag}` : "—";
}

/** Compact relative label for a timestamp, or an empty string when absent. */
export function tagStatsRelativeLabel(value?: string | null, now: number = Date.now()): string {
  if (!value) return "";
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return value;
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/** Hint for the most-used-tag card: how many tagged assets carry it. */
export function tagStatsMostUsedHint(stats?: TagStats): string {
  if (!stats?.most_used_tag) return "No tags in scope";
  const count = Number.isFinite(stats.most_used_count) ? stats.most_used_count : 0;
  return count === 1 ? "1 tagged asset" : `${count} tagged assets`;
}

/** The four authoritative tag-index counters, in a stable display order. */
export function tagStatsCards(stats?: TagStats): TagStatsStat[] {
  return [
    {
      key: "tags",
      label: "Distinct tags",
      value: String(stats?.total_tags ?? 0),
      hint: "Unique live tags",
    },
    {
      key: "assets",
      label: "Tagged assets",
      value: String(stats?.tagged_assets ?? 0),
      hint: "Live, non-deleted",
    },
    {
      key: "assignments",
      label: "Assignments",
      value: String(stats?.total_assignments ?? 0),
      hint: "Per-asset tag links",
    },
    {
      key: "most-used",
      label: "Most used tag",
      value: tagStatsTagLabel(stats?.most_used_tag),
      hint: tagStatsMostUsedHint(stats),
    },
  ];
}

/** Average tags per tagged asset, formatted to two decimals, or an em dash. */
export function tagStatsAverageLabel(stats?: TagStats): string {
  const average = stats?.average_tags_per_asset;
  if (average === undefined || average === null || !Number.isFinite(average)) return "—";
  return `${average.toFixed(2)} tags/asset`;
}

/**
 * Per-project tag activity, deterministically sorted by descending assignment
 * count then project id — matching the authoritative backend/mock ordering.
 */
export function tagProjectRows(stats?: TagStats): TagProjectRow[] {
  const total = stats?.total_assignments ?? 0;
  return (stats?.by_project ?? [])
    .filter(
      (entry): entry is TagProjectCount =>
        Boolean(entry) &&
        typeof entry.project_id === "string" &&
        Number.isFinite(entry.assignments) &&
        Number.isFinite(entry.tags) &&
        Number.isFinite(entry.tagged_assets),
    )
    .sort((a, b) => b.assignments - a.assignments || a.project_id.localeCompare(b.project_id))
    .map((entry) => {
      const fraction = clamp01(total > 0 ? entry.assignments / total : 0);
      return {
        projectId: entry.project_id,
        label: tagStatsProjectLabel(entry.project_id),
        tags: entry.tags,
        taggedAssets: entry.tagged_assets,
        assignments: entry.assignments,
        fraction,
        percent: Math.round(fraction * 100),
      };
    });
}

/** True when the snapshot carries at least one live tag or tag assignment. */
export function hasTagStatsData(stats?: TagStats): boolean {
  if (!stats) return false;
  return stats.total_tags > 0 || stats.tagged_assets > 0 || stats.total_assignments > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function tagStatsGeneratedAtLabel(stats?: TagStats, now: number = Date.now()): string {
  return tagStatsRelativeLabel(stats?.generated_at, now);
}

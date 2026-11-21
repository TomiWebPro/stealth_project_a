/**
 * Display models for the authoritative tag feed (C325/C327/C328 follow-up).
 * The backend derives a bounded, newest-first feed of distinct tags fresh from
 * the authoritative asset store — the same collection `/tags` facets,
 * `/tags/stats` aggregates and `/tags/{tag}/overview` projects read (no second
 * index) — and the mocks transport mirrors that derivation over the same seeds.
 * This module only turns the canonical `TagFeed` payload into render-ready rows
 * so the panel JSX stays free of inline derivation and both transports render
 * identically. Every helper tolerates `undefined` (query not settled or failed)
 * and returns render-safe values.
 */

import type { TagFeed, TagFeedItem } from "../../lib/types";
import { formatRelative } from "../home/format";

/** Render-ready row for one distinct tag in the feed. */
export interface TagFeedRow {
  /** Stable React key — tags are distinct within a feed page. */
  readonly key: string;
  readonly tag: string;
  readonly tagLabel: string;
  readonly assetCount: number;
  readonly projectCount: number;
  readonly newestAssetAt: string;
  readonly relativeTime: string;
}

/** Page-size chips offered above the feed. */
export const TAG_FEED_LIMITS: readonly number[] = [10, 25, 50];

/** Hook query options derived from the active project scope and page size. */
export interface TagFeedQueryOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

/** Build the `useTagFeed` options, omitting the project scope when unscoped. */
export function buildTagFeedOptions(
  projectId: string | undefined,
  limit: number,
): TagFeedQueryOptions {
  return {
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

/** Hash-prefixed display label for a tag token. */
export function tagFeedTagLabel(tag?: string | null): string {
  return tag ? `#${tag}` : "—";
}

/** Pluralized "N assets"/"N projects" count label. */
export function tagFeedCountLabel(count: number, noun: "asset" | "project"): string {
  const value = Number.isFinite(count) ? count : 0;
  return `${value} ${noun}${value === 1 ? "" : "s"}`;
}

/** Map a canonical feed payload to render-ready rows, preserving wire order. */
export function tagFeedRows(
  feed: TagFeed | undefined,
  now: number = Date.now(),
): readonly TagFeedRow[] {
  const items: readonly TagFeedItem[] = feed?.items ?? [];
  return items
    .filter(
      (item): item is TagFeedItem =>
        Boolean(item) && typeof item.tag === "string" && item.tag.length > 0,
    )
    .map((item) => ({
      key: item.tag,
      tag: item.tag,
      tagLabel: tagFeedTagLabel(item.tag),
      assetCount: Number.isFinite(item.asset_count) ? item.asset_count : 0,
      projectCount: Number.isFinite(item.project_count) ? item.project_count : 0,
      newestAssetAt: item.newest_asset_at,
      relativeTime: item.newest_asset_at
        ? formatRelative(item.newest_asset_at, now)
        : "—",
    }));
}

/** Header description derived from visible rows and the untruncated total. */
export function tagFeedSummary(rows: readonly TagFeedRow[], total?: number): string {
  if (rows.length === 0) return "No tags";
  const count = total ?? rows.length;
  return `${count} distinct tag${count === 1 ? "" : "s"} · latest: ${rows[0]?.tagLabel ?? "—"}`;
}

/** Compact relative "generated at" label for the feed footer. */
export function tagFeedGeneratedAtLabel(
  feed: TagFeed | undefined,
  now: number = Date.now(),
): string {
  if (!feed?.generated_at) return "";
  return formatRelative(feed.generated_at, now);
}

/** Scope-aware empty-state copy for the feed. */
export function tagFeedEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "No tags in this project will appear here until live assets are registered with them."
    : "No tags will appear here until live assets are registered with them.";
}

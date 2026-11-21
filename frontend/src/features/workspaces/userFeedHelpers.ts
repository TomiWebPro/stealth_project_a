/**
 * Display models for the authoritative user/account feed (C341/C343/C344
 * follow-up). The backend derives a bounded, newest-first feed of accounts fresh
 * from the authoritative `USERS` store — the same collection `/users/stats`
 * aggregates and `/users/{id}/overview` reads (no second index) — with a
 * membership-activity count joined from the authoritative `MEMBERS` store. An
 * optional `org_id` narrows only those membership counts; the account list and
 * total stay global, exactly like `/users/stats?org_id=`.
 *
 * This module only turns the canonical `UserFeed` payload into render-ready rows
 * so the panel JSX stays free of inline derivation and both mock and live
 * transports render identically. Every helper tolerates `undefined` (query not
 * settled or failed) and returns render-safe values.
 */

import type { UserFeed, UserFeedItem } from "../../lib/types";
import { formatRelative } from "../home/format";

/** Render-ready row for one registered account in the feed. */
export interface UserFeedRow {
  /** Stable React key — account ids are distinct within a feed page. */
  readonly key: string;
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  /** First initial of the display name, used for a dependency-free avatar chip. */
  readonly avatarInitial: string;
  readonly hasAvatar: boolean;
  readonly membershipCount: number;
  readonly membershipLabel: string;
  readonly createdAt: string;
  readonly relativeTime: string;
}

/** Page-size chips offered above the feed. */
export const USER_FEED_LIMITS: readonly number[] = [10, 25, 50];

/** Hook query options derived from the active org scope and page size. */
export interface UserFeedQueryOptions {
  readonly orgId?: string;
  readonly limit?: number;
}

/** Build the `useUserFeed` options, omitting the org scope when unscoped. */
export function buildUserFeedOptions(
  orgId: string | undefined,
  limit: number,
): UserFeedQueryOptions {
  return {
    ...(orgId ? { orgId } : {}),
    limit,
  };
}

/** Friendly account label, falling back to the email then a stable placeholder. */
export function userFeedDisplayName(item?: UserFeedItem | null): string {
  const name = typeof item?.display_name === "string" ? item.display_name.trim() : "";
  if (name) return name;
  const email = typeof item?.email === "string" ? item.email.trim() : "";
  return email || "Unnamed account";
}

/** Uppercased first initial of a display name for the avatar chip. */
export function userFeedAvatarInitial(displayName?: string | null): string {
  const trimmed = typeof displayName === "string" ? displayName.trim() : "";
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

/** Pluralized "N memberships" count label; non-finite counts are zero. */
export function userFeedMembershipLabel(count: number): string {
  const value = Number.isFinite(count) ? Math.max(0, count) : 0;
  return `${value} ${value === 1 ? "membership" : "memberships"}`;
}

/**
 * Map a canonical feed payload to render-ready rows, preserving wire order.
 * Malformed ids are skipped and duplicate ids collapse so React keys stay
 * stable; missing counts and timestamps are zero-filled/render-safe.
 */
export function userFeedRows(
  feed: UserFeed | undefined,
  now: number = Date.now(),
): readonly UserFeedRow[] {
  const items: readonly UserFeedItem[] = feed?.items ?? [];
  const seen = new Set<string>();
  const rows: UserFeedRow[] = [];
  for (const item of items) {
    if (!item || typeof item.user_id !== "string" || item.user_id.length === 0) continue;
    if (seen.has(item.user_id)) continue;
    seen.add(item.user_id);

    const displayName = userFeedDisplayName(item);
    const membershipCount = Number.isFinite(item.membership_count)
      ? Math.max(0, item.membership_count)
      : 0;
    rows.push({
      key: item.user_id,
      userId: item.user_id,
      email: typeof item.email === "string" ? item.email : "",
      displayName,
      avatarInitial: userFeedAvatarInitial(displayName),
      hasAvatar: Boolean(item.avatar_url),
      membershipCount,
      membershipLabel: userFeedMembershipLabel(membershipCount),
      createdAt: typeof item.created_at === "string" ? item.created_at : "",
      relativeTime: item.created_at ? formatRelative(item.created_at, now) : "—",
    });
  }
  return rows;
}

/** Header description derived from visible rows and the untruncated total. */
export function userFeedSummary(rows: readonly UserFeedRow[], total?: number): string {
  if (rows.length === 0) return "No accounts";
  const count = Number.isFinite(total) ? (total as number) : rows.length;
  return `${count} account${count === 1 ? "" : "s"} · newest: ${rows[0]?.displayName ?? "—"}`;
}

/** Compact relative "generated at" label for the feed footer. */
export function userFeedGeneratedAtLabel(
  feed: UserFeed | undefined,
  now: number = Date.now(),
): string {
  if (!feed?.generated_at) return "";
  return formatRelative(feed.generated_at, now);
}

/** Scope-aware empty-state copy for the feed. */
export function userFeedEmptyDescription(orgScoped: boolean): string {
  return orgScoped
    ? "No registered accounts are available in this organization scope."
    : "No registered accounts will appear here until users join the studio.";
}

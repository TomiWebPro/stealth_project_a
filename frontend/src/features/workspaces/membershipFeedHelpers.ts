/**
 * Display models for the authoritative membership feed (C358/C359/C360
 * follow-up). The backend derives a bounded, newest-first feed of organization
 * memberships fresh from the authoritative `MEMBERS` store — the same collection
 * `/orgs/{id}/members` lists — joining organization identity and user avatars.
 * An optional `org_id`/`role` scope narrows the feed; `total` counts every
 * membership in scope before the `limit` page is applied.
 *
 * This module only turns the canonical `MembershipFeed` payload into
 * render-ready rows so the panel JSX stays free of inline derivation and both
 * mock and live transports render identically. Every helper tolerates
 * `undefined` (query not settled or failed) and returns render-safe values.
 * Role labels/tones reuse the canonical member-role order so this view cannot
 * drift from the other workspace membership views.
 */

import { MEMBER_ROLES } from "../../lib/organizationStats";
import type { MemberRole, MembershipFeed, MembershipFeedItem } from "../../lib/types";
import type { MembershipFeedOptions } from "../../lib/membershipFeed";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";

const UNKNOWN_MEMBER_LABEL = "Unnamed member";
const UNKNOWN_ORG_LABEL = "Unknown organization";

/** Render-ready row for one org membership in the feed. */
export interface MembershipFeedRow {
  /** Stable React key — a membership is identified by its org + user pair. */
  readonly key: string;
  readonly orgId: string;
  readonly orgName: string;
  readonly orgSlug: string;
  readonly orgHandle: string;
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  /** First initial of the display name, used for a dependency-free avatar chip. */
  readonly avatarInitial: string;
  readonly hasAvatar: boolean;
  readonly role: MemberRole;
  readonly roleLabel: string;
  readonly roleTone: BadgeTone;
  readonly joinedAt: string;
  readonly relativeTime: string;
}

/** Page-size chips offered above the feed. */
export const MEMBERSHIP_FEED_LIMITS: readonly number[] = [10, 25, 50];

/** Role filter chips, prefixed by an "all roles" sentinel (undefined). */
export const MEMBERSHIP_FEED_ROLES: readonly (MemberRole | undefined)[] = [
  undefined,
  ...MEMBER_ROLES,
];

const ROLE_LABEL: Readonly<Record<MemberRole, string>> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
  viewer: "Viewer",
};

const ROLE_TONE: Readonly<Record<MemberRole, BadgeTone>> = {
  owner: "accent",
  admin: "info",
  member: "success",
  viewer: "neutral",
};

/** Hook query options derived from the active org/role scopes and page size. */
export type MembershipFeedQueryOptions = MembershipFeedOptions;

/** Build the `useMembershipFeed` options, omitting scopes that are not set. */
export function buildMembershipFeedOptions(
  orgId: string | undefined,
  role: MemberRole | undefined,
  limit: number,
): MembershipFeedQueryOptions {
  return {
    ...(orgId ? { orgId } : {}),
    ...(role ? { role } : {}),
    limit,
  };
}

/** Label for a role filter chip (the undefined sentinel means "All roles"). */
export function membershipFeedRoleFilterLabel(role: MemberRole | undefined): string {
  return role ? (ROLE_LABEL[role] ?? role) : "All roles";
}

/** Friendly member label, falling back to the email then a stable placeholder. */
export function membershipFeedDisplayName(item?: MembershipFeedItem | null): string {
  const name = typeof item?.display_name === "string" ? item.display_name.trim() : "";
  if (name) return name;
  const email = typeof item?.email === "string" ? item.email.trim() : "";
  return email || UNKNOWN_MEMBER_LABEL;
}

/** Organization display name with a stable fallback for missing/blank values. */
export function membershipFeedOrgName(item?: MembershipFeedItem | null): string {
  const name = typeof item?.org_name === "string" ? item.org_name.trim() : "";
  return name || UNKNOWN_ORG_LABEL;
}

/** Uppercased first initial of a display name for the avatar chip. */
export function membershipFeedAvatarInitial(displayName?: string | null): string {
  const trimmed = typeof displayName === "string" ? displayName.trim() : "";
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

/** Role label/tone pair, with a stable fallback for unexpected roles. */
export function membershipFeedRole(role?: MemberRole | null): {
  readonly label: string;
  readonly tone: BadgeTone;
} {
  const known = role && MEMBER_ROLES.includes(role) ? role : null;
  return {
    label: known ? ROLE_LABEL[known] : (role ?? "Unknown"),
    tone: known ? ROLE_TONE[known] : "neutral",
  };
}

/** Relative "joined at" label; a missing timestamp renders as a placeholder. */
export function membershipFeedJoinedLabel(
  joinedAt?: string | null,
  now: number = Date.now(),
): string {
  return typeof joinedAt === "string" && joinedAt ? formatRelative(joinedAt, now) : "—";
}

/**
 * Map a canonical feed payload to render-ready rows, preserving wire order.
 * Malformed memberships are skipped and duplicate org+user pairs collapse so
 * React keys stay stable; missing identity fields get render-safe fallbacks.
 */
export function membershipFeedRows(
  feed: MembershipFeed | undefined,
  now: number = Date.now(),
): readonly MembershipFeedRow[] {
  const items: readonly MembershipFeedItem[] = feed?.items ?? [];
  const seen = new Set<string>();
  const rows: MembershipFeedRow[] = [];
  for (const item of items) {
    if (!item || typeof item.org_id !== "string" || typeof item.user_id !== "string") continue;
    if (!item.org_id || !item.user_id) continue;
    const key = `${item.org_id}:${item.user_id}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const displayName = membershipFeedDisplayName(item);
    const slug = typeof item.org_slug === "string" ? item.org_slug.trim() : "";
    const role = membershipFeedRole(item.role);
    const joinedAt = typeof item.joined_at === "string" ? item.joined_at : "";
    rows.push({
      key,
      orgId: item.org_id,
      orgName: membershipFeedOrgName(item),
      orgSlug: slug,
      orgHandle: slug ? `@${slug}` : "",
      userId: item.user_id,
      email: typeof item.email === "string" ? item.email : "",
      displayName,
      avatarInitial: membershipFeedAvatarInitial(displayName),
      hasAvatar: Boolean(item.avatar_url),
      role: (item.role ?? "viewer") as MemberRole,
      roleLabel: role.label,
      roleTone: role.tone,
      joinedAt,
      relativeTime: membershipFeedJoinedLabel(joinedAt, now),
    });
  }
  return rows;
}

/** Header description derived from visible rows and the untruncated total. */
export function membershipFeedSummary(rows: readonly MembershipFeedRow[], total?: number): string {
  if (rows.length === 0) return "No memberships";
  const count = Number.isFinite(total) ? (total as number) : rows.length;
  const newest = rows[0]?.displayName ?? "—";
  return `${count} ${count === 1 ? "membership" : "memberships"} · newest: ${newest}`;
}

/** Compact relative "generated at" label for the feed footer. */
export function membershipFeedGeneratedAtLabel(
  feed: MembershipFeed | undefined,
  now: number = Date.now(),
): string {
  if (!feed?.generated_at) return "";
  return formatRelative(feed.generated_at, now);
}

/** Scope-aware empty-state copy for the feed. */
export function membershipFeedEmptyDescription(scoped: boolean): string {
  return scoped
    ? "No memberships are available in this organization or role scope."
    : "No memberships will appear here until users join an organization.";
}

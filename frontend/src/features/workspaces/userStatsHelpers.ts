/**
 * Display models for the authoritative user/community statistics (C337/C339/C340
 * follow-up). Every value rendered by `UserStatsPanel` is derived here from the
 * raw `UserStats` payload so empty, partial, org-scoped and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. The role order mirrors the canonical
 * `MEMBER_ROLES` in `lib/organizationStats` (which this snapshot reuses via
 * `RoleMemberCount`) so the UI always shows a complete zero-filled breakdown.
 * An optional `org_id` scope narrows only the membership breakdowns: user
 * identity totals (accounts, avatars, average, newest account) stay global.
 */

import type { MemberRole, UserStats } from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";

export interface UserStatsStat {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface UserRoleRow {
  readonly role: MemberRole;
  readonly label: string;
  readonly count: number;
  /** Rounded share of all scoped memberships, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
  readonly tone: BadgeTone;
}

export interface UserOrganizationRow {
  readonly orgId: string;
  readonly label: string;
  readonly count: number;
  readonly percent: number;
  readonly fraction: number;
}

const ROLE_ORDER: readonly MemberRole[] = ["owner", "admin", "member", "viewer"];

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

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Compact relative label for a timestamp, or an empty string when absent. */
export function userStatsRelativeLabel(value?: string | null, now: number = Date.now()): string {
  if (!value) return "";
  return formatRelative(value, now);
}

/** Format a derived per-user average without noisy trailing zeros. */
export function formatUserAverage(value?: number | null): string {
  if (value === undefined || value === null || !Number.isFinite(value) || value < 0) return "—";
  return String(Math.round(value * 1000) / 1000);
}

/** Short, stable label for an organization id when no friendly name is known. */
export function shortUserOrgId(orgId: string): string {
  return orgId.length > 8 ? `${orgId.slice(0, 8)}…` : orgId;
}

/** Global identity counters plus newest-account recency. */
export function userStatsCards(
  stats?: UserStats,
  now: number = Date.now(),
): UserStatsStat[] {
  return [
    {
      key: "users",
      label: "Users",
      value: String(stats?.total_users ?? 0),
      hint: "Registered accounts",
    },
    {
      key: "avatar",
      label: "With avatar",
      value: String(stats?.with_avatar ?? 0),
      hint: "Accounts with avatar",
    },
    {
      key: "memberships",
      label: "Memberships",
      value: String(stats?.total_memberships ?? 0),
      hint: "Across organizations",
    },
    {
      key: "newest",
      label: "Newest user",
      value: userStatsRelativeLabel(stats?.newest_user_at, now) || "—",
      hint: "Last registered",
    },
  ];
}

/** Zero-filled membership-role distribution with a share per role. */
export function userRoleRows(stats?: UserStats): UserRoleRow[] {
  const counts = new Map<string, number>();
  for (const entry of stats?.by_role ?? []) {
    if (entry && Number.isFinite(entry.members)) counts.set(entry.role, entry.members);
  }
  const total = ROLE_ORDER.reduce((sum, role) => sum + (counts.get(role) ?? 0), 0);
  return ROLE_ORDER.map((role) => {
    const count = counts.get(role) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      role,
      label: ROLE_LABEL[role] ?? role,
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: ROLE_TONE[role] ?? "neutral",
    };
  });
}

/**
 * Per-organization member counts with a share of all scoped memberships. Rows
 * keep the backend's deterministic (descending count, then id) order; friendly
 * names are resolved through `orgNames` and fall back to a short id.
 */
export function userOrganizationRows(
  stats?: UserStats,
  orgNames: Readonly<Record<string, string>> = {},
): UserOrganizationRow[] {
  const total = stats?.total_memberships ?? 0;
  return [...(stats?.by_organization ?? [])]
    .filter((entry) => entry && Number.isFinite(entry.members))
    .sort((a, b) => b.members - a.members || a.org_id.localeCompare(b.org_id))
    .map((entry) => {
      const fraction = clamp01(total > 0 ? entry.members / total : 0);
      return {
        orgId: entry.org_id,
        label: orgNames[entry.org_id] || shortUserOrgId(entry.org_id),
        count: entry.members,
        fraction,
        percent: Math.round(fraction * 100),
      };
    });
}

/** Mean memberships per user, render-safe when absent. */
export function userAverageLabel(stats?: UserStats): string {
  return formatUserAverage(stats?.average_memberships_per_user);
}

/** True when the snapshot carries at least one user, avatar or membership. */
export function hasUserStatsData(stats?: UserStats): boolean {
  if (!stats) return false;
  return stats.total_users > 0 || stats.with_avatar > 0 || stats.total_memberships > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function userStatsGeneratedAtLabel(
  stats?: UserStats,
  now: number = Date.now(),
): string {
  return userStatsRelativeLabel(stats?.generated_at, now);
}

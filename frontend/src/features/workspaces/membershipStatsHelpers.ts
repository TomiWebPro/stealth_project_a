/**
 * Display models for the authoritative workspace membership statistics
 * (C361/C363/C364 follow-up). Every value rendered by `MembershipStatsPanel` is
 * derived here from the raw `MembershipStats` payload so empty, partial,
 * org-scoped and populated states stay consistent across mock and live
 * transports and JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. The role order and tones mirror the canonical
 * `MEMBER_ROLES`/`ROLE_TONE` used by the other workspace membership panels (this
 * snapshot reuses `RoleMemberCount`/`OrganizationMemberCount`), so the UI always
 * shows a complete zero-filled breakdown that cannot drift from those views.
 * An optional `org_id` scope narrows the breakdowns and counts; identity totals
 * stay scoped to the same snapshot returned by `/memberships/stats?org_id=`.
 */

import type { MemberRole, MembershipStats } from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";

export interface MembershipStatsStat {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface MembershipRoleRow {
  readonly role: MemberRole;
  readonly label: string;
  readonly count: number;
  /** Rounded share of all scoped memberships, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
  readonly tone: BadgeTone;
}

export interface MembershipOrganizationRow {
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
export function membershipStatsRelativeLabel(
  value?: string | null,
  now: number = Date.now(),
): string {
  if (!value) return "";
  return formatRelative(value, now);
}

/** Format a derived per-user average without noisy trailing zeros. */
export function formatMembershipAverage(value?: number | null): string {
  if (value === undefined || value === null || !Number.isFinite(value) || value < 0) return "—";
  return String(Math.round(value * 1000) / 1000);
}

/** Short, stable label for an organization id when no friendly name is known. */
export function shortMembershipOrgId(orgId: string): string {
  return orgId.length > 8 ? `${orgId.slice(0, 8)}…` : orgId;
}

/** Headline counters plus newest-membership recency. */
export function membershipStatsCards(
  stats?: MembershipStats,
  now: number = Date.now(),
): MembershipStatsStat[] {
  return [
    {
      key: "memberships",
      label: "Memberships",
      value: String(stats?.total_memberships ?? 0),
      hint: "In this scope",
    },
    {
      key: "organizations",
      label: "Organizations",
      value: String(stats?.total_organizations ?? 0),
      hint: "With members",
    },
    {
      key: "users",
      label: "Users",
      value: String(stats?.total_users ?? 0),
      hint: "Distinct participants",
    },
    {
      key: "newest",
      label: "Newest member",
      value: membershipStatsRelativeLabel(stats?.newest_membership_at, now) || "—",
      hint: "Last joined",
    },
  ];
}

/** Zero-filled membership-role distribution with a share per role. */
export function membershipRoleRows(stats?: MembershipStats): MembershipRoleRow[] {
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
export function membershipOrganizationRows(
  stats?: MembershipStats,
  orgNames: Readonly<Record<string, string>> = {},
): MembershipOrganizationRow[] {
  const total = stats?.total_memberships ?? 0;
  return [...(stats?.by_organization ?? [])]
    .filter((entry) => entry && Number.isFinite(entry.members))
    .sort((a, b) => b.members - a.members || a.org_id.localeCompare(b.org_id))
    .map((entry) => {
      const fraction = clamp01(total > 0 ? entry.members / total : 0);
      return {
        orgId: entry.org_id,
        label: orgNames[entry.org_id] || shortMembershipOrgId(entry.org_id),
        count: entry.members,
        fraction,
        percent: Math.round(fraction * 100),
      };
    });
}

/** Mean memberships per user, render-safe when absent. */
export function membershipAverageLabel(stats?: MembershipStats): string {
  return formatMembershipAverage(stats?.average_memberships_per_user);
}

/** True when the snapshot carries at least one membership, org or user. */
export function hasMembershipStatsData(stats?: MembershipStats): boolean {
  if (!stats) return false;
  return stats.total_memberships > 0 || stats.total_organizations > 0 || stats.total_users > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function membershipStatsGeneratedAtLabel(
  stats?: MembershipStats,
  now: number = Date.now(),
): string {
  return membershipStatsRelativeLabel(stats?.generated_at, now);
}

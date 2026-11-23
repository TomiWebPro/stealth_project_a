/**
 * Display models for the authoritative membership-domain overview (C564/C566/
 * C567 follow-up). The backend combines the same stats and feed projections the
 * dedicated `/memberships/stats` and `/memberships/feed` endpoints read, so the
 * overview cannot drift from those views — this module mirrors that by reusing
 * their canonical display helpers (`membershipStatsHelpers` and
 * `membershipFeedHelpers`). Every value rendered by
 * `MembershipDomainOverviewPanel` is derived here so JSX stays free of inline
 * derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown org) and
 * return zero-filled, render-safe values. Only `recent_memberships` is bounded by
 * `recent_limit`; counts, breakdowns, role/per-org distributions and recency
 * always describe the whole filtered scope. An unknown-but-valid org yields a
 * zero-filled snapshot (never a 404), matching both source views.
 */

import type { MembershipDomainOverviewOptions } from "../../lib/membershipDomainOverview";
import { MEMBER_ROLES } from "../../lib/organizationStats";
import type { MemberRole, MembershipDomainOverview, MembershipFeed, MembershipStats } from "../../lib/types";
import { membershipFeedRoleFilterLabel, membershipFeedRows, type MembershipFeedRow } from "./membershipFeedHelpers";
import {
  hasMembershipStatsData,
  membershipAverageLabel,
  membershipOrganizationRows,
  membershipRoleRows,
  membershipStatsCards,
  membershipStatsGeneratedAtLabel,
  membershipStatsRelativeLabel,
  type MembershipOrganizationRow,
  type MembershipRoleRow,
  type MembershipStatsStat,
} from "./membershipStatsHelpers";

/** Default bounded page of recent memberships (mirrors `lib/membershipDomainOverview`). */
export const DEFAULT_MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-membership list (router bound 1..50). */
export const MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

/** Role filter chips, prefixed by an "all roles" sentinel (undefined). */
export const MEMBERSHIP_DOMAIN_OVERVIEW_ROLES: readonly (MemberRole | undefined)[] = [
  undefined,
  ...MEMBER_ROLES,
];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Defensive non-negative number (the per-user average is a decimal, not a count). */
function nonNegativeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

/** Hook query options from the active org/role scopes and recent page size. */
export function buildMembershipDomainOverviewOptions(
  orgId: string | undefined,
  role: MemberRole | undefined,
  recentLimit: number,
): MembershipDomainOverviewOptions {
  return {
    ...(orgId ? { orgId } : {}),
    ...(role ? { role } : {}),
    recentLimit,
  };
}

/** Label for a role filter chip (the undefined sentinel means "All roles"). */
export function membershipDomainOverviewRoleFilterLabel(role: MemberRole | undefined): string {
  return membershipFeedRoleFilterLabel(role);
}

/** Chip label for a recent-page size. */
export function membershipDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `MembershipStats` view model so the stat-card, role/per-org distribution and
 * recency helpers can be reused unchanged (and stay consistent with the stats
 * panel).
 */
export function membershipDomainOverviewAsStats(
  overview?: MembershipDomainOverview | null,
): MembershipStats {
  return {
    total_memberships: nonNegativeCount(overview?.counts?.total_memberships),
    total_organizations: nonNegativeCount(overview?.counts?.total_organizations),
    total_users: nonNegativeCount(overview?.counts?.total_users),
    by_role: overview?.by_role ?? [],
    by_organization: overview?.by_organization ?? [],
    average_memberships_per_user: nonNegativeNumber(overview?.counts?.average_memberships_per_user),
    newest_membership_at: overview?.newest_membership_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_memberships` page onto the canonical
 * `MembershipFeed` view model so the recent rows reuse the feed panel's labels,
 * tones and recency. `total` is the whole-scope membership count, never the page
 * size.
 */
export function membershipDomainOverviewAsFeed(
  overview?: MembershipDomainOverview | null,
): MembershipFeed {
  return {
    items: overview?.recent_memberships ?? [],
    total: nonNegativeCount(overview?.counts?.total_memberships),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Authoritative whole-scope counters plus the number of memberships in this page. */
export function membershipDomainOverviewStatRows(
  overview?: MembershipDomainOverview | null,
  now: number = Date.now(),
): MembershipStatsStat[] {
  return [
    ...membershipStatsCards(membershipDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_memberships ?? []).length),
      hint: "Memberships in this page",
    },
  ];
}

/** Zero-filled owner/admin/member/viewer distribution, shared with the stats panel. */
export function membershipDomainOverviewRoleRows(
  overview?: MembershipDomainOverview | null,
): MembershipRoleRow[] {
  return membershipRoleRows(membershipDomainOverviewAsStats(overview));
}

/**
 * Per-organization member counts, shared with the stats panel. Friendly names
 * resolve through `orgNames` and fall back to a short id.
 */
export function membershipDomainOverviewOrganizationRows(
  overview?: MembershipDomainOverview | null,
  orgNames: Readonly<Record<string, string>> = {},
): MembershipOrganizationRow[] {
  return membershipOrganizationRows(membershipDomainOverviewAsStats(overview), orgNames);
}

/** Mean memberships per user, render-safe when absent. */
export function membershipDomainOverviewAverageLabel(
  overview?: MembershipDomainOverview | null,
): string {
  return membershipAverageLabel(membershipDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent memberships, shared with the feed panel. */
export function membershipDomainOverviewRecentRows(
  overview?: MembershipDomainOverview | null,
  now: number = Date.now(),
): readonly MembershipFeedRow[] {
  return membershipFeedRows(membershipDomainOverviewAsFeed(overview), now);
}

/** Compact relative recency label for the newest membership. */
export function membershipDomainOverviewNewestLabel(
  overview?: MembershipDomainOverview | null,
  now: number = Date.now(),
): string {
  return membershipStatsRelativeLabel(overview?.newest_membership_at, now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasMembershipDomainOverviewData(
  overview?: MembershipDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasMembershipStatsData(membershipDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function membershipDomainOverviewGeneratedAtLabel(
  overview?: MembershipDomainOverview | null,
  now: number = Date.now(),
): string {
  return membershipStatsGeneratedAtLabel(membershipDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope membership counters. */
export function membershipDomainOverviewSummary(
  overview?: MembershipDomainOverview | null,
): string {
  const stats = membershipDomainOverviewAsStats(overview);
  return `${stats.total_memberships} memberships · ${stats.total_organizations} orgs · ${stats.total_users} users`;
}

/** Scope-aware empty-state copy for the overview. */
export function membershipDomainOverviewEmptyDescription(
  orgScoped: boolean,
  roleScoped: boolean,
): string {
  if (orgScoped) {
    return "Memberships for this organization and role will appear here as teammates join.";
  }
  if (roleScoped) {
    return "Memberships with this role will appear here as teammates join organizations.";
  }
  return "Memberships will appear here as teammates join organizations across the workspace.";
}

/**
 * Display models for the authoritative user-domain overview (C549/C550/C551
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/users/stats` and `/users/feed` endpoints read, so the overview
 * cannot drift from those views — this module mirrors that by reusing their
 * canonical display helpers (`userStatsHelpers` and `userFeedHelpers`). Every
 * value rendered by `UserDomainOverviewPanel` is derived here so JSX stays free
 * of inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined`/`null` (query not settled / error / unknown
 * org) and return zero-filled, render-safe values. Only `recent_users` is bounded
 * by `recent_limit`; counts, breakdowns and recency always describe the whole
 * filtered scope. The optional `org_id` narrows the membership breakdowns while
 * user identity totals stay global, exactly like the source views.
 */

import type { UserDomainOverviewOptions } from "../../lib/userDomainOverview";
import type { UserDomainOverview, UserFeed, UserStats } from "../../lib/types";
import { userFeedRows, type UserFeedRow } from "./userFeedHelpers";
import {
  hasUserStatsData,
  userAverageLabel,
  userOrganizationRows,
  userRoleRows,
  userStatsCards,
  userStatsGeneratedAtLabel,
  userStatsRelativeLabel,
  type UserOrganizationRow,
  type UserRoleRow,
  type UserStatsStat,
} from "./userStatsHelpers";

/** Default bounded page of recent accounts (mirrors `lib/userDomainOverview`). */
export const DEFAULT_USER_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-account list (router bound 1..50). */
export const USER_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Defensive non-negative number (the per-user average is a decimal, not a count). */
function nonNegativeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

/** Hook query options from the active organization scope and recent page size. */
export function buildUserDomainOverviewOptions(
  orgId: string | undefined,
  recentLimit: number,
): UserDomainOverviewOptions {
  return {
    ...(orgId ? { orgId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `UserStats` view model so the stat-card, role/per-org distribution and recency
 * helpers can be reused unchanged (and stay consistent with the stats panel).
 */
export function userDomainOverviewAsStats(
  overview?: UserDomainOverview | null,
): UserStats {
  const counts = overview?.counts;
  return {
    total_users: nonNegativeCount(counts?.total_users),
    with_avatar: nonNegativeCount(counts?.with_avatar),
    total_memberships: nonNegativeCount(counts?.total_memberships),
    by_role: overview?.by_role ?? [],
    by_organization: overview?.by_organization ?? [],
    average_memberships_per_user: nonNegativeNumber(counts?.average_memberships_per_user),
    newest_user_at: overview?.newest_user_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_users` page onto the canonical
 * `UserFeed` view model so the recent rows reuse the feed panel's labels and
 * recency. `total` is the whole-scope user count, never the page size.
 */
export function userDomainOverviewAsFeed(
  overview?: UserDomainOverview | null,
): UserFeed {
  return {
    items: overview?.recent_users ?? [],
    total: nonNegativeCount(overview?.counts?.total_users),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Authoritative whole-scope counters plus the number of accounts in this page. */
export function userDomainOverviewStatRows(
  overview?: UserDomainOverview | null,
  now: number = Date.now(),
): UserStatsStat[] {
  return [
    ...userStatsCards(userDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_users ?? []).length),
      hint: "Accounts in this page",
    },
  ];
}

/** Zero-filled owner/admin/member/viewer membership distribution, shared with the stats panel. */
export function userDomainOverviewRoleRows(
  overview?: UserDomainOverview | null,
): UserRoleRow[] {
  return userRoleRows(userDomainOverviewAsStats(overview));
}

/**
 * Per-organization member counts, shared with the stats panel. Friendly names
 * resolve through `orgNames` and fall back to a short id.
 */
export function userDomainOverviewOrganizationRows(
  overview?: UserDomainOverview | null,
  orgNames: Readonly<Record<string, string>> = {},
): UserOrganizationRow[] {
  return userOrganizationRows(userDomainOverviewAsStats(overview), orgNames);
}

/** Mean memberships per user, render-safe when absent. */
export function userDomainOverviewAverageLabel(
  overview?: UserDomainOverview | null,
): string {
  return userAverageLabel(userDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent accounts, shared with the feed panel. */
export function userDomainOverviewRecentRows(
  overview?: UserDomainOverview | null,
  now: number = Date.now(),
): readonly UserFeedRow[] {
  return userFeedRows(userDomainOverviewAsFeed(overview), now);
}

/** Compact relative recency label for the newest account. */
export function userDomainOverviewNewestLabel(
  overview?: UserDomainOverview | null,
  now: number = Date.now(),
): string {
  return userStatsRelativeLabel(overview?.newest_user_at, now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasUserDomainOverviewData(
  overview?: UserDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasUserStatsData(userDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function userDomainOverviewGeneratedAtLabel(
  overview?: UserDomainOverview | null,
  now: number = Date.now(),
): string {
  return userStatsGeneratedAtLabel(userDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope community counters. */
export function userDomainOverviewSummary(
  overview?: UserDomainOverview | null,
): string {
  const stats = userDomainOverviewAsStats(overview);
  return `${stats.total_users} users · ${stats.total_memberships} memberships · ${stats.with_avatar} avatars`;
}

/** Scope-aware empty-state copy for the overview. */
export function userDomainOverviewEmptyDescription(orgScoped: boolean): string {
  return orgScoped
    ? "Accounts and membership activity scoped to this organization will appear here as teammates join."
    : "Accounts and memberships will appear here with whole-scope community metrics and a bounded account page.";
}

/** Chip label for a recent-page size. */
export function userDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}

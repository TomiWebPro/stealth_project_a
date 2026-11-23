/**
 * Display models for the authoritative organization-domain overview (C541/C543/
 * C544 follow-up). The backend combines the same stats and feed projections the
 * dedicated `/orgs/stats` and `/orgs/feed` endpoints read, so the overview cannot
 * drift from those views — this module mirrors that by reusing their canonical
 * display helpers (`organizationStatsHelpers` and `organizationFeedHelpers`).
 * Every value rendered by `OrganizationDomainOverviewPanel` is derived here so
 * JSX stays free of inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown org) and
 * return zero-filled, render-safe values. Only `recent_organizations` is bounded
 * by `recent_limit`; counts, breakdowns and recency always describe the whole
 * filtered scope.
 */

import type { OrganizationDomainOverviewOptions } from "../../lib/organizationDomainOverview";
import type { OrganizationDomainOverview, OrganizationFeed, OrganizationStats } from "../../lib/types";
import { organizationFeedRows, type OrganizationFeedRow } from "./organizationFeedHelpers";
import {
  hasOrganizationStatsData,
  organizationAverageLabel,
  organizationMemberRows,
  organizationRoleRows,
  organizationStatsCards,
  organizationStatsGeneratedAtLabel,
  organizationStatsRelativeLabel,
  type OrganizationMemberRow,
  type OrganizationRoleRow,
  type OrganizationStatsStat,
} from "./organizationStatsHelpers";

/** Default bounded page of recent organizations (mirrors `lib/organizationDomainOverview`). */
export const DEFAULT_ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-organization list (router bound 1..50). */
export const ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Defensive non-negative number (the per-org average is a decimal, not a count). */
function nonNegativeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

/** Hook query options from the active organization scope and recent page size. */
export function buildOrganizationDomainOverviewOptions(
  orgId: string | undefined,
  recentLimit: number,
): OrganizationDomainOverviewOptions {
  return {
    ...(orgId ? { orgId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `OrganizationStats` view model so the stat-card, role/per-org distribution and
 * recency helpers can be reused unchanged (and stay consistent with the stats
 * panel).
 */
export function organizationDomainOverviewAsStats(
  overview?: OrganizationDomainOverview | null,
): OrganizationStats {
  return {
    total_organizations: nonNegativeCount(overview?.counts?.total_organizations),
    total_members: nonNegativeCount(overview?.counts?.total_members),
    total_users: nonNegativeCount(overview?.counts?.total_users),
    by_role: overview?.by_role ?? [],
    by_organization: overview?.by_organization ?? [],
    average_members_per_org: nonNegativeNumber(overview?.counts?.average_members_per_org),
    newest_org_at: overview?.newest_org_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_organizations` page onto the canonical
 * `OrganizationFeed` view model so the recent rows reuse the feed panel's labels
 * and recency. `total` is the whole-scope organization count, never the page size.
 */
export function organizationDomainOverviewAsFeed(
  overview?: OrganizationDomainOverview | null,
): OrganizationFeed {
  return {
    items: overview?.recent_organizations ?? [],
    total: nonNegativeCount(overview?.counts?.total_organizations),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Authoritative whole-scope counters plus the number of orgs in this page. */
export function organizationDomainOverviewStatRows(
  overview?: OrganizationDomainOverview | null,
  now: number = Date.now(),
): OrganizationStatsStat[] {
  return [
    ...organizationStatsCards(organizationDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_organizations ?? []).length),
      hint: "Organizations in this page",
    },
  ];
}

/** Zero-filled owner/admin/member/viewer distribution, shared with the stats panel. */
export function organizationDomainOverviewRoleRows(
  overview?: OrganizationDomainOverview | null,
): OrganizationRoleRow[] {
  return organizationRoleRows(organizationDomainOverviewAsStats(overview));
}

/**
 * Per-organization member counts, shared with the stats panel. Friendly names
 * resolve through `orgNames` and fall back to a short id.
 */
export function organizationDomainOverviewMemberRows(
  overview?: OrganizationDomainOverview | null,
  orgNames: Readonly<Record<string, string>> = {},
): OrganizationMemberRow[] {
  return organizationMemberRows(organizationDomainOverviewAsStats(overview), orgNames);
}

/** Mean members per organization, render-safe when absent. */
export function organizationDomainOverviewAverageLabel(
  overview?: OrganizationDomainOverview | null,
): string {
  return organizationAverageLabel(organizationDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent organizations, shared with the feed panel. */
export function organizationDomainOverviewRecentRows(
  overview?: OrganizationDomainOverview | null,
  now: number = Date.now(),
): readonly OrganizationFeedRow[] {
  return organizationFeedRows(organizationDomainOverviewAsFeed(overview), now);
}

/** Compact relative recency label for the newest organization. */
export function organizationDomainOverviewNewestLabel(
  overview?: OrganizationDomainOverview | null,
  now: number = Date.now(),
): string {
  return organizationStatsRelativeLabel(overview?.newest_org_at, now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasOrganizationDomainOverviewData(
  overview?: OrganizationDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasOrganizationStatsData(organizationDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function organizationDomainOverviewGeneratedAtLabel(
  overview?: OrganizationDomainOverview | null,
  now: number = Date.now(),
): string {
  return organizationStatsGeneratedAtLabel(organizationDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope membership counters. */
export function organizationDomainOverviewSummary(
  overview?: OrganizationDomainOverview | null,
): string {
  const stats = organizationDomainOverviewAsStats(overview);
  return `${stats.total_organizations} orgs · ${stats.total_members} members · ${stats.total_users} users`;
}

/** Scope-aware empty-state copy for the overview. */
export function organizationDomainOverviewEmptyDescription(orgScoped: boolean): string {
  return orgScoped
    ? "Membership for this organization will appear here as teammates join and projects are added."
    : "Organizations will appear here as shared team spaces are created across the workspace.";
}

/** Chip label for a recent-page size. */
export function organizationDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}

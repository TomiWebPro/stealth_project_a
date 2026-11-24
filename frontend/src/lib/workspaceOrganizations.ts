/**
 * Authoritative workspace organization-board derivation + query helpers (C659
 * follow-up).
 *
 * The backend (`WorkspaceOrganizationsRepository`) keeps no second index: it
 * pages over the same authoritative organization feed that backs `/orgs/feed`
 * and composes every row from the canonical `OrganizationOverviewRepository.overview`
 * derivation, so the board cannot drift from `/orgs/{org_id}/overview`. The
 * zero-filled `by_role` breakdown reuses `OrganizationStatsRepository.stats`
 * (backing `/orgs/stats`) so it agrees with that snapshot for the same optional
 * `org_id` scope.
 *
 * Rows follow the feed's deterministic descending `(created_at, org_id)` order.
 * An optional `org_id` narrows only the top-level `by_role` breakdown — the
 * organization list, each row's global counts/breakdown and `total` stay global,
 * matching `/orgs/feed` and `/orgs/stats?org_id=`. `total` and `by_role` are never
 * bounded by `limit`; only `organizations` is a bounded page.
 *
 * `lib/workspaceOrganizations` reproduces that composition from the shared mock
 * seeds — reusing the canonical org-feed, single-org-overview and org-stats
 * helpers — so mock mode stays at parity with live `/workspace/organizations` and
 * the parity guard can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { MEMBER_ROLES } from "./organizationStats";
import { deriveOrganizationFeed } from "./organizationFeed";
import { deriveOrganizationOverview } from "./organizationOverview";
import type { OrganizationOverviewSeeds } from "./organizationOverview";
import { deriveOrganizationStats } from "./organizationStats";
import type { RoleMemberCount, User, WorkspaceOrganizationBoard } from "./types";

/** Optional filters mirrored from the authoritative `/workspace/organizations` endpoint. */
export interface WorkspaceOrganizationsBoardOptions {
  readonly orgId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceOrganizationsBoardSeeds extends OrganizationOverviewSeeds {
  readonly users: readonly User[];
}

export const DEFAULT_WORKSPACE_ORGANIZATIONS_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `org_id` and `limit` bounds (ge=1, le=100)
 * so mock and live fail identically with the shared normalized 422 envelope.
 */
export function validateWorkspaceOrganizationsBoardArgs(
  options: WorkspaceOrganizationsBoardOptions = {},
): void {
  if (options.orgId !== undefined && !UUID_PATTERN.test(options.orgId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid organization id.",
      details: [{ field: "org_id", message: "org_id must be a valid UUID" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Organization board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * organization feed over the authoritative store (unbounded here), apply only
 * the `limit` page, reuse the canonical org-stats `by_role` breakdown for the
 * same optional `org_id` scope, then compose a bounded page where each row
 * reuses the canonical single-organization overview derivation (without its
 * recent pages). An empty scope yields a zero-filled board with an empty page
 * (never an error).
 */
export function deriveWorkspaceOrganizations(
  seeds: WorkspaceOrganizationsBoardSeeds,
  options: WorkspaceOrganizationsBoardOptions = {},
): WorkspaceOrganizationBoard {
  const { orgId, limit = DEFAULT_WORKSPACE_ORGANIZATIONS_BOARD_LIMIT } = options;
  const overviewSeeds: OrganizationOverviewSeeds = {
    organizations: seeds.organizations,
    members: seeds.members,
    projects: seeds.projects,
    now: seeds.now,
  };

  const feed = deriveOrganizationFeed(
    seeds.organizations,
    seeds.members,
    seeds.projects,
    seeds.now,
    { limit: Number.MAX_SAFE_INTEGER },
  );
  const items = feed.items ?? [];

  const byRole: RoleMemberCount[] =
    deriveOrganizationStats(
      seeds.organizations,
      seeds.members,
      seeds.users,
      seeds.now,
      { ...(orgId !== undefined ? { orgId } : {}) },
    ).by_role ?? MEMBER_ROLES.map((role) => ({ role, members: 0 }));

  const organizations = items.slice(0, limit).map((item) => {
    const overview = deriveOrganizationOverview(item.org_id, overviewSeeds, {
      recentLimit: 0,
    });
    return {
      org_id: overview.org_id,
      name: overview.name,
      slug: overview.slug,
      created_at: overview.created_at,
      counts: overview.counts,
      by_role: overview.by_role,
    };
  });

  return {
    organizations,
    total: items.length,
    by_role: byRole,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/organizations` request. */
export function workspaceOrganizationsBoardQueryParams(
  options: WorkspaceOrganizationsBoardOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId, limit: options.limit };
}

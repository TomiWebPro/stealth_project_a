/**
 * Authoritative workspace membership-board derivation + query helpers (C671
 * follow-up).
 *
 * The backend (`WorkspaceMembershipsRepository`) keeps no second index: it pages
 * over the same authoritative membership feed that backs `/memberships/feed` and
 * composes every row from the canonical `MembershipOverviewRepository.overview`
 * derivation, so the board cannot drift from
 * `/orgs/{org_id}/members/{user_id}/overview`. The zero-filled `by_role`/
 * `by_organization` breakdowns reuse `MembershipStatsRepository.stats` (backing
 * `/memberships/stats`) so they agree with that snapshot for the same optional
 * `org_id`/`role` scope. All reads are fresh on every call.
 *
 * Rows follow the feed's deterministic newest-first `(joined_at, org_id,
 * user_id)` order. An optional `org_id`/`role` narrows rows, `total` and both
 * breakdowns together; `total` and the breakdowns are never bounded by `limit`
 * — only `memberships` is a bounded page. An unknown-but-valid org yields a
 * zero-filled board (matching the feed/stats), while an orphan membership (a
 * deleted org/user) is kept by the feed but resolves to zero activity counts
 * rather than being dropped or failing the whole board.
 *
 * `lib/workspaceMemberships` reproduces that composition from the shared mock
 * seeds — reusing the canonical membership-feed, single-membership-overview and
 * membership-stats helpers — so mock mode stays at parity with live
 * `/workspace/memberships` and the parity guard can drive both transports over
 * identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveMembershipFeed } from "./membershipFeed";
import type { MembershipFeedOptions } from "./membershipFeed";
import { deriveMembershipOverview } from "./membershipOverview";
import type { MembershipOverviewSeeds } from "./membershipOverview";
import { deriveMembershipStats } from "./membershipStats";
import { MEMBER_ROLES } from "./organizationStats";
import type {
  MemberRole,
  MembershipOverviewCounts,
  WorkspaceMembershipBoard,
  WorkspaceMembershipRow,
} from "./types";

/** Optional scope/page bound mirrored from the authoritative `/workspace/memberships` endpoint. */
export interface WorkspaceMembershipsBoardOptions {
  readonly orgId?: string;
  readonly role?: MemberRole;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceMembershipsBoardSeeds extends MembershipOverviewSeeds {}

export const DEFAULT_WORKSPACE_MEMBERSHIPS_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ZERO_COUNTS: MembershipOverviewCounts = {
  projects: 0,
  conversations: 0,
  comments: 0,
  presence: 0,
};

/**
 * Mirror the router's optional-UUID `org_id`, canonical `role` and `limit`
 * (ge=1, le=100) bounds so mock and live fail identically with the shared
 * normalized 422 envelope. An unknown-but-valid org is not an error — it yields
 * a zero-filled board.
 */
export function validateWorkspaceMembershipsBoardArgs(
  options: WorkspaceMembershipsBoardOptions = {},
): void {
  if (options.orgId !== undefined && !UUID_PATTERN.test(options.orgId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid organization id.",
      details: [{ field: "org_id", message: "org_id must be a valid UUID" }],
    });
  }
  if (options.role !== undefined && !MEMBER_ROLES.includes(options.role)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid membership role.",
      details: [{ field: "role", message: "role must be a canonical membership role" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Membership board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * membership feed over the authoritative members (unbounded here, so `total` is
 * the whole filtered scope), count the whole filtered scope into the canonical
 * membership-stats breakdowns, then compose a bounded page where each row reuses
 * the canonical single-membership overview counts. A membership whose org/user
 * cannot be resolved by the overview keeps its feed identity with zero counts.
 * An empty scope yields a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceMemberships(
  seeds: WorkspaceMembershipsBoardSeeds,
  options: WorkspaceMembershipsBoardOptions = {},
): WorkspaceMembershipBoard {
  const { limit = DEFAULT_WORKSPACE_MEMBERSHIPS_BOARD_LIMIT } = options;
  const scope: Pick<WorkspaceMembershipsBoardOptions, "orgId" | "role"> = {
    ...(options.orgId !== undefined ? { orgId: options.orgId } : {}),
    ...(options.role !== undefined ? { role: options.role } : {}),
  };
  const feedOptions: MembershipFeedOptions = { ...scope, limit: Number.MAX_SAFE_INTEGER };
  const feed = deriveMembershipFeed(
    {
      organizations: seeds.organizations,
      users: seeds.users,
      members: seeds.members,
      now: seeds.now,
    },
    feedOptions,
  );
  const stats = deriveMembershipStats(
    { organizations: seeds.organizations, members: seeds.members, now: seeds.now },
    scope,
  );

  const rows: WorkspaceMembershipRow[] = (feed.items ?? []).slice(0, limit).map((item) => {
    let counts: MembershipOverviewCounts = ZERO_COUNTS;
    try {
      // Row projections do not need the overview's recent pages; only identity
      // and whole-scope counts are surfaced by the board.
      counts = deriveMembershipOverview(item.org_id, item.user_id, seeds, {
        recentLimit: 0,
      }).counts;
    } catch (cause) {
      // Orphan memberships (deleted org/user) are kept by the feed but cannot be
      // resolved by the overview; keep zero counts rather than dropping the row.
      if (!(cause instanceof ApiError && cause.status === 404)) throw cause;
    }
    return {
      org_id: item.org_id,
      org_name: item.org_name,
      org_slug: item.org_slug,
      user_id: item.user_id,
      email: item.email,
      display_name: item.display_name,
      avatar_url: item.avatar_url,
      role: item.role,
      joined_at: item.joined_at,
      counts,
    };
  });

  return {
    memberships: rows,
    total: feed.total,
    by_role: stats.by_role,
    by_organization: stats.by_organization,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/memberships` request. */
export function workspaceMembershipsBoardQueryParams(
  options: WorkspaceMembershipsBoardOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId, role: options.role, limit: options.limit };
}

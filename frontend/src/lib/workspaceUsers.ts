/**
 * Authoritative workspace user-board derivation + query helpers (C647 follow-up).
 *
 * The backend (`WorkspaceUsersRepository`) keeps no second index: it pages over
 * the same authoritative user feed that backs `/users/feed` and composes every
 * row from the canonical `UserOverviewRepository.overview` derivation, so the
 * board cannot drift from `/users/{user_id}/overview`. The zero-filled `by_role`
 * breakdown reuses `UserStatsRepository.stats` (backing `/users/stats`) so it
 * agrees with that snapshot for the same optional `org_id` scope.
 *
 * Rows follow the feed's deterministic descending `(created_at, user_id)`
 * order. An optional `org_id` narrows only the feed's joined membership counts
 * and the `by_role` breakdown — the account list, per-row global counts/
 * memberships and `total` stay global, matching `/users/feed` and
 * `/users/stats?org_id=`. `total` and `by_role` are never bounded by `limit`;
 * only `users` is a bounded page.
 *
 * `lib/workspaceUsers` reproduces that composition from the shared mock seeds —
 * reusing the canonical user-feed, single-user-overview and user-stats helpers —
 * so mock mode stays at parity with live `/workspace/users` and the parity guard
 * can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import { deriveUserFeed } from "./userFeed";
import { deriveUserOverview } from "./userOverview";
import { deriveUserStats } from "./userStats";
import type {
  Comment,
  Conversation,
  Organization,
  Presence,
  Project,
  RoleMemberCount,
  User,
  WorkspaceUserBoard,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/users` endpoint. */
export interface WorkspaceUsersBoardOptions {
  readonly orgId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceUsersBoardSeeds {
  readonly users: readonly User[];
  readonly organizations: readonly Organization[];
  /** Membership documents carrying the authoritative `org_id` discriminator. */
  readonly members: readonly OrganizationMemberRecord[];
  readonly projects: readonly Project[];
  readonly conversations: readonly Conversation[];
  readonly comments: readonly Comment[];
  readonly presence: readonly Presence[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_USERS_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `org_id` and `limit` bounds (ge=1, le=100)
 * so mock and live fail identically with the shared normalized 422 envelope.
 */
export function validateWorkspaceUsersBoardArgs(
  options: WorkspaceUsersBoardOptions = {},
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
      message: "User board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * user feed over the authoritative store (unbounded here), apply the optional
 * org scope and page, reuse the canonical user-stats `by_role` breakdown for the
 * same scope, then compose a bounded page where each row reuses the canonical
 * single-user overview derivation (without its recent pages). An empty scope
 * yields a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceUsers(
  seeds: WorkspaceUsersBoardSeeds,
  options: WorkspaceUsersBoardOptions = {},
): WorkspaceUserBoard {
  const { orgId, limit = DEFAULT_WORKSPACE_USERS_BOARD_LIMIT } = options;

  const feed = deriveUserFeed(
    seeds.users,
    seeds.organizations,
    seeds.members,
    seeds.now,
    { ...(orgId !== undefined ? { orgId } : {}), limit: Number.MAX_SAFE_INTEGER },
  );
  const items = feed.items ?? [];

  const byRole: RoleMemberCount[] =
    deriveUserStats(
      {
        users: seeds.users,
        organizations: seeds.organizations,
        members: seeds.members,
        now: seeds.now,
      },
      { ...(orgId !== undefined ? { orgId } : {}) },
    ).by_role ?? MEMBER_ROLES.map((role) => ({ role, members: 0 }));

  const users = items.slice(0, limit).map((item) => {
    const overview = deriveUserOverview(
      item.user_id,
      {
        users: seeds.users,
        organizations: seeds.organizations,
        members: seeds.members,
        projects: seeds.projects,
        conversations: seeds.conversations,
        comments: seeds.comments,
        presence: seeds.presence,
        now: seeds.now,
      },
      { recentLimit: 0 },
    );
    return {
      user_id: overview.user_id,
      email: overview.email,
      display_name: overview.display_name,
      avatar_url: overview.avatar_url,
      created_at: overview.created_at,
      counts: overview.counts,
      memberships: overview.memberships,
    };
  });

  return {
    users,
    total: items.length,
    by_role: byRole,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/users` request. */
export function workspaceUsersBoardQueryParams(
  options: WorkspaceUsersBoardOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId, limit: options.limit };
}

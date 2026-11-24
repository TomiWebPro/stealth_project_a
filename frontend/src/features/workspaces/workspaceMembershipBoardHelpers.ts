/**
 * Display models for the authoritative workspace membership board (C671
 * backend / C673 mocks / C674 CI follow-up). Every value rendered by
 * `WorkspaceMembershipBoardPanel` is derived here from the raw
 * `WorkspaceMembershipBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Row identity/role/relative-time labels reuse
 * the canonical membership-feed helpers and each row's whole-scope counts reuse
 * the single-membership-overview derivation, so this board cannot drift from
 * `/memberships/feed`, `/orgs/{org_id}/members/{user_id}/overview` or
 * `/memberships/stats`. The zero-filled `by_role`/`by_organization` breakdowns
 * reuse the canonical membership-stats helpers (they only read those buckets).
 */

import { MEMBER_ROLES } from "../../lib/organizationStats";
import {
  DEFAULT_WORKSPACE_MEMBERSHIPS_BOARD_LIMIT,
  type WorkspaceMembershipsBoardOptions,
} from "../../lib/workspaceMemberships";
import type {
  MemberRole,
  MembershipOverview,
  MembershipStats,
  Organization,
  WorkspaceMembershipBoard,
  WorkspaceMembershipRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  membershipFeedAvatarInitial,
  membershipFeedDisplayName,
  membershipFeedJoinedLabel,
  membershipFeedOrgName,
  membershipFeedRole,
  membershipFeedRoleFilterLabel,
} from "./membershipFeedHelpers";
import { membershipOverviewCounts } from "./membershipOverviewHelpers";
import {
  membershipOrganizationRows,
  membershipRoleRows,
  shortMembershipOrgId,
} from "./membershipStatsHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_MEMBERSHIP_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Role filter chips, prefixed by an "all roles" sentinel (undefined). */
export const WORKSPACE_MEMBERSHIP_BOARD_ROLES: readonly (MemberRole | undefined)[] = [
  undefined,
  ...MEMBER_ROLES,
];

/** Hook query options from the active org/role scopes and page size. */
export function buildWorkspaceMembershipBoardOptions(
  orgId: string | undefined,
  role: MemberRole | undefined,
  limit: number = DEFAULT_WORKSPACE_MEMBERSHIPS_BOARD_LIMIT,
): WorkspaceMembershipsBoardOptions {
  const trimmed = orgId?.trim();
  return {
    ...(trimmed ? { orgId: trimmed } : {}),
    ...(role ? { role } : {}),
    limit,
  };
}

/** Label for a role filter chip (the undefined sentinel means "All roles"). */
export function workspaceMembershipBoardRoleFilterLabel(role: MemberRole | undefined): string {
  return membershipFeedRoleFilterLabel(role);
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

function plural(value: number, singular: string): string {
  return `${value} ${value === 1 ? singular : `${singular}s`}`;
}

/** Whole-scope organization chips; `orgId: undefined` is the unscoped "All" chip. */
export interface WorkspaceMembershipBoardScopeChip {
  readonly key: string;
  readonly label: string;
  readonly orgId: string | undefined;
}

/** Build the scope chips from the authoritative organization list, deduplicated by id. */
export function workspaceMembershipBoardScopeChips(
  organizations: readonly Organization[] | undefined,
): readonly WorkspaceMembershipBoardScopeChip[] {
  const chips: WorkspaceMembershipBoardScopeChip[] = [
    { key: "all", label: "All organizations", orgId: undefined },
  ];
  const seen = new Set<string>();
  for (const organization of organizations ?? []) {
    if (!organization || typeof organization.id !== "string" || !organization.id) continue;
    if (seen.has(organization.id)) continue;
    seen.add(organization.id);
    const name =
      typeof organization.name === "string" ? organization.name.trim() : "";
    const slug =
      typeof organization.slug === "string" ? organization.slug.trim() : "";
    const label = name || slug || shortMembershipOrgId(organization.id);
    chips.push({ key: organization.id, label, orgId: organization.id });
  }
  return chips;
}

/**
 * Compact overview-shared count line for one membership row. Reuses the canonical
 * single-membership-overview zero-fill so the four activity counts agree with
 * `/orgs/{org_id}/members/{user_id}/overview` (only the formatting is local).
 */
export function workspaceMembershipBoardCountsLabel(
  row?: WorkspaceMembershipRow | null,
): string {
  const overviewLike: MembershipOverview = {
    org_id: row?.org_id ?? "",
    org_name: row?.org_name ?? "",
    org_slug: row?.org_slug ?? "",
    user_id: row?.user_id ?? "",
    email: row?.email ?? "",
    display_name: row?.display_name ?? "",
    role: row?.role ?? "viewer",
    joined_at: row?.joined_at ?? "",
    counts: row?.counts ?? { projects: 0, conversations: 0, comments: 0, presence: 0 },
    generated_at: "",
  };
  const counts = membershipOverviewCounts(overviewLike);
  return [
    plural(counts.projects, "project"),
    plural(counts.conversations, "conversation"),
    plural(counts.comments, "comment"),
    plural(counts.presence, "session"),
  ].join(" · ");
}

/** Render-ready row for one membership in the workspace board. */
export interface WorkspaceMembershipBoardRowModel {
  readonly key: string;
  readonly displayName: string;
  readonly avatarInitial: string;
  readonly hasAvatar: boolean;
  readonly orgName: string;
  readonly orgHandle: string;
  readonly email: string;
  readonly roleLabel: string;
  readonly roleTone: BadgeTone;
  readonly countsLabel: string;
  readonly joinedAt: string;
  readonly relativeTime: string;
}

/**
 * Map the canonical board page into render-ready rows, preserving wire order.
 * Malformed org/user ids are skipped and duplicate org+user pairs collapse so
 * React keys stay stable; missing identity fields get render-safe fallbacks.
 * Identity, role and recency come from the membership-feed helpers and the
 * activity counts from the single-membership-overview helper.
 */
export function workspaceMembershipBoardRows(
  board?: WorkspaceMembershipBoard,
  now: number = Date.now(),
): readonly WorkspaceMembershipBoardRowModel[] {
  const memberships: readonly WorkspaceMembershipRow[] = board?.memberships ?? [];
  const seen = new Set<string>();
  const rows: WorkspaceMembershipBoardRowModel[] = [];
  for (const row of memberships) {
    if (!row || typeof row.org_id !== "string" || !row.org_id) continue;
    if (typeof row.user_id !== "string" || !row.user_id) continue;
    const key = `${row.org_id}:${row.user_id}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const displayName = membershipFeedDisplayName(row);
    const role = membershipFeedRole(row.role);
    const slug = typeof row.org_slug === "string" ? row.org_slug.trim() : "";
    const joinedAt = typeof row.joined_at === "string" ? row.joined_at : "";
    rows.push({
      key,
      displayName,
      avatarInitial: membershipFeedAvatarInitial(displayName),
      hasAvatar: Boolean(row.avatar_url),
      orgName: membershipFeedOrgName(row),
      orgHandle: slug ? `@${slug}` : "",
      email: typeof row.email === "string" ? row.email : "",
      roleLabel: role.label,
      roleTone: role.tone,
      countsLabel: workspaceMembershipBoardCountsLabel(row),
      joinedAt,
      relativeTime: membershipFeedJoinedLabel(joinedAt, now),
    });
  }
  return rows;
}

/**
 * Project the board's whole-scope metadata onto the canonical `MembershipStats`
 * view model so the role/organization breakdowns can be reused unchanged (and
 * stay consistent with the membership-stats panel). `total` and the breakdowns
 * describe the whole filtered scope, never the bounded `memberships` page.
 */
export function workspaceMembershipBoardAsStats(
  board?: WorkspaceMembershipBoard,
): MembershipStats {
  return {
    total_memberships: count(board?.total),
    total_organizations: (board?.by_organization ?? []).length,
    total_users: 0,
    by_role: board?.by_role ?? [],
    by_organization: board?.by_organization ?? [],
    average_memberships_per_user: 0,
    newest_membership_at: null,
    generated_at: board?.generated_at ?? "",
  };
}

/** One chip in a zero-filled whole-scope board breakdown. */
export interface WorkspaceMembershipBoardBreakdownChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled owner/admin/member/viewer breakdown from the whole scope. */
export function workspaceMembershipBoardRoleBreakdown(
  board?: WorkspaceMembershipBoard,
): readonly WorkspaceMembershipBoardBreakdownChip[] {
  return membershipRoleRows(workspaceMembershipBoardAsStats(board)).map((row) => ({
    key: row.role,
    label: row.label,
    count: count(row.count),
    tone: row.tone,
  }));
}

/** Friendly org names resolved from the board's own rows (bounded page only). */
export function workspaceMembershipBoardOrgNames(
  board?: WorkspaceMembershipBoard,
): Record<string, string> {
  const names: Record<string, string> = {};
  for (const row of board?.memberships ?? []) {
    if (!row || typeof row.org_id !== "string" || !row.org_id) continue;
    if (typeof row.org_name === "string" && row.org_name.trim()) {
      names[row.org_id] = row.org_name.trim();
    }
  }
  return names;
}

/** Count-descending per-organization breakdown from the whole scope. */
export function workspaceMembershipBoardOrganizationBreakdown(
  board?: WorkspaceMembershipBoard,
): readonly WorkspaceMembershipBoardBreakdownChip[] {
  return membershipOrganizationRows(
    workspaceMembershipBoardAsStats(board),
    workspaceMembershipBoardOrgNames(board),
  ).map((row) => ({
    key: row.orgId,
    label: row.label,
    count: count(row.count),
    tone: "neutral" as BadgeTone,
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceMembershipBoardSummary(
  rows: readonly WorkspaceMembershipBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No memberships";
  const scope = count(total ?? rows.length);
  const newest = rows[0];
  return `${plural(scope, "membership")} in scope · newest: ${newest?.displayName ?? "—"} in ${
    newest?.orgName ?? "—"
  }`;
}

/** True when the snapshot carries any membership (the whole-scope total is authoritative). */
export function hasWorkspaceMembershipBoardData(board?: WorkspaceMembershipBoard): boolean {
  return count(board?.total) > 0 || (board?.memberships?.length ?? 0) > 0;
}

/** Scope-aware empty-state copy for the board. */
export function workspaceMembershipBoardEmptyDescription(scoped: boolean): string {
  return scoped
    ? "No memberships are available in this organization or role scope. Try a different filter."
    : "Organization memberships will appear here as users join shared workspaces.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceMembershipBoardGeneratedAtLabel(
  board?: WorkspaceMembershipBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

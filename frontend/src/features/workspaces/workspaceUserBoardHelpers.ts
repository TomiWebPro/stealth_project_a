/**
 * Display models for the authoritative workspace user board (C647 backend /
 * C649 mocks / C650 CI follow-up). Every value rendered by
 * `WorkspaceUserBoardPanel` is derived here from the raw `WorkspaceUserBoard`
 * payload so loading/error/missing/empty/populated states stay consistent across
 * mock and live transports and the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Identity/avatar labels reuse the canonical
 * user-feed helpers, member-role labels/tones reuse the single-user overview
 * role helper, and the zero-filled `by_role` breakdown iterates the canonical
 * `MEMBER_ROLES` order — so this board cannot drift from `/users/feed`,
 * `/users/stats` or `/users/{id}/overview`.
 */

import { MEMBER_ROLES } from "../../lib/organizationStats";
import {
  DEFAULT_WORKSPACE_USERS_BOARD_LIMIT,
  type WorkspaceUsersBoardOptions,
} from "../../lib/workspaceUsers";
import type {
  Organization,
  RoleMemberCount,
  UserMembership,
  UserOverviewCounts,
  WorkspaceUserBoard,
  WorkspaceUserRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { userFeedAvatarInitial, userFeedDisplayName } from "./userFeedHelpers";
import { userOverviewRole } from "./userOverviewHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_USER_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Hook query options from the active organization scope and page size. */
export function buildWorkspaceUserBoardOptions(
  orgId?: string,
  limit: number = DEFAULT_WORKSPACE_USERS_BOARD_LIMIT,
): WorkspaceUsersBoardOptions {
  return {
    ...(orgId ? { orgId } : {}),
    limit,
  };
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
export interface WorkspaceUserBoardScopeChip {
  readonly key: string;
  readonly label: string;
  readonly orgId: string | undefined;
}

/** Build the scope chips from the authoritative organization list, deduplicated by id. */
export function workspaceUserBoardScopeChips(
  organizations: readonly Organization[] | undefined,
): readonly WorkspaceUserBoardScopeChip[] {
  const chips: WorkspaceUserBoardScopeChip[] = [
    { key: "all", label: "All organizations", orgId: undefined },
  ];
  const seen = new Set<string>();
  for (const organization of organizations ?? []) {
    if (!organization || typeof organization.id !== "string" || !organization.id) continue;
    if (seen.has(organization.id)) continue;
    seen.add(organization.id);
    const label =
      (typeof organization.name === "string" ? organization.name.trim() : "") ||
      (typeof organization.slug === "string" ? organization.slug.trim() : "") ||
      "Unknown organization";
    chips.push({ key: organization.id, label, orgId: organization.id });
  }
  return chips;
}

const COUNT_DEFS: readonly { readonly key: keyof UserOverviewCounts; readonly label: string }[] = [
  { key: "organizations", label: "orgs" },
  { key: "projects", label: "projects" },
  { key: "conversations", label: "chats" },
  { key: "comments", label: "comments" },
  { key: "presence", label: "presence" },
];

/** Canonical single-user overview counts as one compact line for a board row. */
export function workspaceUserBoardCountsLabel(counts?: UserOverviewCounts): string {
  return COUNT_DEFS.map(({ key, label }) => `${count(counts?.[key])} ${label}`).join(" · ");
}

/** Each membership projected into a compact "Org · Role" label. */
export function workspaceUserBoardMembershipLabels(
  memberships?: readonly UserMembership[],
): readonly string[] {
  return (memberships ?? []).map((membership) => {
    const orgName =
      (typeof membership?.org_name === "string" ? membership.org_name.trim() : "") ||
      "Unknown organization";
    return `${orgName} · ${userOverviewRole(membership?.role).label}`;
  });
}

/** Render-ready row for one account in the board. */
export interface WorkspaceUserBoardRowModel {
  readonly id: string;
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
  readonly avatarInitial: string;
  readonly hasAvatar: boolean;
  readonly countsLabel: string;
  readonly membershipLabels: readonly string[];
  readonly createdAt: string;
  readonly relativeTime: string;
}

/**
 * Map the canonical board page into render-ready rows, preserving wire order.
 * Malformed ids are skipped and duplicate ids collapse so React keys stay stable.
 */
export function workspaceUserBoardRows(
  board?: WorkspaceUserBoard,
  now: number = Date.now(),
): readonly WorkspaceUserBoardRowModel[] {
  const users: readonly WorkspaceUserRow[] = board?.users ?? [];
  const seen = new Set<string>();
  const rows: WorkspaceUserBoardRowModel[] = [];
  for (const row of users) {
    if (!row || typeof row.user_id !== "string" || !row.user_id || seen.has(row.user_id)) continue;
    seen.add(row.user_id);
    // Reuse the canonical feed fallback for a blank name; `membership_count` only
    // satisfies the feed row type and is never read by the display helper.
    const displayName = userFeedDisplayName({ ...row, membership_count: row.memberships?.length ?? 0 });
    rows.push({
      id: row.user_id,
      userId: row.user_id,
      displayName,
      email: typeof row.email === "string" ? row.email : "",
      avatarInitial: userFeedAvatarInitial(displayName),
      hasAvatar: Boolean(row.avatar_url),
      countsLabel: workspaceUserBoardCountsLabel(row.counts),
      membershipLabels: workspaceUserBoardMembershipLabels(row.memberships),
      createdAt: typeof row.created_at === "string" ? row.created_at : "",
      relativeTime: row.created_at ? formatRelative(row.created_at, now) : "—",
    });
  }
  return rows;
}

/** One chip in the zero-filled whole-scope role breakdown. */
export interface WorkspaceUserBoardBreakdownChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled owner/admin/member/viewer breakdown describing the whole scope. */
export function workspaceUserBoardRoleBreakdown(
  board?: WorkspaceUserBoard,
): readonly WorkspaceUserBoardBreakdownChip[] {
  const buckets: readonly RoleMemberCount[] = board?.by_role ?? [];
  return MEMBER_ROLES.map((role) => {
    const { label, tone } = userOverviewRole(role);
    return {
      key: role,
      label,
      count: count(buckets.find((bucket) => bucket.role === role)?.members),
      tone,
    };
  });
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceUserBoardSummary(
  rows: readonly WorkspaceUserBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No accounts";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "account")} in scope · newest: ${rows[0]?.displayName ?? "—"}`;
}

/** True when the snapshot carries any account (the whole-scope total is authoritative). */
export function hasWorkspaceUserBoardData(board?: WorkspaceUserBoard): boolean {
  return count(board?.total) > 0 || (board?.users?.length ?? 0) > 0;
}

/** Scope-aware empty-state copy for the board. */
export function workspaceUserBoardEmptyDescription(orgScoped: boolean): string {
  return orgScoped
    ? "No accounts are available in this organization scope. Try a different scope."
    : "Accounts will appear here as users join the studio.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceUserBoardGeneratedAtLabel(
  board?: WorkspaceUserBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

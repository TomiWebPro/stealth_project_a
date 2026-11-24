/**
 * Display models for the authoritative workspace organization board (C659
 * backend / C661 mocks / C662 CI follow-up). Every value rendered by
 * `WorkspaceOrganizationBoardPanel` is derived here from the raw
 * `WorkspaceOrganizationBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Row identity/count labels reuse the canonical
 * single-organization overview helpers and the zero-filled `by_role` breakdown
 * reuses the canonical org-stats role helper, so this board cannot drift from
 * `/orgs/{org_id}/overview`, `/orgs/stats` or `/workspace/organizations`.
 */

import {
  DEFAULT_WORKSPACE_ORGANIZATIONS_BOARD_LIMIT,
  type WorkspaceOrganizationsBoardOptions,
} from "../../lib/workspaceOrganizations";
import type {
  Organization,
  OrganizationOverview,
  OrganizationOverviewCounts,
  OrganizationStats,
  WorkspaceOrganizationBoard,
  WorkspaceOrganizationRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  organizationOverviewName,
  organizationOverviewShortId,
} from "./organizationOverviewHelpers";
import { organizationRoleRows } from "./organizationStatsHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_ORGANIZATION_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Hook query options from the active organization scope and page size. */
export function buildWorkspaceOrganizationBoardOptions(
  orgId?: string,
  limit: number = DEFAULT_WORKSPACE_ORGANIZATIONS_BOARD_LIMIT,
): WorkspaceOrganizationsBoardOptions {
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
export interface WorkspaceOrganizationBoardScopeChip {
  readonly key: string;
  readonly label: string;
  readonly orgId: string | undefined;
}

/** Build the scope chips from the authoritative organization list, deduplicated by id. */
export function workspaceOrganizationBoardScopeChips(
  organizations: readonly Organization[] | undefined,
): readonly WorkspaceOrganizationBoardScopeChip[] {
  const chips: WorkspaceOrganizationBoardScopeChip[] = [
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

/** Canonical single-organization overview counts as one compact line for a board row. */
export function workspaceOrganizationBoardCountsLabel(
  counts?: OrganizationOverviewCounts,
): string {
  return `${plural(count(counts?.members), "member")} · ${plural(count(counts?.projects), "project")}`;
}

/** One chip in the zero-filled whole-scope role breakdown. */
export interface WorkspaceOrganizationBoardBreakdownChip {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/**
 * Zero-filled owner/admin/member/viewer breakdown describing the whole scope.
 * Reuses the canonical org-stats role helper so labels and tones match
 * `/orgs/stats` exactly (the helper only reads `by_role`).
 */
export function workspaceOrganizationBoardRoleBreakdown(
  board?: WorkspaceOrganizationBoard,
): readonly WorkspaceOrganizationBoardBreakdownChip[] {
  return organizationRoleRows({ by_role: board?.by_role ?? [] } as OrganizationStats).map(
    (row) => ({ key: row.role, label: row.label, count: count(row.count), tone: row.tone }),
  );
}

/** Compact active-role label for one row, e.g. "Owner 1 · Member 3". */
export function workspaceOrganizationBoardRowRoleLabel(
  byRole?: readonly { readonly role?: unknown; readonly members?: unknown }[],
): string {
  const labels = organizationRoleRows({ by_role: byRole ?? [] } as OrganizationStats)
    .map((row) => ({ label: row.label, members: count(row.count) }))
    .filter((row) => row.members > 0)
    .map((row) => `${row.label} ${row.members}`);
  return labels.length > 0 ? labels.join(" · ") : "No members";
}

/** Render-ready row for one organization in the board. */
export interface WorkspaceOrganizationBoardRowModel {
  readonly id: string;
  readonly orgId: string;
  readonly displayName: string;
  readonly slugLabel: string;
  readonly shortIdLabel: string;
  readonly countsLabel: string;
  readonly roleLabel: string;
  readonly createdAt: string;
  readonly relativeTime: string;
}

/**
 * Map the canonical board page into render-ready rows, preserving wire order.
 * Malformed ids are skipped and duplicate ids collapse so React keys stay stable.
 */
export function workspaceOrganizationBoardRows(
  board?: WorkspaceOrganizationBoard,
  now: number = Date.now(),
): readonly WorkspaceOrganizationBoardRowModel[] {
  const organizations: readonly WorkspaceOrganizationRow[] = board?.organizations ?? [];
  const seen = new Set<string>();
  const rows: WorkspaceOrganizationBoardRowModel[] = [];
  for (const row of organizations) {
    if (!row || typeof row.org_id !== "string" || !row.org_id || seen.has(row.org_id)) continue;
    seen.add(row.org_id);
    const overviewLike: OrganizationOverview = {
      org_id: row.org_id,
      name: row.name,
      slug: row.slug,
      created_at: row.created_at,
      counts: row.counts ?? { members: 0, projects: 0 },
      by_role: row.by_role ?? [],
      generated_at: board?.generated_at ?? "",
    };
    rows.push({
      id: row.org_id,
      orgId: row.org_id,
      displayName: organizationOverviewName(overviewLike),
      slugLabel:
        typeof row.slug === "string" && row.slug.trim() !== "" ? `@${row.slug.trim()}` : "—",
      shortIdLabel: organizationOverviewShortId(row.org_id),
      countsLabel: workspaceOrganizationBoardCountsLabel(row.counts),
      roleLabel: workspaceOrganizationBoardRowRoleLabel(row.by_role),
      createdAt: typeof row.created_at === "string" ? row.created_at : "",
      relativeTime: row.created_at ? formatRelative(row.created_at, now) : "—",
    });
  }
  return rows;
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceOrganizationBoardSummary(
  rows: readonly WorkspaceOrganizationBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No organizations";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "organization")} in scope · newest: ${rows[0]?.displayName ?? "—"}`;
}

/** True when the snapshot carries any organization (the whole-scope total is authoritative). */
export function hasWorkspaceOrganizationBoardData(board?: WorkspaceOrganizationBoard): boolean {
  return count(board?.total) > 0 || (board?.organizations?.length ?? 0) > 0;
}

/** Scope-aware empty-state copy for the board. */
export function workspaceOrganizationBoardEmptyDescription(orgScoped: boolean): string {
  return orgScoped
    ? "No organizations are available in this scope. Try a different organization."
    : "Organizations will appear here as shared team spaces are created.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceOrganizationBoardGeneratedAtLabel(
  board?: WorkspaceOrganizationBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}

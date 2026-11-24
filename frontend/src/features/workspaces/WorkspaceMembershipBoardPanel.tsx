import { useState } from "react";
import { useOrganizations, useWorkspaceMemberships } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { MemberRole, WorkspaceMembershipBoard } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceMembershipBoardOptions,
  hasWorkspaceMembershipBoardData,
  WORKSPACE_MEMBERSHIP_BOARD_LIMITS,
  WORKSPACE_MEMBERSHIP_BOARD_ROLES,
  workspaceMembershipBoardEmptyDescription,
  workspaceMembershipBoardGeneratedAtLabel,
  workspaceMembershipBoardOrganizationBreakdown,
  workspaceMembershipBoardRoleBreakdown,
  workspaceMembershipBoardRoleFilterLabel,
  workspaceMembershipBoardRows,
  workspaceMembershipBoardScopeChips,
  workspaceMembershipBoardSummary,
  type WorkspaceMembershipBoardBreakdownChip,
  type WorkspaceMembershipBoardRowModel,
} from "./workspaceMembershipBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceMembershipBoardBreakdownChip[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-2xs text-content-subtle">{label}</span>
      {chips.map((chip) => (
        <Badge key={chip.key} tone={chip.tone}>
          {`${chip.label}: ${chip.count}`}
        </Badge>
      ))}
    </div>
  );
}

function BoardRow({ row }: { readonly row: WorkspaceMembershipBoardRowModel }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-overlay text-xs font-semibold text-content-muted"
      >
        {row.avatarInitial}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.email}>
            {row.displayName}
          </p>
          <span className="truncate font-mono text-2xs text-content-subtle" title={row.email}>
            {row.email}
          </span>
          <Badge tone={row.roleTone}>{row.roleLabel}</Badge>
          {row.hasAvatar ? <Badge tone="info">avatar</Badge> : null}
        </div>
        <p className="mt-1 truncate text-2xs text-content-muted" title={row.orgName}>
          {row.orgName}
          {row.orgHandle ? <span className="ml-1">· {row.orgHandle}</span> : null}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.joinedAt}>
        {row.relativeTime}
      </time>
    </li>
  );
}

function BoardContent({
  board,
  scoped,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceMembershipBoard;
  readonly scoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const rows = workspaceMembershipBoardRows(board);
  const generatedAt = workspaceMembershipBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3 p-4">
      <BreakdownStrip
        label="By role"
        chips={workspaceMembershipBoardRoleBreakdown(board)}
      />
      <BreakdownStrip
        label="By organization"
        chips={workspaceMembershipBoardOrganizationBreakdown(board)}
      />
      {!hasWorkspaceMembershipBoardData(board) ? (
        <EmptyState
          title="No memberships on the board"
          description={workspaceMembershipBoardEmptyDescription(scoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow key={row.key} row={row} />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Membership rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_MEMBERSHIP_BOARD_LIMITS.map((value) => (
          <Button
            key={value}
            variant={limit === value ? "primary" : "secondary"}
            size="sm"
            aria-pressed={limit === value}
            onClick={() => onLimitChange(value)}
          >
            {value}
          </Button>
        ))}
      </div>
    </div>
  );
}

export interface WorkspaceMembershipBoardPanelProps {
  /** Optional initial organization scope; `undefined` shows the workspace-wide board. */
  readonly orgId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace membership board (C671 backend / C673 mocks / C674
 * CI follow-up), backed by the `useWorkspaceMemberships` query hook so the same
 * view works in mock and live mode. Organization and role filter chips plus
 * page-size chips drive the query; rows reuse the canonical membership-feed
 * identity/role labels and single-membership-overview counts, and the zero-filled
 * `by_role`/`by_organization` breakdowns agree with `/memberships/stats`.
 * Renders explicit loading, error, missing-data, empty and populated states, and
 * derives every display value in `workspaceMembershipBoardHelpers`. Rows stay
 * read-only because there is no membership-detail route; no new route is added.
 */
export function WorkspaceMembershipBoardPanel({
  orgId,
  title = "Workspace membership board",
  description =
    "Organization memberships with authoritative overview counts and zero-filled role/organization breakdowns.",
}: WorkspaceMembershipBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [scopeOrgId, setScopeOrgId] = useState<string | undefined>(orgId);
  const [role, setRole] = useState<MemberRole | undefined>(undefined);
  const organizations = useOrganizations().data ?? [];
  const scopeChips = workspaceMembershipBoardScopeChips(organizations);
  const { data, isPending, isError, error, refetch } = useWorkspaceMemberships(
    buildWorkspaceMembershipBoardOptions(scopeOrgId, role, limit),
  );
  const rows = workspaceMembershipBoardRows(data);
  const summary = workspaceMembershipBoardSummary(rows, data?.total);
  const scoped = Boolean(scopeOrgId || role);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={rows.length === 0 ? description : summary} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Workspace membership board organization scope"
        >
          <span className="text-2xs text-content-subtle">Organization</span>
          {scopeChips.map((chip) => (
            <Button
              key={chip.key}
              variant={scopeOrgId === chip.orgId ? "primary" : "secondary"}
              size="sm"
              aria-pressed={scopeOrgId === chip.orgId}
              onClick={() => setScopeOrgId(chip.orgId)}
            >
              {chip.label}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Workspace membership board role filter"
        >
          <span className="text-2xs text-content-subtle">Role</span>
          {WORKSPACE_MEMBERSHIP_BOARD_ROLES.map((value) => (
            <Button
              key={value ?? "all"}
              variant={role === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
            >
              {workspaceMembershipBoardRoleFilterLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line">
        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading workspace membership board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load the membership board"
              description={errorMessage(error)}
              action={
                <Button variant="primary" size="sm" onClick={() => void refetch()}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : !data ? (
          <div className="p-4">
            <EmptyState
              title="Membership board unavailable"
              description="No workspace membership board could be resolved right now."
            />
          </div>
        ) : (
          <BoardContent
            board={data}
            scoped={scoped}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

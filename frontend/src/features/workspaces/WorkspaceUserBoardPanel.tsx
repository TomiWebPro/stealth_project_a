import { useState } from "react";
import { useOrganizations, useWorkspaceUsers } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  WORKSPACE_USER_BOARD_LIMITS,
  buildWorkspaceUserBoardOptions,
  hasWorkspaceUserBoardData,
  workspaceUserBoardEmptyDescription,
  workspaceUserBoardGeneratedAtLabel,
  workspaceUserBoardRoleBreakdown,
  workspaceUserBoardRows,
  workspaceUserBoardScopeChips,
  workspaceUserBoardSummary,
  type WorkspaceUserBoardBreakdownChip,
  type WorkspaceUserBoardRowModel,
} from "./workspaceUserBoardHelpers";
import type { WorkspaceUserBoard } from "../../lib/types";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceUserBoardBreakdownChip[];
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

function BoardRow({ row }: { readonly row: WorkspaceUserBoardRowModel }) {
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
          <p className="truncate text-sm font-medium text-content" title={row.email || row.userId}>
            {row.displayName}
          </p>
          <span className="font-mono text-xs text-content-muted" title={row.userId}>
            {row.email || row.userId}
          </span>
          {row.hasAvatar ? <Badge tone="info">avatar</Badge> : null}
        </div>
        <p className="mt-1 truncate text-2xs text-content-muted" title={row.countsLabel}>
          {row.countsLabel}
        </p>
        {row.membershipLabels.length > 0 ? (
          <div className="mt-1 flex flex-wrap gap-1">
            {row.membershipLabels.map((label, index) => (
              <Badge key={`${label}-${index}`} tone="neutral">
                {label}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.createdAt}>
        {row.relativeTime}
      </time>
    </li>
  );
}

function BoardContent({
  board,
  orgScoped,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceUserBoard;
  readonly orgScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const rows = workspaceUserBoardRows(board);
  const generatedAt = workspaceUserBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Role breakdown"
        chips={workspaceUserBoardRoleBreakdown(board)}
      />
      {!hasWorkspaceUserBoardData(board) ? (
        <EmptyState
          title="No accounts on the board"
          description={workspaceUserBoardEmptyDescription(orgScoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow key={row.id} row={row} />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Account rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_USER_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceUserBoardPanelProps {
  /** Optional initial organization scope; `undefined` shows all organizations. */
  readonly orgId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace user board (C647 backend / C649 mocks / C650 CI
 * follow-up), backed by the `useWorkspaceUsers` query hook so the same view works
 * in mock and live mode. The organization scope (from the authoritative
 * organization list) and page-size chips drive the query; rows reuse the canonical
 * single-user overview identity/counts/memberships and the zero-filled `by_role`
 * breakdown agrees with the workspace user stats view. Renders explicit loading,
 * error, missing-data, empty and populated states, and derives every display
 * value in `workspaceUserBoardHelpers`. Rows stay read-only because there is no
 * user-detail route; no new route is added.
 */
export function WorkspaceUserBoardPanel({
  orgId,
  title = "Workspace user board",
  description =
    "Accounts projected from the authoritative user store with overview counts, memberships and a zero-filled organization-role breakdown.",
}: WorkspaceUserBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [scopeOrgId, setScopeOrgId] = useState<string | undefined>(orgId);
  const organizations = useOrganizations().data ?? [];
  const scopeChips = workspaceUserBoardScopeChips(organizations);
  const { data, isPending, isError, error, refetch } = useWorkspaceUsers(
    buildWorkspaceUserBoardOptions(scopeOrgId, limit),
  );
  const rows = workspaceUserBoardRows(data);
  const summary = workspaceUserBoardSummary(rows, data?.total);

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
          aria-label="Workspace user board organization scope"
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
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace user board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the user board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="User board unavailable"
            description="No workspace user board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            orgScoped={Boolean(scopeOrgId)}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

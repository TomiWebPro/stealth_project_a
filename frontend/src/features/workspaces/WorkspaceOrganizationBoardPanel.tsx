import { useState } from "react";
import { useOrganizations, useWorkspaceOrganizations } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import type { WorkspaceOrganizationBoard } from "../../lib/types";
import {
  WORKSPACE_ORGANIZATION_BOARD_LIMITS,
  buildWorkspaceOrganizationBoardOptions,
  hasWorkspaceOrganizationBoardData,
  workspaceOrganizationBoardEmptyDescription,
  workspaceOrganizationBoardGeneratedAtLabel,
  workspaceOrganizationBoardRoleBreakdown,
  workspaceOrganizationBoardRows,
  workspaceOrganizationBoardScopeChips,
  workspaceOrganizationBoardSummary,
  type WorkspaceOrganizationBoardBreakdownChip,
  type WorkspaceOrganizationBoardRowModel,
} from "./workspaceOrganizationBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceOrganizationBoardBreakdownChip[];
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

function BoardRow({ row }: { readonly row: WorkspaceOrganizationBoardRowModel }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-overlay text-xs font-semibold text-content-muted"
      >
        {row.displayName.slice(0, 1).toUpperCase() || "?"}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.orgId}>
            {row.displayName}
          </p>
          {row.slugLabel !== "—" ? (
            <span className="font-mono text-xs text-content-muted">{row.slugLabel}</span>
          ) : null}
          <span className="font-mono text-xs text-content-subtle" title={row.orgId}>
            {row.shortIdLabel}
          </span>
        </div>
        <p className="mt-1 truncate text-2xs text-content-muted" title={row.countsLabel}>
          {row.countsLabel}
        </p>
        <div className="mt-1 flex flex-wrap gap-1">
          <Badge tone="neutral">{row.roleLabel}</Badge>
        </div>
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
  readonly board: WorkspaceOrganizationBoard;
  readonly orgScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const rows = workspaceOrganizationBoardRows(board);
  const generatedAt = workspaceOrganizationBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Role breakdown"
        chips={workspaceOrganizationBoardRoleBreakdown(board)}
      />
      {!hasWorkspaceOrganizationBoardData(board) ? (
        <EmptyState
          title="No organizations on the board"
          description={workspaceOrganizationBoardEmptyDescription(orgScoped)}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Organization rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_ORGANIZATION_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceOrganizationBoardPanelProps {
  /** Optional initial organization scope; `undefined` shows the workspace-wide breakdown. */
  readonly orgId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace organization board (C659 backend / C661 mocks / C662
 * CI follow-up), backed by the `useWorkspaceOrganizations` query hook so the same
 * view works in mock and live mode. The organization scope (from the authoritative
 * organization list) and page-size chips drive the query; rows reuse the canonical
 * single-organization overview identity/counts and the zero-filled `by_role`
 * breakdown agrees with the workspace org-stats view. Renders explicit loading,
 * error, missing-data, empty and populated states, and derives every display value
 * in `workspaceOrganizationBoardHelpers`. Rows stay read-only because there is no
 * organization-detail route; no new route is added.
 */
export function WorkspaceOrganizationBoardPanel({
  orgId,
  title = "Workspace organization board",
  description =
    "Organizations projected from the authoritative store with overview counts, role activity and a zero-filled organization-role breakdown.",
}: WorkspaceOrganizationBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [scopeOrgId, setScopeOrgId] = useState<string | undefined>(orgId);
  const organizations = useOrganizations().data ?? [];
  const scopeChips = workspaceOrganizationBoardScopeChips(organizations);
  const { data, isPending, isError, error, refetch } = useWorkspaceOrganizations(
    buildWorkspaceOrganizationBoardOptions(scopeOrgId, limit),
  );
  const rows = workspaceOrganizationBoardRows(data);
  const summary = workspaceOrganizationBoardSummary(rows, data?.total);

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
          aria-label="Workspace organization board organization scope"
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
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace organization board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the organization board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Organization board unavailable"
            description="No workspace organization board could be resolved right now."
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

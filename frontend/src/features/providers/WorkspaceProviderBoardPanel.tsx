import { useState } from "react";
import { useWorkspaceProviders } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ProviderLocation, ProviderStatus, WorkspaceProviderBoard } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceProviderBoardOptions,
  hasWorkspaceProviderBoardData,
  WORKSPACE_PROVIDER_BOARD_LIMITS,
  WORKSPACE_PROVIDER_BOARD_LOCATION_FILTERS,
  WORKSPACE_PROVIDER_BOARD_STATUS_FILTERS,
  workspaceProviderBoardEmptyDescription,
  workspaceProviderBoardGeneratedAtLabel,
  workspaceProviderBoardLocationBreakdown,
  workspaceProviderBoardLocationChipLabel,
  workspaceProviderBoardRows,
  workspaceProviderBoardStatusBreakdown,
  workspaceProviderBoardStatusChipLabel,
  workspaceProviderBoardSummary,
  type WorkspaceProviderBoardBreakdownChip,
  type WorkspaceProviderBoardRowModel,
} from "./workspaceProviderBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceProviderBoardBreakdownChip[];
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

function BoardRow({ row }: { readonly row: WorkspaceProviderBoardRowModel }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.providerId}>
            {row.name}
          </p>
          <span className="font-mono text-xs text-content-muted" title={row.providerId}>
            {row.providerId}
          </span>
          <Badge tone="info">{row.operationBadgeLabel}</Badge>
        </div>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.operationPreview}>
          {row.operationPreview}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
        <Badge tone={row.locationTone}>{row.locationLabel}</Badge>
      </div>
    </li>
  );
}

function BoardContent({
  board,
  location,
  status,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceProviderBoard;
  readonly location: ProviderLocation | undefined;
  readonly status: ProviderStatus | undefined;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const rows = workspaceProviderBoardRows(board);
  const generatedAt = workspaceProviderBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Status breakdown"
        chips={workspaceProviderBoardStatusBreakdown(board)}
      />
      <BreakdownStrip
        label="Location breakdown"
        chips={workspaceProviderBoardLocationBreakdown(board)}
      />
      {!hasWorkspaceProviderBoardData(board) ? (
        <EmptyState
          title="No providers on the board"
          description={workspaceProviderBoardEmptyDescription(Boolean(location), Boolean(status))}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Provider rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_PROVIDER_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceProviderBoardPanelProps {
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace provider board (C643 backend / C645 mocks / C646 CI
 * follow-up), backed by the `useWorkspaceProviders` query hook so the same view
 * works in mock and live mode. Location and page-size chips drive the query;
 * rows reuse the canonical single-provider overview identity and coverage counts,
 * with zero-filled whole-scope status/location breakdowns. Renders explicit
 * loading, error, missing-data, empty and populated states, and derives every
 * display value in `workspaceProviderBoardHelpers`. Rows stay read-only because
 * the static provider registry has no provider-detail route; no new route is
 * added.
 */
export function WorkspaceProviderBoardPanel({
  title = "Workspace provider board",
  description =
    "Providers projected from the authoritative registry with overview coverage counts and zero-filled status and location breakdowns.",
}: WorkspaceProviderBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [location, setLocation] = useState<ProviderLocation | undefined>(undefined);
  const [status, setStatus] = useState<ProviderStatus | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceProviders(
    buildWorkspaceProviderBoardOptions(location, status, limit),
  );
  const rows = workspaceProviderBoardRows(data);
  const summary = workspaceProviderBoardSummary(rows, data?.total);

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
          aria-label="Workspace provider board location filter"
        >
          <span className="text-2xs text-content-subtle">Location</span>
          {WORKSPACE_PROVIDER_BOARD_LOCATION_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={location === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={location === value}
              onClick={() => setLocation(value)}
            >
              {workspaceProviderBoardLocationChipLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Workspace provider board status filter"
        >
          <span className="text-2xs text-content-subtle">Status</span>
          {WORKSPACE_PROVIDER_BOARD_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {workspaceProviderBoardStatusChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace provider board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the provider board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Provider board unavailable"
            description="No workspace provider board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            location={location}
            status={status}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

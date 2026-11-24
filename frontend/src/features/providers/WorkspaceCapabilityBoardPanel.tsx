import { useState } from "react";
import { useWorkspaceCapabilities } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ProviderLocation, ProviderStatus } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceCapabilityBoardOptions,
  hasWorkspaceCapabilityBoardData,
  WORKSPACE_CAPABILITY_BOARD_LIMITS,
  WORKSPACE_CAPABILITY_BOARD_LOCATION_FILTERS,
  WORKSPACE_CAPABILITY_BOARD_STATUS_FILTERS,
  workspaceCapabilityBoardEmptyDescription,
  workspaceCapabilityBoardGeneratedAtLabel,
  workspaceCapabilityBoardLocationBreakdown,
  workspaceCapabilityBoardLocationChipLabel,
  workspaceCapabilityBoardRows,
  workspaceCapabilityBoardStatusBreakdown,
  workspaceCapabilityBoardStatusChipLabel,
  workspaceCapabilityBoardSummary,
  type WorkspaceCapabilityBoardBreakdownChip,
  type WorkspaceCapabilityBoardRowModel,
} from "./workspaceCapabilityBoardHelpers";
import type { WorkspaceCapabilityBoard } from "../../lib/workspaceCapabilities";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceCapabilityBoardBreakdownChip[];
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

function BoardRow({ row }: { readonly row: WorkspaceCapabilityBoardRowModel }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.operationId}>
            {row.title}
          </p>
          <span className="font-mono text-xs text-content-muted" title={row.operationId}>
            {row.operationId}
          </span>
          <Badge tone={row.catalogTone}>{row.catalogBadge}</Badge>
        </div>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.providerPreview}>
          {`${row.version} · ${row.providerPreview}`}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
      </div>
      <Badge tone="info">{row.providerBadge}</Badge>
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
  readonly board: WorkspaceCapabilityBoard;
  readonly location: ProviderLocation | undefined;
  readonly status: ProviderStatus | undefined;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const rows = workspaceCapabilityBoardRows(board);
  const generatedAt = workspaceCapabilityBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Health breakdown"
        chips={workspaceCapabilityBoardStatusBreakdown(board)}
      />
      <BreakdownStrip
        label="Location breakdown"
        chips={workspaceCapabilityBoardLocationBreakdown(board)}
      />
      {!hasWorkspaceCapabilityBoardData(board) ? (
        <EmptyState
          title="No capabilities on the board"
          description={workspaceCapabilityBoardEmptyDescription(Boolean(location), Boolean(status))}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Capability rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_CAPABILITY_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceCapabilityBoardPanelProps {
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace capability board (C653 backend / C654 mocks follow-up),
 * backed by the `useWorkspaceCapabilities` query hook so the same view works in
 * mock and live mode. Location/status chips drive the query (they narrow the
 * zero-filled breakdowns only, as the endpoint contract specifies) alongside a
 * page-size chip group; rows reuse the canonical single-capability humanizer and
 * overview counts. Renders explicit loading, error, missing-data, empty and
 * populated states, and derives every display value in
 * `workspaceCapabilityBoardHelpers`. Rows stay read-only because capabilities
 * are inspected in the existing `CapabilityOverviewPanel`; no new route is added.
 */
export function WorkspaceCapabilityBoardPanel({
  title = "Workspace capability board",
  description =
    "Capabilities projected from the authoritative catalog/provider union with overview coverage counts and zero-filled status and location breakdowns.",
}: WorkspaceCapabilityBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [location, setLocation] = useState<ProviderLocation | undefined>(undefined);
  const [status, setStatus] = useState<ProviderStatus | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceCapabilities(
    buildWorkspaceCapabilityBoardOptions(location, status, limit),
  );
  const rows = workspaceCapabilityBoardRows(data);
  const summary = workspaceCapabilityBoardSummary(rows, data?.total);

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
          aria-label="Workspace capability board location filter"
        >
          <span className="text-2xs text-content-subtle">Location</span>
          {WORKSPACE_CAPABILITY_BOARD_LOCATION_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={location === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={location === value}
              onClick={() => setLocation(value)}
            >
              {workspaceCapabilityBoardLocationChipLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Workspace capability board status filter"
        >
          <span className="text-2xs text-content-subtle">Status</span>
          {WORKSPACE_CAPABILITY_BOARD_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {workspaceCapabilityBoardStatusChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace capability board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the capability board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Capability board unavailable"
            description="No workspace capability board could be resolved right now."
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

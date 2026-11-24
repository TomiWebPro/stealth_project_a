import { useState } from "react";
import { useWorkspaceRetries } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { JobStatus, WorkspaceRetryBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceRetryBoardOptions,
  hasWorkspaceRetryBoardData,
  WORKSPACE_RETRY_BOARD_LIMITS,
  WORKSPACE_RETRY_BOARD_STATUS_FILTERS,
  workspaceRetryBoardEmptyDescription,
  workspaceRetryBoardGeneratedAtLabel,
  workspaceRetryBoardRows,
  workspaceRetryBoardStatusBreakdown,
  workspaceRetryBoardStatusChipLabel,
  workspaceRetryBoardSummary,
  type WorkspaceRetryBoardBreakdownChip,
  type WorkspaceRetryBoardRowModel,
} from "./workspaceRetryBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceRetryBoardBreakdownChip[];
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

function BoardRow({
  row,
  onOpen,
}: {
  readonly row: WorkspaceRetryBoardRowModel;
  readonly onOpen: (row: WorkspaceRetryBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.operationId}>
            {row.operationLabel}
          </p>
          <span className="text-xs text-content-muted">{row.attemptLabel}</span>
          <Badge tone="accent">{row.retriesLabel}</Badge>
        </div>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <div className="mt-1 flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => onOpen(row)}>
            Open
          </Button>
        </div>
      </div>
    </li>
  );
}

function BoardContent({
  board,
  projectScoped,
  status,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceRetryBoard;
  readonly projectScoped: boolean;
  readonly status: JobStatus | undefined;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const navigate = useUiStore((s) => s.navigate);
  const rows = workspaceRetryBoardRows(board);
  const generatedAt = workspaceRetryBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip label="Status breakdown" chips={workspaceRetryBoardStatusBreakdown(board)} />
      {!hasWorkspaceRetryBoardData(board) ? (
        <EmptyState
          title="No retried jobs on the board"
          description={workspaceRetryBoardEmptyDescription(Boolean(status), projectScoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow
                key={row.id}
                row={row}
                onOpen={(target) => navigate("projects", { projectId: target.projectId })}
              />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Retry rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_RETRY_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceRetryBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace retry board (C631 backend / C632 mocks / C633 CI
 * follow-up), backed by the `useWorkspaceRetries` query hook so the same view
 * works in mock and live mode. Status and page-size chips drive the query; rows
 * reuse the canonical single-retry overview identity, lifecycle counts and a
 * zero-filled whole-scope status breakdown. Renders explicit loading, error,
 * missing-data, empty and populated states, and derives every display value in
 * `workspaceRetryBoardHelpers`. Rows deep-link to the existing project-detail
 * route; no new route is added.
 */
export function WorkspaceRetryBoardPanel({
  projectId,
  title = "Workspace retry board",
  description =
    "Newest-first retried jobs with authoritative overview counts and a zero-filled status breakdown.",
}: WorkspaceRetryBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [status, setStatus] = useState<JobStatus | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceRetries(
    buildWorkspaceRetryBoardOptions(status, projectId, limit),
  );
  const rows = workspaceRetryBoardRows(data);
  const summary = workspaceRetryBoardSummary(rows, data?.total);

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
          aria-label="Workspace retry board status filter"
        >
          <span className="text-2xs text-content-subtle">Status</span>
          {WORKSPACE_RETRY_BOARD_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {workspaceRetryBoardStatusChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace retry board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the retry board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Retry board unavailable"
            description="No workspace retry board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            projectScoped={Boolean(projectId)}
            status={status}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

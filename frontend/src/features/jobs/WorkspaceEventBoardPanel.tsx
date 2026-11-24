import { useState } from "react";
import { useWorkspaceEvents } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { JobEventType, WorkspaceEventBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceEventBoardOptions,
  hasWorkspaceEventBoardData,
  WORKSPACE_EVENT_BOARD_LIMITS,
  WORKSPACE_EVENT_BOARD_TYPE_FILTERS,
  workspaceEventBoardEmptyDescription,
  workspaceEventBoardGeneratedAtLabel,
  workspaceEventBoardRows,
  workspaceEventBoardSummary,
  workspaceEventBoardTypeBreakdown,
  workspaceEventBoardTypeChipLabel,
  type WorkspaceEventBoardBreakdownChip,
  type WorkspaceEventBoardRowModel,
} from "./workspaceEventBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceEventBoardBreakdownChip[];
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
  readonly row: WorkspaceEventBoardRowModel;
  readonly onOpen: (row: WorkspaceEventBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.tone}>{row.typeLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm text-content" title={row.operationLabel}>
            {row.operationLabel}
          </span>
          <span className="text-2xs text-content-subtle" title={row.jobId}>
            {row.jobLabel} · #{row.seq}
          </span>
          {row.statusLabel ? <Badge tone={row.statusTone ?? "neutral"}>{row.statusLabel}</Badge> : null}
          {row.progressPercent !== null ? (
            <span className="text-2xs text-content-subtle">{row.progressPercent}%</span>
          ) : null}
        </div>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
        </p>
        {row.message ? (
          <p className="mt-1 truncate text-2xs text-content-subtle" title={row.message}>
            {row.message}
          </p>
        ) : null}
        <p className="mt-1 truncate text-2xs text-content-subtle" title={row.countsLabel}>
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
  type,
  projectScoped,
  limit,
  onLimitChange,
  onOpen,
}: {
  readonly board: WorkspaceEventBoard;
  readonly type: JobEventType | undefined;
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
  readonly onOpen: (row: WorkspaceEventBoardRowModel) => void;
}) {
  const rows = workspaceEventBoardRows(board);
  const generatedAt = workspaceEventBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Event-type breakdown"
        chips={workspaceEventBoardTypeBreakdown(board)}
      />
      {!hasWorkspaceEventBoardData(board) ? (
        <EmptyState
          title="No events on the board"
          description={workspaceEventBoardEmptyDescription(Boolean(type), projectScoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow key={row.id} row={row} onOpen={onOpen} />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Event rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_EVENT_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceEventBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace event board (C611 backend / C613 mocks / C614 CI
 * follow-up), backed by the `useWorkspaceEvents` query hook so the same view
 * works in mock and live mode. Type and page-size chips drive the query; rows
 * show canonical single-event overview identity, whole-job counts and a
 * zero-filled event-type breakdown. Renders explicit loading, error,
 * missing-data, empty and populated states, and derives every display value in
 * `workspaceEventBoardHelpers`. Rows deep-link to the owning project detail;
 * no new route is added.
 */
export function WorkspaceEventBoardPanel({
  projectId,
  title = "Workspace event board",
  description = "Newest-first job events with authoritative whole-job counts and a zero-filled event-type breakdown.",
}: WorkspaceEventBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [type, setType] = useState<JobEventType | undefined>(undefined);
  const navigate = useUiStore((s) => s.navigate);
  const { data, isPending, isError, error, refetch } = useWorkspaceEvents(
    buildWorkspaceEventBoardOptions(type, projectId, limit),
  );
  const rows = workspaceEventBoardRows(data);
  const summary = workspaceEventBoardSummary(rows, data?.total);

  const openProject = (row: WorkspaceEventBoardRowModel) => {
    navigate("projects", { projectId: row.projectId });
  };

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
          aria-label="Workspace event board type filter"
        >
          <span className="text-2xs text-content-subtle">Type</span>
          {WORKSPACE_EVENT_BOARD_TYPE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={type === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={type === value}
              onClick={() => setType(value)}
            >
              {workspaceEventBoardTypeChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace event board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the event board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Event board unavailable"
            description="No workspace event board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            type={type}
            projectScoped={Boolean(projectId)}
            limit={limit}
            onLimitChange={setLimit}
            onOpen={openProject}
          />
        )}
      </div>
    </Card>
  );
}

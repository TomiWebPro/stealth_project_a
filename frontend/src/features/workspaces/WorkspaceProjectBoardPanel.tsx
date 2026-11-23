import { useState } from "react";
import { useWorkspaceProjectBoard } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ProjectLifecycle, WorkspaceProjectBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceProjectBoardOptions,
  hasWorkspaceProjectBoardData,
  WORKSPACE_PROJECT_BOARD_LIMITS,
  WORKSPACE_PROJECT_BOARD_STATUS_FILTERS,
  workspaceProjectBoardEmptyDescription,
  workspaceProjectBoardGeneratedAtLabel,
  workspaceProjectBoardLifecycleBreakdown,
  workspaceProjectBoardRows,
  workspaceProjectBoardStatusChipLabel,
  workspaceProjectBoardSummary,
  type WorkspaceProjectBoardRowModel,
} from "./workspaceProjectBoardHelpers";

function LifecycleStrip({ board }: { readonly board: WorkspaceProjectBoard }) {
  const breakdown = workspaceProjectBoardLifecycleBreakdown(board);
  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Workspace project lifecycle breakdown"
    >
      <span className="text-2xs text-content-subtle">Scope</span>
      {breakdown.map((chip) => (
        <Badge key={chip.key} tone={chip.tone}>
          {`${chip.label}: ${chip.count}`}
        </Badge>
      ))}
      <span className="text-2xs text-content-subtle">{board.total} total</span>
    </div>
  );
}

function BoardRow({
  row,
  onOpen,
}: {
  readonly row: WorkspaceProjectBoardRowModel;
  readonly onOpen: (projectId: string) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.name}>
            {row.name}
          </p>
          <Badge tone={row.lifecycleTone}>{row.lifecycleLabel}</Badge>
          <Badge tone={row.readiness.tone}>{row.readiness.label}</Badge>
        </div>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.countsLabel}>
          {row.countsLabel}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.readiness.issuesLabel}>
          {row.detailLabel} · {row.readiness.issuesLabel}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <div className="mt-1 flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => onOpen(row.projectId)}>
            Open
          </Button>
        </div>
      </div>
    </li>
  );
}

function BoardContent({
  board,
  limit,
  status,
  onLimitChange,
}: {
  readonly board: WorkspaceProjectBoard;
  readonly limit: number;
  readonly status: ProjectLifecycle | undefined;
  readonly onLimitChange: (value: number) => void;
}) {
  const navigate = useUiStore((s) => s.navigate);
  const rows = workspaceProjectBoardRows(board);
  const generatedAt = workspaceProjectBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <LifecycleStrip board={board} />
      {!hasWorkspaceProjectBoardData(board) ? (
        <EmptyState
          title="No projects on the board"
          description={workspaceProjectBoardEmptyDescription(Boolean(status))}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow
                key={row.id}
                row={row}
                onOpen={(projectId) => navigate("projects", { projectId })}
              />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Project rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_PROJECT_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceProjectBoardPanelProps {
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace project board (C585 backend / C587 mocks / C588 CI
 * follow-up), backed by the `useWorkspaceProjectBoard` query hook so the same
 * view works in mock and live mode. Lifecycle and page-size chips drive the
 * query; rows show cross-domain counts, lifecycle and readiness from the
 * canonical project-overview/workspace-health derivations. Renders explicit
 * loading, error, missing-data, empty and populated states, and derives every
 * display value in `workspaceProjectBoardHelpers`. Rows deep-link to the
 * existing project-detail route; no new route is added.
 */
export function WorkspaceProjectBoardPanel({
  title = "Workspace project board",
  description = "Newest-first projects with authoritative cross-domain counts and readiness signals.",
}: WorkspaceProjectBoardPanelProps) {
  const [limit, setLimit] = useState(25);
  const [status, setStatus] = useState<ProjectLifecycle | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceProjectBoard(
    buildWorkspaceProjectBoardOptions(status, limit),
  );
  const rows = workspaceProjectBoardRows(data);
  const summary = workspaceProjectBoardSummary(rows, data?.total);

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
          aria-label="Workspace project lifecycle filter"
        >
          <span className="text-2xs text-content-subtle">Lifecycle</span>
          {WORKSPACE_PROJECT_BOARD_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {workspaceProjectBoardStatusChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace project board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the project board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Project board unavailable"
            description="No workspace project board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            limit={limit}
            status={status}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

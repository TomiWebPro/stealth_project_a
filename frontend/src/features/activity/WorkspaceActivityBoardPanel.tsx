import { useState } from "react";
import { useWorkspaceActivity } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ActivityKind, WorkspaceActivityBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceActivityBoardOptions,
  hasWorkspaceActivityBoardData,
  WORKSPACE_ACTIVITY_BOARD_KIND_FILTERS,
  WORKSPACE_ACTIVITY_BOARD_LIMITS,
  workspaceActivityBoardEmptyDescription,
  workspaceActivityBoardGeneratedAtLabel,
  workspaceActivityBoardKindBreakdown,
  workspaceActivityBoardRows,
  workspaceActivityBoardSummary,
  type WorkspaceActivityBoardBreakdownChip,
  type WorkspaceActivityBoardRowModel,
} from "./workspaceActivityBoardHelpers";

function BreakdownStrip({
  chips,
}: {
  readonly chips: readonly WorkspaceActivityBoardBreakdownChip[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Activity-kind breakdown">
      <span className="text-2xs text-content-subtle">By kind</span>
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
  readonly row: WorkspaceActivityBoardRowModel;
  readonly onOpen: (row: WorkspaceActivityBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm text-content" title={row.label}>
            {row.label}
          </span>
          <Badge tone={row.tone}>{row.kindLabel}</Badge>
        </div>
        {row.detail ? (
          <p className="mt-0.5 truncate text-xs text-content-muted" title={row.detail}>
            {row.detail}
          </p>
        ) : null}
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.projectName}>
          {row.projectName}
        </p>
        <p className="mt-1 truncate text-2xs text-content-subtle" title={row.actorLabel}>
          {row.actorLabel}
        </p>
        <p className="mt-1 truncate text-2xs text-content-subtle">{row.countsLabel}</p>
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
  kind,
  projectScoped,
  limit,
  onLimitChange,
  onOpen,
}: {
  readonly board: WorkspaceActivityBoard;
  readonly kind: ActivityKind | "all";
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
  readonly onOpen: (row: WorkspaceActivityBoardRowModel) => void;
}) {
  const rows = workspaceActivityBoardRows(board);
  const generatedAt = workspaceActivityBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip chips={workspaceActivityBoardKindBreakdown(board)} />
      {!hasWorkspaceActivityBoardData(board) ? (
        <EmptyState
          title="No activity on the board"
          description={workspaceActivityBoardEmptyDescription(kind, projectScoped)}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Activity rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_ACTIVITY_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceActivityBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace activity board (C622 backend / C624 mocks / C625 CI
 * follow-up), backed by the `useWorkspaceActivity` query hook so the same view
 * works in mock and live mode. Kind and page-size chips drive the query; rows
 * show canonical single-event overview identity, whole-project counts and a
 * zero-filled activity-kind breakdown. Renders explicit loading, error,
 * missing-data, empty and populated states, and derives every display value in
 * `workspaceActivityBoardHelpers`. Rows deep-link to the owning project detail;
 * no new route is added.
 */
export function WorkspaceActivityBoardPanel({
  projectId,
  title = "Workspace activity board",
  description = "Newest-first activity events with authoritative overview counts and a zero-filled asset/publish/job/comment breakdown.",
}: WorkspaceActivityBoardPanelProps) {
  const [kind, setKind] = useState<ActivityKind | "all">("all");
  const [limit, setLimit] = useState(20);
  const navigate = useUiStore((s) => s.navigate);
  const { data, isPending, isError, error, refetch } = useWorkspaceActivity(
    buildWorkspaceActivityBoardOptions(kind, projectId, limit),
  );
  const rows = workspaceActivityBoardRows(data);
  const summary = workspaceActivityBoardSummary(rows, data?.total);

  const openProject = (row: WorkspaceActivityBoardRowModel) => {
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
          aria-label="Workspace activity board kind filter"
        >
          <span className="text-2xs text-content-subtle">Kind</span>
          {WORKSPACE_ACTIVITY_BOARD_KIND_FILTERS.map((filter) => (
            <Button
              key={filter.value}
              variant={kind === filter.value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={kind === filter.value}
              onClick={() => setKind(filter.value)}
            >
              {filter.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace activity board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the activity board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Activity board unavailable"
            description="No workspace activity board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            kind={kind}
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

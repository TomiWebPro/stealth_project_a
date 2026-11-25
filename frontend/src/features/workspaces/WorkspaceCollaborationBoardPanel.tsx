import { useState } from "react";
import { useWorkspaceCollaboration } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { CollaborationSignal, WorkspaceCollaborationBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { collaborationSignalChipLabel } from "./collaborationFeedHelpers";
import type { CollaborationStateRow } from "./collaborationStatsHelpers";
import {
  buildWorkspaceCollaborationBoardOptions,
  hasWorkspaceCollaborationBoardData,
  WORKSPACE_COLLABORATION_BOARD_LIMITS,
  WORKSPACE_COLLABORATION_BOARD_SIGNAL_FILTERS,
  workspaceCollaborationBoardEmptyDescription,
  workspaceCollaborationBoardGeneratedAtLabel,
  workspaceCollaborationBoardRows,
  workspaceCollaborationBoardStateBreakdown,
  workspaceCollaborationBoardSummary,
  type WorkspaceCollaborationBoardRowModel,
} from "./workspaceCollaborationBoardHelpers";

function BreakdownStrip({ chips }: { readonly chips: readonly CollaborationStateRow[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Presence-state breakdown">
      <span className="text-2xs text-content-subtle">By state</span>
      {chips.map((chip) => (
        <span key={chip.state} title={`${chip.percent}% of presence`}>
          <Badge tone={chip.tone}>{`${chip.label}: ${chip.count}`}</Badge>
        </span>
      ))}
    </div>
  );
}

function BoardRow({
  row,
  onOpen,
}: {
  readonly row: WorkspaceCollaborationBoardRowModel;
  readonly onOpen: (row: WorkspaceCollaborationBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.signalTone}>{row.signalLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm text-content" title={row.projectName}>
            {row.projectName}
          </span>
          {row.hasState ? <Badge tone={row.stateTone}>{row.stateLabel}</Badge> : null}
          <span className="truncate text-2xs text-content-subtle" title={row.actorLabel}>
            {row.actorLabel}
          </span>
        </div>
        {row.hasDetail ? (
          <p className="mt-0.5 truncate text-xs text-content-muted" title={row.detail}>
            {row.detail}
          </p>
        ) : null}
        <p className="mt-0.5 truncate text-2xs text-content-subtle">{row.countsLabel}</p>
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
  signal,
  projectScoped,
  limit,
  onLimitChange,
  onOpen,
}: {
  readonly board: WorkspaceCollaborationBoard;
  readonly signal: CollaborationSignal | undefined;
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
  readonly onOpen: (row: WorkspaceCollaborationBoardRowModel) => void;
}) {
  const rows = workspaceCollaborationBoardRows(board);
  const generatedAt = workspaceCollaborationBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip chips={workspaceCollaborationBoardStateBreakdown(board)} />
      {!hasWorkspaceCollaborationBoardData(board) ? (
        <EmptyState
          title="No signals on the board"
          description={workspaceCollaborationBoardEmptyDescription(Boolean(signal), projectScoped)}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Collaboration rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_COLLABORATION_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceCollaborationBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace collaboration board (C680 backend / C681 mocks /
 * C682 CI follow-up), backed by the `useWorkspaceCollaboration` query hook so
 * the same view works in mock and live mode. Signal and page-size chips drive
 * the query; rows show canonical single-signal overview counts, project context
 * and a zero-filled presence-state breakdown. Renders explicit loading, error,
 * missing-data, empty and populated states, and derives every display value in
 * `workspaceCollaborationBoardHelpers`. Rows deep-link to the owning project
 * detail; no new route is added.
 */
export function WorkspaceCollaborationBoardPanel({
  projectId,
  title = "Workspace collaboration board",
  description = "Newest-first presence and comment signals with authoritative overview counts and a zero-filled online/away/offline breakdown.",
}: WorkspaceCollaborationBoardPanelProps) {
  const [signal, setSignal] = useState<CollaborationSignal | undefined>(undefined);
  const [limit, setLimit] = useState(20);
  const navigate = useUiStore((s) => s.navigate);
  const { data, isPending, isError, error, refetch } = useWorkspaceCollaboration(
    buildWorkspaceCollaborationBoardOptions(signal, projectId, limit),
  );
  const rows = workspaceCollaborationBoardRows(data);
  const summary = workspaceCollaborationBoardSummary(rows, data?.total);

  const openProject = (row: WorkspaceCollaborationBoardRowModel) => {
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
          aria-label="Workspace collaboration board signal filter"
        >
          <span className="text-2xs text-content-subtle">Signal</span>
          {WORKSPACE_COLLABORATION_BOARD_SIGNAL_FILTERS.map((filter) => (
            <Button
              key={collaborationSignalChipLabel(filter)}
              variant={signal === filter ? "primary" : "secondary"}
              size="sm"
              aria-pressed={signal === filter}
              onClick={() => setSignal(filter)}
            >
              {collaborationSignalChipLabel(filter)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace collaboration board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the collaboration board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Collaboration board unavailable"
            description="No workspace collaboration board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            signal={signal}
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

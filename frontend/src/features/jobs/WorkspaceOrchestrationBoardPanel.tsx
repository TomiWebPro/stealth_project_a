import { useState } from "react";
import { useWorkspaceOrchestration } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { OrchestrationFeedKind, WorkspaceOrchestrationBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import type { OrchestrationStageRow } from "./orchestrationStatsHelpers";
import {
  buildWorkspaceOrchestrationBoardOptions,
  hasWorkspaceOrchestrationBoardData,
  WORKSPACE_ORCHESTRATION_BOARD_DEFAULT_LIMIT,
  WORKSPACE_ORCHESTRATION_BOARD_KIND_FILTERS,
  WORKSPACE_ORCHESTRATION_BOARD_LIMITS,
  workspaceOrchestrationBoardEmptyDescription,
  workspaceOrchestrationBoardGeneratedAtLabel,
  workspaceOrchestrationBoardKindChipLabel,
  workspaceOrchestrationBoardRows,
  workspaceOrchestrationBoardStageBreakdown,
  workspaceOrchestrationBoardSummary,
  type WorkspaceOrchestrationBoardRowModel,
} from "./workspaceOrchestrationBoardHelpers";

function StageBreakdownStrip({ chips }: { readonly chips: readonly OrchestrationStageRow[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Board entries by stage">
      <span className="text-2xs text-content-subtle">By stage</span>
      {chips.map((chip) => (
        <span key={chip.stage} title={`${chip.percent}% of scoped runs`}>
          <Badge tone={chip.tone}>{`${chip.label}: ${chip.count}`}</Badge>
        </span>
      ))}
    </div>
  );
}

function BoardRow({ row, onOpen }: { readonly row: WorkspaceOrchestrationBoardRowModel; readonly onOpen: (row: WorkspaceOrchestrationBoardRowModel) => void }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="flex shrink-0 flex-col items-start gap-1">
        <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
        {row.stageTone ? <Badge tone={row.stageTone}>{row.stageLabel}</Badge> : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.detailLabel}>
          {row.detailLabel} <span className="font-mono text-xs text-content-muted">({row.shortId})</span>
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · {row.boardCountsLabel}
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
  kind,
  projectScoped,
  limit,
  onLimitChange,
  onOpen,
}: {
  readonly board: WorkspaceOrchestrationBoard;
  readonly kind: OrchestrationFeedKind | undefined;
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
  readonly onOpen: (row: WorkspaceOrchestrationBoardRowModel) => void;
}) {
  const rows = workspaceOrchestrationBoardRows(board);
  const generatedAt = workspaceOrchestrationBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <div className="px-4 pt-3">
        <StageBreakdownStrip chips={workspaceOrchestrationBoardStageBreakdown(board)} />
      </div>
      {!hasWorkspaceOrchestrationBoardData(board) ? (
        <div className="p-4">
          <EmptyState
            title="Nothing on the board yet"
            description={workspaceOrchestrationBoardEmptyDescription(kind, projectScoped)}
          />
        </div>
      ) : (
        <>
          <ol className="divide-y divide-line border-y border-line">
            {rows.map((row) => (
              <BoardRow key={row.entryId} row={row} onOpen={onOpen} />
            ))}
          </ol>
          {generatedAt ? (
            <p className="px-4 text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2 px-4 pb-4" role="group" aria-label="Orchestration board rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_ORCHESTRATION_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceOrchestrationBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace orchestration board (C686 backend / C688 mocks
 * follow-up), backed by the `useWorkspaceOrchestration` query hook so the same
 * view works in mock and live mode. Kind and page-size chips drive the query;
 * rows carry canonical single-entry overview counts, joined project context and
 * a zero-filled per-stage breakdown. Renders explicit loading, error,
 * missing-data, empty and populated states, and derives every display value in
 * `workspaceOrchestrationBoardHelpers`. Rows reuse the feed's deep links (the
 * existing project-detail route); no new route is added.
 */
export function WorkspaceOrchestrationBoardPanel({
  projectId,
  title = "Workspace orchestration board",
  description = "Newest-first plans and runs with authoritative overview counts and a zero-filled per-stage breakdown.",
}: WorkspaceOrchestrationBoardPanelProps) {
  const [kind, setKind] = useState<OrchestrationFeedKind | undefined>(undefined);
  const [limit, setLimit] = useState(WORKSPACE_ORCHESTRATION_BOARD_DEFAULT_LIMIT);
  const navigate = useUiStore((s) => s.navigate);
  const { data, isPending, isError, error, refetch } = useWorkspaceOrchestration(
    buildWorkspaceOrchestrationBoardOptions(kind, projectId, limit),
  );
  const rows = workspaceOrchestrationBoardRows(data);
  const summary = workspaceOrchestrationBoardSummary(rows, data?.total);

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
          aria-label="Filter workspace orchestration board by kind"
        >
          <span className="text-2xs text-content-subtle">Kind</span>
          {WORKSPACE_ORCHESTRATION_BOARD_KIND_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={kind === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
            >
              {workspaceOrchestrationBoardKindChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line">
        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading workspace orchestration board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load the orchestration board"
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
              title="Orchestration board unavailable"
              description="No workspace orchestration board could be resolved right now."
            />
          </div>
        ) : (
          <BoardContent
            board={data}
            kind={kind}
            projectScoped={Boolean(projectId)}
            limit={limit}
            onLimitChange={setLimit}
            onOpen={(row) => navigate("projects", { projectId: row.projectId })}
          />
        )}
      </div>
    </Card>
  );
}

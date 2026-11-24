import { useState } from "react";
import { useWorkspacePipelines } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspacePipelineBoard } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import type { PipelineKindRow, PipelineProjectRow } from "./pipelineStatsHelpers";
import {
  buildWorkspacePipelineBoardOptions,
  hasWorkspacePipelineBoardData,
  WORKSPACE_PIPELINE_BOARD_LIMITS,
  workspacePipelineBoardEmptyDescription,
  workspacePipelineBoardGeneratedAtLabel,
  workspacePipelineBoardKindRows,
  workspacePipelineBoardProjectRows,
  workspacePipelineBoardRows,
  workspacePipelineBoardSummary,
  type WorkspacePipelineBoardRowModel,
} from "./workspacePipelineBoardHelpers";

function BreakdownStrip<T extends { readonly key: string; readonly label: string }>({
  label,
  rows,
  describe,
}: {
  readonly label: string;
  readonly rows: readonly T[];
  readonly describe: (row: T) => string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-2xs text-content-subtle">{label}</span>
      {rows.map((row) => (
        <Badge key={row.key} tone="neutral">
          {describe(row)}
        </Badge>
      ))}
    </div>
  );
}

function kindChip(row: PipelineKindRow): string {
  return `${row.label}: ${row.chains} (${row.percent}%)`;
}

function projectChip(row: PipelineProjectRow): string {
  return `${row.label}: ${row.chains} (${row.percent}%)`;
}

function BoardRow({ row }: { readonly row: WorkspacePipelineBoardRowModel }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
          <span className="font-mono text-xs text-content-muted" title={row.id}>
            {row.chainIdLabel}
          </span>
          <span className="text-xs text-content-muted">{row.createdLabel}</span>
        </div>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
          <span className="ml-1 font-mono text-2xs text-content-subtle" title={row.projectId}>
            {row.projectIdLabel}
          </span>
        </p>
        <p className="mt-0.5 text-xs text-content-muted">{row.countsLabel}</p>
        <p className="truncate text-2xs text-content-subtle" title={row.createdByLabel}>
          Created by {row.createdByLabel}
        </p>
      </div>
    </li>
  );
}

function BoardContent({
  board,
  projectScoped,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspacePipelineBoard;
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const rows = workspacePipelineBoardRows(board);
  const generatedAt = workspacePipelineBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="By kind"
        rows={workspacePipelineBoardKindRows(board).map((entry) => ({
          ...entry,
          key: `kind:${entry.kind}`,
        }))}
        describe={kindChip}
      />
      <BreakdownStrip
        label="By project"
        rows={workspacePipelineBoardProjectRows(board).map((entry) => ({
          ...entry,
          key: `project:${entry.projectId}`,
        }))}
        describe={projectChip}
      />
      {!hasWorkspacePipelineBoardData(board) ? (
        <EmptyState
          title="No chains on the board"
          description={workspacePipelineBoardEmptyDescription(projectScoped)}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Chain rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_PIPELINE_BOARD_LIMITS.map((value) => (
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

export interface WorkspacePipelineBoardPanelProps {
  /** When present, scopes rows, total and both breakdowns to this project. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace pipeline board (C667 backend / C669 mocks / C670 CI
 * follow-up), backed by the `useWorkspacePipelines` query hook so the same view
 * works in mock and live mode. The optional `projectId` scopes the whole board
 * and page-size chips drive the query; rows reuse the canonical single-chain
 * overview identity/counts and the zero-filled kind/project breakdowns agree
 * with `/pipelines/stats`. Renders explicit loading, error, missing-data, empty
 * and populated states, and derives every display value in
 * `workspacePipelineBoardHelpers`. Rows stay read-only (the existing chain
 * overview panel owns chain inspection); no new route is added.
 */
export function WorkspacePipelineBoardPanel({
  projectId,
  title = "Workspace pipeline board",
  description =
    "Training, shot and splat chains with authoritative overview counts and zero-filled breakdowns.",
}: WorkspacePipelineBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const { data, isPending, isError, error, refetch } = useWorkspacePipelines(
    buildWorkspacePipelineBoardOptions(projectId, limit),
  );
  const rows = workspacePipelineBoardRows(data);
  const summary = workspacePipelineBoardSummary(rows, data?.total);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={rows.length === 0 ? description : summary} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace pipeline board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the pipeline board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Pipeline board unavailable"
            description="No workspace pipeline board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            projectScoped={Boolean(projectId)}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

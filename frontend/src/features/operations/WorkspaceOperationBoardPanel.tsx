import { useState } from "react";
import { useWorkspaceOperations } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceOperationBoard } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceOperationBoardOptions,
  hasWorkspaceOperationBoardData,
  WORKSPACE_OPERATION_BOARD_LIMITS,
  WORKSPACE_OPERATION_BOARD_STREAMING_FILTERS,
  workspaceOperationBoardEmptyDescription,
  workspaceOperationBoardGeneratedAtLabel,
  workspaceOperationBoardRows,
  workspaceOperationBoardStreamingChipLabel,
  workspaceOperationBoardSummary,
  workspaceOperationBoardTypeBreakdown,
  type WorkspaceOperationBoardRowModel,
  type WorkspaceOperationBoardTypeChip,
} from "./workspaceOperationBoardHelpers";

const inputClass =
  "w-full rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-content placeholder:text-content-subtle";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceOperationBoardTypeChip[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-2xs text-content-subtle">{label}</span>
      {chips.map((chip) => (
        <Badge key={chip.key} tone={chip.tone}>
          {`${chip.label}: ${chip.count} (${chip.percent}%)`}
        </Badge>
      ))}
    </div>
  );
}

function BoardRow({ row }: { readonly row: WorkspaceOperationBoardRowModel }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.operationIdLabel}>
            {row.title}
          </p>
          <span className="font-mono text-xs text-content-muted" title={row.operationIdLabel}>
            {row.operationIdLabel}
          </span>
          <Badge tone={row.streamingTone}>{row.streamingLabel}</Badge>
        </div>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.description}>
          {row.description}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.inputLabel}>
          {row.inputLabel}
        </p>
        <p className="truncate text-xs text-content-muted" title={row.outputLabel}>
          {row.outputLabel}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          <Badge tone="info">{row.schemaLabel}</Badge>
          <Badge tone="neutral">{row.settingsLabel}</Badge>
          <Badge tone="neutral">{row.providerLabel}</Badge>
        </div>
        <p className="mt-1 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
        <p className="truncate text-2xs text-content-subtle" title={row.providerPreview}>
          {row.providerPreview}
        </p>
      </div>
    </li>
  );
}

function BoardContent({
  board,
  filtered,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceOperationBoard;
  readonly filtered: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const rows = workspaceOperationBoardRows(board);
  const generatedAt = workspaceOperationBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Output types"
        chips={workspaceOperationBoardTypeBreakdown(board, "output")}
      />
      <BreakdownStrip
        label="Input types"
        chips={workspaceOperationBoardTypeBreakdown(board, "input")}
      />
      {!hasWorkspaceOperationBoardData(board) ? (
        <EmptyState
          title="No operations on the board"
          description={workspaceOperationBoardEmptyDescription(filtered)}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Operation rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_OPERATION_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceOperationBoardPanelProps {
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace operation board (C663 backend / C665 mocks / C666 CI
 * follow-up), backed by the `useWorkspaceOperations` query hook so the same view
 * works in mock and live mode. Streaming/provider-id/page-size chips drive the
 * query; rows reuse the canonical operation-feed/overview identity and shape
 * helpers and the zero-filled asset-type breakdowns agree with `/operations/stats`.
 * Renders explicit loading, error, missing-data, empty and populated states, and
 * derives every display value in `workspaceOperationBoardHelpers`. Rows stay
 * read-only because there is no operation-detail route; no new route is added.
 */
export function WorkspaceOperationBoardPanel({
  title = "Workspace operation board",
  description =
    "Catalog operations with authoritative overview shapes and zero-filled asset-type breakdowns.",
}: WorkspaceOperationBoardPanelProps) {
  const [streaming, setStreaming] = useState<boolean | undefined>(undefined);
  const [providerId, setProviderId] = useState("");
  const [limit, setLimit] = useState(20);

  const { data, isPending, isError, error, refetch } = useWorkspaceOperations(
    buildWorkspaceOperationBoardOptions(streaming, providerId, limit),
  );
  const rows = workspaceOperationBoardRows(data);
  const summary = workspaceOperationBoardSummary(rows, data?.total);
  const filtered = streaming !== undefined || providerId.trim() !== "";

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
          aria-label="Workspace operation board mode filter"
        >
          <span className="text-2xs text-content-subtle">Mode</span>
          {WORKSPACE_OPERATION_BOARD_STREAMING_FILTERS.map((value) => (
            <Button
              key={value === undefined ? "all" : String(value)}
              variant={streaming === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={streaming === value}
              onClick={() => setStreaming(value)}
            >
              {workspaceOperationBoardStreamingChipLabel(value)}
            </Button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-2xs text-content-subtle">
            Provider ID
            <input
              className={inputClass}
              value={providerId}
              placeholder="All providers"
              aria-label="Filter operations by provider id"
              onChange={(event) => setProviderId(event.target.value)}
            />
          </label>
          {providerId ? (
            <Button variant="ghost" size="sm" onClick={() => setProviderId("")}>
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace operation board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the operation board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Operation board unavailable"
            description="No workspace operation board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            filtered={filtered}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

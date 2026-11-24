import { useState } from "react";
import { useWorkspaceUploadBoard } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { UploadStatus, WorkspaceUploadBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildWorkspaceUploadBoardOptions,
  hasWorkspaceUploadBoardData,
  WORKSPACE_UPLOAD_BOARD_LIMITS,
  WORKSPACE_UPLOAD_BOARD_STATUS_FILTERS,
  workspaceUploadBoardEmptyDescription,
  workspaceUploadBoardGeneratedAtLabel,
  workspaceUploadBoardRows,
  workspaceUploadBoardStatusBreakdown,
  workspaceUploadBoardStatusChipLabel,
  workspaceUploadBoardSummary,
  type WorkspaceUploadBoardBreakdownChip,
  type WorkspaceUploadBoardRowModel,
} from "./workspaceUploadBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceUploadBoardBreakdownChip[];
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
  onOpenProject,
}: {
  readonly row: WorkspaceUploadBoardRowModel;
  readonly onOpenProject: (row: WorkspaceUploadBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm text-content" title={row.filename}>
            {row.filename}
          </span>
          <span className="text-2xs text-content-subtle" title={row.uploadId}>
            {row.uploadIdLabel}
          </span>
          {row.expired ? <Badge tone="danger">Expired</Badge> : null}
        </div>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · {row.contentType}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <ProgressBar
            value={row.progressFraction}
            label={`Upload progress for ${row.filename}`}
            className="max-w-40"
          />
          <span className="shrink-0 text-2xs text-content-subtle">
            {`${row.sizeLabel} / ${row.declaredSizeLabel} · ${row.progressPercent}%`}
          </span>
        </div>
        <p className="mt-1 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <p className="mt-0.5 text-2xs text-content-subtle">{`${row.remainingLabel} left · expires ${row.expiresLabel}`}</p>
        <div className="mt-1 flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => onOpenProject(row)}>
            Project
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
  readonly board: WorkspaceUploadBoard;
  readonly projectScoped: boolean;
  readonly status: UploadStatus | undefined;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const navigate = useUiStore((s) => s.navigate);
  const rows = workspaceUploadBoardRows(board);
  const generatedAt = workspaceUploadBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Status breakdown"
        chips={workspaceUploadBoardStatusBreakdown(board)}
      />
      {!hasWorkspaceUploadBoardData(board) ? (
        <EmptyState
          title="No tickets on the board"
          description={workspaceUploadBoardEmptyDescription(Boolean(status), projectScoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow
                key={row.id}
                row={row}
                onOpenProject={(target) => navigate("projects", { projectId: target.projectId })}
              />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Upload rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_UPLOAD_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceUploadBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace upload board (C603 backend / C605 mocks / C606 CI
 * follow-up), backed by the `useWorkspaceUploadBoard` query hook so the same view
 * works in mock and live mode. Status and page-size chips drive the query; rows
 * show canonical single-upload overview identity, byte accounting and whole-
 * project counts with a zero-filled whole-scope status breakdown. Renders explicit
 * loading, error, missing-data, empty and populated states, and derives every
 * display value in `workspaceUploadBoardHelpers`. Project rows deep-link to
 * project detail; no new route is added (there is no upload-detail route).
 */
export function WorkspaceUploadBoardPanel({
  projectId,
  title = "Workspace upload board",
  description = "Newest-first upload tickets with authoritative overview counts and a zero-filled lifecycle status breakdown.",
}: WorkspaceUploadBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [status, setStatus] = useState<UploadStatus | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceUploadBoard(
    buildWorkspaceUploadBoardOptions(status, projectId, limit),
  );
  const rows = workspaceUploadBoardRows(data);
  const summary = workspaceUploadBoardSummary(rows, data?.total);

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
          aria-label="Workspace upload board status filter"
        >
          <span className="text-2xs text-content-subtle">Status</span>
          {WORKSPACE_UPLOAD_BOARD_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {workspaceUploadBoardStatusChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace upload board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the upload board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Upload board unavailable"
            description="No workspace upload board could be resolved right now."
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

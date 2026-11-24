import { useState } from "react";
import { useWorkspaceExtensions } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ExtensionStatus, ExtensionType, WorkspaceExtensionBoard } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceExtensionBoardOptions,
  hasWorkspaceExtensionBoardData,
  WORKSPACE_EXTENSION_BOARD_LIMITS,
  WORKSPACE_EXTENSION_BOARD_STATUS_FILTERS,
  WORKSPACE_EXTENSION_BOARD_TYPE_FILTERS,
  workspaceExtensionBoardEmptyDescription,
  workspaceExtensionBoardGeneratedAtLabel,
  workspaceExtensionBoardRows,
  workspaceExtensionBoardStatusBreakdown,
  workspaceExtensionBoardStatusChipLabel,
  workspaceExtensionBoardSummary,
  workspaceExtensionBoardTypeBreakdown,
  workspaceExtensionBoardTypeChipLabel,
  type WorkspaceExtensionBoardBreakdownChip,
  type WorkspaceExtensionBoardRowModel,
} from "./workspaceExtensionBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceExtensionBoardBreakdownChip[];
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

function BoardRow({ row }: { readonly row: WorkspaceExtensionBoardRowModel }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
        <Badge tone={row.typeTone}>{row.typeLabel}</Badge>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.manifestId}>
            {row.name}
          </p>
          <span className="text-xs text-content-muted">{row.versionLabel}</span>
          <Badge tone={row.trustTone}>{row.trustLabel}</Badge>
        </div>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.publisher}>
          {row.publisher}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
      </div>
    </li>
  );
}

function BoardContent({
  board,
  type,
  status,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceExtensionBoard;
  readonly type: ExtensionType | undefined;
  readonly status: ExtensionStatus | undefined;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const rows = workspaceExtensionBoardRows(board);
  const generatedAt = workspaceExtensionBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip label="Status breakdown" chips={workspaceExtensionBoardStatusBreakdown(board)} />
      <BreakdownStrip label="Type breakdown" chips={workspaceExtensionBoardTypeBreakdown(board)} />
      {!hasWorkspaceExtensionBoardData(board) ? (
        <EmptyState
          title="No installed extensions on the board"
          description={workspaceExtensionBoardEmptyDescription(Boolean(type), Boolean(status))}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Extension rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_EXTENSION_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceExtensionBoardPanelProps {
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace extension board (C633 backend / C641 mocks / C642 CI
 * follow-up), backed by the `useWorkspaceExtensions` query hook so the same view
 * works in mock and live mode. Type and page-size chips drive the query; rows
 * reuse the canonical single-extension overview identity, trust flags and
 * declaration counts, with zero-filled whole-scope status/type breakdowns.
 * Renders explicit loading, error, missing-data, empty and populated states, and
 * derives every display value in `workspaceExtensionBoardHelpers`. Rows stay
 * read-only because there is no extension-detail route; no new route is added.
 */
export function WorkspaceExtensionBoardPanel({
  title = "Workspace extension board",
  description =
    "Newest-first installed extensions with authoritative overview counts and zero-filled status and type breakdowns.",
}: WorkspaceExtensionBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [type, setType] = useState<ExtensionType | undefined>(undefined);
  const [status, setStatus] = useState<ExtensionStatus | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceExtensions(
    buildWorkspaceExtensionBoardOptions(type, status, limit),
  );
  const rows = workspaceExtensionBoardRows(data);
  const summary = workspaceExtensionBoardSummary(rows, data?.total);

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
          aria-label="Workspace extension board type filter"
        >
          <span className="text-2xs text-content-subtle">Type</span>
          {WORKSPACE_EXTENSION_BOARD_TYPE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={type === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={type === value}
              onClick={() => setType(value)}
            >
              {workspaceExtensionBoardTypeChipLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Workspace extension board status filter"
        >
          <span className="text-2xs text-content-subtle">Status</span>
          {WORKSPACE_EXTENSION_BOARD_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {workspaceExtensionBoardStatusChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace extension board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the extension board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Extension board unavailable"
            description="No workspace extension board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            type={type}
            status={status}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

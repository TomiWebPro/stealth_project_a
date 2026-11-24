import { useState } from "react";
import { useWorkspacePublishBoard } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { AssetType, WorkspacePublishBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspacePublishBoardOptions,
  hasWorkspacePublishBoardData,
  WORKSPACE_PUBLISH_BOARD_LIMITS,
  WORKSPACE_PUBLISH_BOARD_TYPE_FILTERS,
  workspacePublishBoardEmptyDescription,
  workspacePublishBoardGeneratedAtLabel,
  workspacePublishBoardRows,
  workspacePublishBoardSummary,
  workspacePublishBoardTypeBreakdown,
  workspacePublishBoardTypeChipLabel,
  type WorkspacePublishBoardBreakdownChip,
  type WorkspacePublishBoardRowModel,
} from "./workspacePublishBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspacePublishBoardBreakdownChip[];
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
  readonly row: WorkspacePublishBoardRowModel;
  readonly onOpen: (row: WorkspacePublishBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.typeTone}>{row.typeLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm text-content" title={row.assetName}>
            {row.assetName}
          </span>
          <span className="text-2xs text-content-subtle" title={row.assetId}>
            {row.versionLabel}
          </span>
        </div>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
        </p>
        <p className="mt-1 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <p className="mt-0.5 text-2xs text-content-subtle">{row.sizeLabel}</p>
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
  readonly board: WorkspacePublishBoard;
  readonly type: AssetType | undefined;
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
  readonly onOpen: (row: WorkspacePublishBoardRowModel) => void;
}) {
  const rows = workspacePublishBoardRows(board);
  const generatedAt = workspacePublishBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Asset-type breakdown"
        chips={workspacePublishBoardTypeBreakdown(board)}
      />
      {!hasWorkspacePublishBoardData(board) ? (
        <EmptyState
          title="No publications on the board"
          description={workspacePublishBoardEmptyDescription(Boolean(type), projectScoped)}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Publish rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_PUBLISH_BOARD_LIMITS.map((value) => (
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

export interface WorkspacePublishBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace publish board (C609 backend / C608 mocks / C610 CI
 * follow-up), backed by the `useWorkspacePublishBoard` query hook so the same
 * view works in mock and live mode. Type and page-size chips drive the query;
 * rows show canonical single-publication overview identity, counts and a
 * zero-filled whole-scope asset-type breakdown. Renders explicit loading,
 * error, missing-data, empty and populated states, and derives every display
 * value in `workspacePublishBoardHelpers`. Rows deep-link to the asset detail
 * panel, scoping the assets browser to the row's project first so the selected
 * asset is always resolvable; no new route is added.
 */
export function WorkspacePublishBoardPanel({
  projectId,
  title = "Workspace publish board",
  description = "Newest-first published assets with authoritative overview counts and a zero-filled asset-type breakdown.",
}: WorkspacePublishBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [type, setType] = useState<AssetType | undefined>(undefined);
  const navigate = useUiStore((s) => s.navigate);
  const setAssetsProjectId = useUiStore((s) => s.setAssetsProjectId);
  const { data, isPending, isError, error, refetch } = useWorkspacePublishBoard(
    buildWorkspacePublishBoardOptions(type, projectId, limit),
  );
  const rows = workspacePublishBoardRows(data);
  const summary = workspacePublishBoardSummary(rows, data?.total);

  const openAsset = (row: WorkspacePublishBoardRowModel) => {
    setAssetsProjectId(row.projectId);
    navigate("assets", { assetId: row.assetId });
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
          aria-label="Workspace publish board type filter"
        >
          <span className="text-2xs text-content-subtle">Type</span>
          {WORKSPACE_PUBLISH_BOARD_TYPE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={type === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={type === value}
              onClick={() => setType(value)}
            >
              {workspacePublishBoardTypeChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace publish board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the publish board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Publish board unavailable"
            description="No workspace publish board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            type={type}
            projectScoped={Boolean(projectId)}
            limit={limit}
            onLimitChange={setLimit}
            onOpen={openAsset}
          />
        )}
      </div>
    </Card>
  );
}

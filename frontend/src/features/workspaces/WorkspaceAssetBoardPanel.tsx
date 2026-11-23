import { useState } from "react";
import { useWorkspaceAssetBoard } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { AssetStatus, AssetType, WorkspaceAssetBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceAssetBoardOptions,
  hasWorkspaceAssetBoardData,
  WORKSPACE_ASSET_BOARD_LIMITS,
  WORKSPACE_ASSET_BOARD_STATUS_FILTERS,
  WORKSPACE_ASSET_BOARD_TYPE_FILTERS,
  workspaceAssetBoardEmptyDescription,
  workspaceAssetBoardGeneratedAtLabel,
  workspaceAssetBoardRows,
  workspaceAssetBoardStatusBreakdown,
  workspaceAssetBoardStatusChipLabel,
  workspaceAssetBoardSummary,
  workspaceAssetBoardTypeBreakdown,
  workspaceAssetBoardTypeChipLabel,
  type WorkspaceAssetBoardBreakdownChip,
  type WorkspaceAssetBoardRowModel,
} from "./workspaceAssetBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceAssetBoardBreakdownChip[];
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
  readonly row: WorkspaceAssetBoardRowModel;
  readonly onOpen: (row: WorkspaceAssetBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.typeTone}>{row.typeLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.name}>
            {row.name}
          </p>
          <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
          <Badge tone={row.published.tone}>{row.published.label}</Badge>
        </div>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="tabular-nums">{row.versionLabel}</span>
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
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
  status,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceAssetBoard;
  readonly type: AssetType | undefined;
  readonly status: AssetStatus | undefined;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const navigate = useUiStore((s) => s.navigate);
  const setAssetsProjectId = useUiStore((s) => s.setAssetsProjectId);
  const rows = workspaceAssetBoardRows(board);
  const generatedAt = workspaceAssetBoardGeneratedAtLabel(board);

  const openAsset = (row: WorkspaceAssetBoardRowModel) => {
    setAssetsProjectId(row.projectId);
    navigate("assets", { assetId: row.assetId });
  };

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Type breakdown"
        chips={workspaceAssetBoardTypeBreakdown(board)}
      />
      <BreakdownStrip
        label="Status breakdown"
        chips={workspaceAssetBoardStatusBreakdown(board)}
      />
      {!hasWorkspaceAssetBoardData(board) ? (
        <EmptyState
          title="No assets on the board"
          description={workspaceAssetBoardEmptyDescription(Boolean(type) || Boolean(status))}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow key={row.id} row={row} onOpen={openAsset} />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Asset rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_ASSET_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceAssetBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace asset board (C588 backend / C590 mocks / C591 CI
 * follow-up), backed by the `useWorkspaceAssetBoard` query hook so the same view
 * works in mock and live mode. Type, status and page-size chips drive the query;
 * rows show identity, canonical overview counts and a published flag, with
 * zero-filled whole-scope type/status breakdowns. Renders explicit loading,
 * error, missing-data, empty and populated states, and derives every display
 * value in `workspaceAssetBoardHelpers`. Rows deep-link to the asset detail
 * panel, scoping the assets browser to the row's project first; no new route is
 * added.
 */
export function WorkspaceAssetBoardPanel({
  projectId,
  title = "Workspace asset board",
  description = "Newest-first live assets with authoritative overview counts and type/status breakdowns.",
}: WorkspaceAssetBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [type, setType] = useState<AssetType | undefined>(undefined);
  const [status, setStatus] = useState<AssetStatus | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceAssetBoard(
    buildWorkspaceAssetBoardOptions(type, status, projectId, limit),
  );
  const rows = workspaceAssetBoardRows(data);
  const summary = workspaceAssetBoardSummary(rows, data?.total);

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
          aria-label="Workspace asset board type filter"
        >
          <span className="text-2xs text-content-subtle">Type</span>
          {WORKSPACE_ASSET_BOARD_TYPE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={type === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={type === value}
              onClick={() => setType(value)}
            >
              {workspaceAssetBoardTypeChipLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Workspace asset board status filter"
        >
          <span className="text-2xs text-content-subtle">Status</span>
          {WORKSPACE_ASSET_BOARD_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {workspaceAssetBoardStatusChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace asset board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the asset board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Asset board unavailable"
            description="No workspace asset board could be resolved right now."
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

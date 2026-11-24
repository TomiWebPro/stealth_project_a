import { useState } from "react";
import { useWorkspaceVersions } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceVersionBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceVersionBoardOptions,
  hasWorkspaceVersionBoardData,
  WORKSPACE_VERSION_BOARD_LIMITS,
  workspaceVersionBoardEmptyDescription,
  workspaceVersionBoardGeneratedAtLabel,
  workspaceVersionBoardRows,
  workspaceVersionBoardSummary,
  workspaceVersionBoardVersionBreakdown,
  type WorkspaceVersionBoardBreakdownChip,
  type WorkspaceVersionBoardRowModel,
} from "./workspaceVersionBoardHelpers";

function BreakdownStrip({ chips }: { readonly chips: readonly WorkspaceVersionBoardBreakdownChip[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Version-number breakdown">
      <span className="text-2xs text-content-subtle">By version</span>
      {chips.map((chip) => (
        <Badge key={chip.key} tone="neutral">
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
  readonly row: WorkspaceVersionBoardRowModel;
  readonly onOpen: (row: WorkspaceVersionBoardRowModel) => void;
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
          <Badge tone={row.latestTone}>{row.latestLabel}</Badge>
        </div>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
        </p>
        <p className="mt-1 truncate text-2xs text-content-subtle" title={row.creatorLabel}>
          {row.creatorLabel}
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
  projectScoped,
  limit,
  onLimitChange,
  onOpen,
}: {
  readonly board: WorkspaceVersionBoard;
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
  readonly onOpen: (row: WorkspaceVersionBoardRowModel) => void;
}) {
  const rows = workspaceVersionBoardRows(board);
  const generatedAt = workspaceVersionBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip chips={workspaceVersionBoardVersionBreakdown(board)} />
      {!hasWorkspaceVersionBoardData(board) ? (
        <EmptyState
          title="No versions on the board"
          description={workspaceVersionBoardEmptyDescription(projectScoped)}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Version rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_VERSION_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceVersionBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace version board (C616 backend / C620 mocks / C618 CI
 * follow-up), backed by the `useWorkspaceVersions` query hook so the same view
 * works in mock and live mode. Page-size chips drive the query; rows show the
 * canonical single-version overview identity and whole-asset counts alongside
 * an ascending whole-scope version-number breakdown. Renders explicit loading,
 * error, missing-data, empty and populated states, and derives every display
 * value in `workspaceVersionBoardHelpers`. Rows deep-link to the asset detail
 * panel, scoping the assets browser to the row's project first so the selected
 * asset is always resolvable; no new route is added.
 */
export function WorkspaceVersionBoardPanel({
  projectId,
  title = "Workspace version board",
  description = "Newest-first asset versions with authoritative overview counts and an ascending version-number breakdown.",
}: WorkspaceVersionBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const navigate = useUiStore((s) => s.navigate);
  const setAssetsProjectId = useUiStore((s) => s.setAssetsProjectId);
  const { data, isPending, isError, error, refetch } = useWorkspaceVersions(
    buildWorkspaceVersionBoardOptions(projectId, limit),
  );
  const rows = workspaceVersionBoardRows(data);
  const summary = workspaceVersionBoardSummary(rows, data?.total);

  const openAsset = (row: WorkspaceVersionBoardRowModel) => {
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
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace version board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the version board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Version board unavailable"
            description="No workspace version board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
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

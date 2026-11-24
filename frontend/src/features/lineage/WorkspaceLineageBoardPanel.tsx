import { useState } from "react";
import { useWorkspaceLineage } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceLineageBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  WORKSPACE_LINEAGE_BOARD_LIMITS,
  buildWorkspaceLineageBoardOptions,
  hasWorkspaceLineageBoardData,
  workspaceLineageBoardEmptyDescription,
  workspaceLineageBoardGeneratedAtLabel,
  workspaceLineageBoardRows,
  workspaceLineageBoardSummary,
  workspaceLineageBoardTypeBreakdown,
  type WorkspaceLineageBoardBreakdownChip,
  type WorkspaceLineageBoardRowModel,
} from "./workspaceLineageBoardHelpers";

function BreakdownStrip({
  chips,
}: {
  readonly chips: readonly WorkspaceLineageBoardBreakdownChip[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Relationship type breakdown">
      <span className="text-2xs text-content-subtle">Types</span>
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
  onOpenSource,
  onOpenTarget,
}: {
  readonly row: WorkspaceLineageBoardRowModel;
  readonly onOpenSource: (row: WorkspaceLineageBoardRowModel) => void;
  readonly onOpenTarget: (row: WorkspaceLineageBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="shrink-0">
        <Badge tone={row.typeTone}>{row.typeLabel}</Badge>
      </div>
      <div className="min-w-0 flex-1">
        <p
          className="truncate text-sm font-medium text-content"
          title={`${row.fromAssetName} → ${row.toAssetName}`}
        >
          {row.fromAssetName} <span aria-hidden="true">→</span> {row.toAssetName}
        </p>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <div className="mt-1 flex items-center justify-end gap-2">
          {row.hasTarget ? (
            <Button variant="secondary" size="sm" onClick={() => onOpenTarget(row)}>
              Target
            </Button>
          ) : null}
          <Button variant="secondary" size="sm" onClick={() => onOpenSource(row)}>
            Source
          </Button>
        </div>
      </div>
    </li>
  );
}

function BoardContent({
  board,
  projectId,
  limit,
  onLimitChange,
  onOpenSource,
  onOpenTarget,
}: {
  readonly board: WorkspaceLineageBoard;
  readonly projectId: string | undefined;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
  readonly onOpenSource: (row: WorkspaceLineageBoardRowModel) => void;
  readonly onOpenTarget: (row: WorkspaceLineageBoardRowModel) => void;
}) {
  const rows = workspaceLineageBoardRows(board);
  const generatedAt = workspaceLineageBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip chips={workspaceLineageBoardTypeBreakdown(board)} />
      {!hasWorkspaceLineageBoardData(board) ? (
        <EmptyState
          title="No relationships on the board"
          description={workspaceLineageBoardEmptyDescription(Boolean(projectId))}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow
                key={row.id}
                row={row}
                onOpenSource={onOpenSource}
                onOpenTarget={onOpenTarget}
              />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Relationships to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_LINEAGE_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceLineageBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace lineage board (C619 backend / C657 mocks follow-up),
 * backed by the `useWorkspaceLineage` query hook so the same view works in mock
 * and live mode. Page-size chips drive the query; rows reuse the canonical
 * single-relationship overview identity/counts and the zero-filled `by_type`
 * breakdown agrees with `/lineage/stats`. Renders explicit loading, error,
 * missing-data, empty and populated states, and derives every display value in
 * `workspaceLineageBoardHelpers`. Rows deep-link to the existing assets browser,
 * scoping it to the row's project first so the selected source/target asset is
 * always resolvable; links with a removed target only offer a source link. No
 * new route is added.
 */
export function WorkspaceLineageBoardPanel({
  projectId,
  title = "Workspace lineage board",
  description =
    "Newest-first typed asset relationships with whole-source-asset overview counts and a zero-filled relationship-type breakdown.",
}: WorkspaceLineageBoardPanelProps) {
  const [limit, setLimit] = useState(25);
  const navigate = useUiStore((s) => s.navigate);
  const setAssetsProjectId = useUiStore((s) => s.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useWorkspaceLineage(
    buildWorkspaceLineageBoardOptions(projectId, limit),
  );
  const rows = workspaceLineageBoardRows(data);
  const summary = workspaceLineageBoardSummary(rows, data?.total);

  const openAsset = (assetId: string, projectScope: string) => {
    setAssetsProjectId(projectScope);
    navigate("assets", { assetId });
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
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace lineage board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the lineage board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Lineage board unavailable"
            description="No workspace lineage board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            projectId={projectId}
            limit={limit}
            onLimitChange={setLimit}
            onOpenSource={(row) => openAsset(row.fromAssetId, row.projectId)}
            onOpenTarget={(row) => openAsset(row.toAssetId, row.projectId)}
          />
        )}
      </div>
    </Card>
  );
}

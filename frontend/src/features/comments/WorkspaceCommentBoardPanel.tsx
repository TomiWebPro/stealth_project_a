import { useState } from "react";
import { useWorkspaceCommentBoard } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { CommentReference, WorkspaceCommentBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceCommentBoardOptions,
  hasWorkspaceCommentBoardData,
  WORKSPACE_COMMENT_BOARD_LIMITS,
  WORKSPACE_COMMENT_BOARD_REFERENCE_FILTERS,
  workspaceCommentBoardEmptyDescription,
  workspaceCommentBoardGeneratedAtLabel,
  workspaceCommentBoardReferenceBreakdown,
  workspaceCommentBoardReferenceChipLabel,
  workspaceCommentBoardRows,
  workspaceCommentBoardSummary,
  type WorkspaceCommentBoardBreakdownChip,
  type WorkspaceCommentBoardRowModel,
} from "./workspaceCommentBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceCommentBoardBreakdownChip[];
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
  onOpenAsset,
}: {
  readonly row: WorkspaceCommentBoardRowModel;
  readonly onOpenProject: (row: WorkspaceCommentBoardRowModel) => void;
  readonly onOpenAsset: (row: WorkspaceCommentBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.referenceTone}>{row.referenceLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-content-muted">{row.authorLabel}</span>
          {row.hasAsset ? (
            <span className="text-2xs text-content-subtle" title={row.assetId ?? undefined}>
              {row.assetLabel}
            </span>
          ) : null}
        </div>
        <p className="mt-1 truncate text-sm text-content" title={row.body}>
          {row.bodyPreview}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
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
        <div className="mt-1 flex flex-col items-end gap-1">
          <Button variant="secondary" size="sm" onClick={() => onOpenProject(row)}>
            Project
          </Button>
          {row.hasAsset ? (
            <Button variant="secondary" size="sm" onClick={() => onOpenAsset(row)}>
              Asset
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  );
}

function BoardContent({
  board,
  projectScoped,
  reference,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceCommentBoard;
  readonly projectScoped: boolean;
  readonly reference: CommentReference | undefined;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const navigate = useUiStore((s) => s.navigate);
  const setAssetsProjectId = useUiStore((s) => s.setAssetsProjectId);
  const rows = workspaceCommentBoardRows(board);
  const generatedAt = workspaceCommentBoardGeneratedAtLabel(board);

  const openAsset = (row: WorkspaceCommentBoardRowModel) => {
    if (!row.assetId) return;
    setAssetsProjectId(row.projectId);
    navigate("assets", { assetId: row.assetId });
  };

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Reference breakdown"
        chips={workspaceCommentBoardReferenceBreakdown(board)}
      />
      {!hasWorkspaceCommentBoardData(board) ? (
        <EmptyState
          title="No comments on the board"
          description={workspaceCommentBoardEmptyDescription(Boolean(reference), projectScoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow
                key={row.id}
                row={row}
                onOpenProject={(target) => navigate("projects", { projectId: target.projectId })}
                onOpenAsset={openAsset}
              />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Comment rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_COMMENT_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceCommentBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace comment board (C599 backend / C601 mocks / C602 CI
 * follow-up), backed by the `useWorkspaceCommentBoard` query hook so the same
 * view works in mock and live mode. Reference and page-size chips drive the
 * query; rows show canonical single-comment overview identity, counts and body
 * previews with a zero-filled whole-scope reference breakdown. Renders explicit
 * loading, error, missing-data, empty and populated states, and derives every
 * display value in `workspaceCommentBoardHelpers`. Project rows deep-link to
 * project detail and asset rows scope the assets browser to the row's project
 * before selecting the asset; no new route is added.
 */
export function WorkspaceCommentBoardPanel({
  projectId,
  title = "Workspace comment board",
  description = "Newest-first comments with authoritative overview counts and a zero-filled asset/project reference breakdown.",
}: WorkspaceCommentBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [reference, setReference] = useState<CommentReference | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceCommentBoard(
    buildWorkspaceCommentBoardOptions(reference, projectId, limit),
  );
  const rows = workspaceCommentBoardRows(data);
  const summary = workspaceCommentBoardSummary(rows, data?.total);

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
          aria-label="Workspace comment board reference filter"
        >
          <span className="text-2xs text-content-subtle">Reference</span>
          {WORKSPACE_COMMENT_BOARD_REFERENCE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={reference === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={reference === value}
              onClick={() => setReference(value)}
            >
              {workspaceCommentBoardReferenceChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace comment board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the comment board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Comment board unavailable"
            description="No workspace comment board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            projectScoped={Boolean(projectId)}
            reference={reference}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

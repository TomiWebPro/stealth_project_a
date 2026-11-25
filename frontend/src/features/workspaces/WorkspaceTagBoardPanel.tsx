import { useState } from "react";
import { useProjects, useWorkspaceTags } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceTagBoard } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceTagBoardOptions,
  hasWorkspaceTagBoardData,
  WORKSPACE_TAG_BOARD_LIMITS,
  workspaceTagBoardEmptyDescription,
  workspaceTagBoardGeneratedAtLabel,
  workspaceTagBoardProjectBreakdown,
  workspaceTagBoardRows,
  workspaceTagBoardScopeChips,
  workspaceTagBoardSummary,
  type WorkspaceTagBoardBreakdownChip,
  type WorkspaceTagBoardRowModel,
} from "./workspaceTagBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceTagBoardBreakdownChip[];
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

function BoardRow({ row }: { readonly row: WorkspaceTagBoardRowModel }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.tone}>{row.tagLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-content">{row.assetCountLabel}</span>
          <Badge tone="neutral">{row.projectCountLabel}</Badge>
        </div>
        <p className="mt-1 truncate text-2xs text-content-subtle" title={row.countsLabel}>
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
  projectScoped,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceTagBoard;
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const rows = workspaceTagBoardRows(board);
  const generatedAt = workspaceTagBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3 p-4">
      <BreakdownStrip label="By project" chips={workspaceTagBoardProjectBreakdown(board)} />
      {!hasWorkspaceTagBoardData(board) ? (
        <EmptyState
          title="No tags on the board"
          description={workspaceTagBoardEmptyDescription(projectScoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow key={row.key} row={row} />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Tag rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_TAG_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceTagBoardPanelProps {
  /** Optional initial project scope; `undefined` shows the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace tag board (C696 mocks / C697 CI follow-up), backed by
 * the `useWorkspaceTags` query hook so the same view works in mock and live
 * mode. Project-scope and page-size chips drive the query; rows reuse the
 * canonical single-tag-overview counters and the tag-stats per-project ordering
 * so labels and counts agree with `/tags/feed`, `/tags/{tag}/overview` and
 * `/tags/stats`. Renders explicit loading, error, missing-data, empty and
 * populated states, and derives every display value in `workspaceTagBoardHelpers`.
 * Rows stay read-only (no tag-detail route and no persisted tag filter in the UI
 * store); no new route was added.
 */
export function WorkspaceTagBoardPanel({
  projectId,
  title = "Workspace tag board",
  description =
    "Newest-first tags with authoritative overview counts and a zero-filled per-project breakdown.",
}: WorkspaceTagBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [scopeProjectId, setScopeProjectId] = useState<string | undefined>(projectId);
  const projects = useProjects().data ?? [];
  const scopeChips = workspaceTagBoardScopeChips(projects);
  const { data, isPending, isError, error, refetch } = useWorkspaceTags(
    buildWorkspaceTagBoardOptions(scopeProjectId, limit),
  );
  const rows = workspaceTagBoardRows(data);
  const summary = workspaceTagBoardSummary(rows, data?.total);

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
          aria-label="Workspace tag board project scope"
        >
          <span className="text-2xs text-content-subtle">Project</span>
          {scopeChips.map((chip) => (
            <Button
              key={chip.key}
              variant={scopeProjectId === chip.projectId ? "primary" : "secondary"}
              size="sm"
              aria-pressed={scopeProjectId === chip.projectId}
              onClick={() => setScopeProjectId(chip.projectId)}
            >
              {chip.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line">
        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading workspace tag board">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load the tag board"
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
              title="Tag board unavailable"
              description="No workspace tag board could be resolved right now."
            />
          </div>
        ) : (
          <BoardContent
            board={data}
            projectScoped={Boolean(scopeProjectId)}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}

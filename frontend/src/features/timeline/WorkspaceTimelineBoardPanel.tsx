import { useState } from "react";
import { useWorkspaceTimeline } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { TimelineKind, WorkspaceTimelineBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import type { TimelineKindStatRow } from "./timelineStatsHelpers";
import {
  buildWorkspaceTimelineBoardOptions,
  hasWorkspaceTimelineBoardData,
  WORKSPACE_TIMELINE_BOARD_KIND_FILTERS,
  WORKSPACE_TIMELINE_BOARD_LIMITS,
  workspaceTimelineBoardEmptyDescription,
  workspaceTimelineBoardGeneratedAtLabel,
  workspaceTimelineBoardKindBreakdown,
  workspaceTimelineBoardRows,
  workspaceTimelineBoardSummary,
  type WorkspaceTimelineBoardRowModel,
} from "./workspaceTimelineBoardHelpers";

function BreakdownStrip({ chips }: { readonly chips: readonly TimelineKindStatRow[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Timeline entries by kind">
      <span className="text-2xs text-content-subtle">By kind</span>
      {chips.map((chip) => (
        <span key={chip.kind} title={`${chip.percent}% of entries`}>
          <Badge tone={chip.tone}>{`${chip.label}: ${chip.count}`}</Badge>
        </span>
      ))}
    </div>
  );
}

function BoardRow({
  row,
  onOpen,
}: {
  readonly row: WorkspaceTimelineBoardRowModel;
  readonly onOpen: (row: WorkspaceTimelineBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm text-content" title={row.label}>
            {row.label}
          </span>
          <span className="truncate text-2xs text-content-subtle" title={row.projectName}>
            {row.projectName}
          </span>
        </div>
        {row.hasDetail ? (
          <p className="mt-0.5 truncate text-xs text-content-muted" title={row.detail}>
            {row.detail}
          </p>
        ) : null}
        <p className="mt-0.5 truncate text-2xs text-content-subtle">{row.countsLabel}</p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.occurredAt}>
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
  kind,
  projectScoped,
  limit,
  onLimitChange,
  onOpen,
}: {
  readonly board: WorkspaceTimelineBoard;
  readonly kind: TimelineKind | "all";
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
  readonly onOpen: (row: WorkspaceTimelineBoardRowModel) => void;
}) {
  const rows = workspaceTimelineBoardRows(board);
  const generatedAt = workspaceTimelineBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip chips={workspaceTimelineBoardKindBreakdown(board)} />
      {!hasWorkspaceTimelineBoardData(board) ? (
        <EmptyState
          title="Nothing on the board yet"
          description={workspaceTimelineBoardEmptyDescription(kind === "all" ? undefined : kind, projectScoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow key={row.key} row={row} onOpen={onOpen} />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Timeline rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_TIMELINE_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceTimelineBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace timeline board (C683 backend / C685 mocks follow-up),
 * backed by the `useWorkspaceTimeline` query hook so the same view works in mock
 * and live mode. Kind and page-size chips drive the query; rows carry canonical
 * single-entry overview counts, joined project context and a zero-filled
 * per-kind breakdown. Renders explicit loading, error, missing-data, empty and
 * populated states, and derives every display value in
 * `workspaceTimelineBoardHelpers`. Rows reuse the feed's deep links (assets
 * scope the browser to their project first); no new route is added.
 */
export function WorkspaceTimelineBoardPanel({
  projectId,
  title = "Workspace timeline board",
  description = "Newest-first cross-domain entries with authoritative overview counts and a zero-filled per-kind breakdown.",
}: WorkspaceTimelineBoardPanelProps) {
  const [kind, setKind] = useState<TimelineKind | "all">("all");
  const [limit, setLimit] = useState(25);
  const navigate = useUiStore((s) => s.navigate);
  const setAssetsProjectId = useUiStore((s) => s.setAssetsProjectId);
  const { data, isPending, isError, error, refetch } = useWorkspaceTimeline(
    buildWorkspaceTimelineBoardOptions(kind, projectId, limit),
  );
  const rows = workspaceTimelineBoardRows(data);
  const summary = workspaceTimelineBoardSummary(rows, data?.total);

  const openEntry = (row: WorkspaceTimelineBoardRowModel) => {
    if (row.navigation.assetsProjectId) setAssetsProjectId(row.navigation.assetsProjectId);
    navigate(row.navigation.route, row.navigation.params);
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
          className="mt-3 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter workspace timeline board by kind"
        >
          {WORKSPACE_TIMELINE_BOARD_KIND_FILTERS.map((filter) => (
            <Button
              key={filter.value}
              variant={kind === filter.value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={kind === filter.value}
              onClick={() => setKind(filter.value)}
            >
              {filter.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace timeline board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the timeline board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Timeline board unavailable"
            description="No workspace timeline board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            kind={kind}
            projectScoped={Boolean(projectId)}
            limit={limit}
            onLimitChange={setLimit}
            onOpen={openEntry}
          />
        )}
      </div>
    </Card>
  );
}

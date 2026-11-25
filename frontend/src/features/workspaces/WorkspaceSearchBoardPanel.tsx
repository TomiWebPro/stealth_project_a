import { useState } from "react";
import { useProjects, useWorkspaceSearch } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { SearchResultKind, WorkspaceSearchBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceSearchBoardOptions,
  hasWorkspaceSearchBoardData,
  WORKSPACE_SEARCH_BOARD_KIND_FILTERS,
  WORKSPACE_SEARCH_BOARD_LIMITS,
  workspaceSearchBoardEmptyDescription,
  workspaceSearchBoardGeneratedAtLabel,
  workspaceSearchBoardKindBreakdown,
  workspaceSearchBoardNavigation,
  workspaceSearchBoardRows,
  workspaceSearchBoardScopeChips,
  workspaceSearchBoardSummary,
  type WorkspaceSearchBoardBreakdownChip,
  type WorkspaceSearchBoardRowModel,
} from "./workspaceSearchBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceSearchBoardBreakdownChip[];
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
  readonly row: WorkspaceSearchBoardRowModel;
  readonly onOpen: (row: WorkspaceSearchBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.title}>
          {row.title}
        </p>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="truncate">{row.subtitle}</span>
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.updatedAt}>
          {row.relativeTime}
        </time>
        <div className="mt-1">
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
  kind,
  limit,
  onLimitChange,
  onOpen,
}: {
  readonly board: WorkspaceSearchBoard;
  readonly projectScoped: boolean;
  readonly kind: SearchResultKind | "all";
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
  readonly onOpen: (row: WorkspaceSearchBoardRowModel) => void;
}) {
  const rows = workspaceSearchBoardRows(board);
  const generatedAt = workspaceSearchBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3 p-4">
      <BreakdownStrip label="By kind" chips={workspaceSearchBoardKindBreakdown(board)} />
      {!hasWorkspaceSearchBoardData(board) ? (
        <EmptyState
          title="No documents on the board"
          description={workspaceSearchBoardEmptyDescription(projectScoped, kind)}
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Document rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_SEARCH_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceSearchBoardPanelProps {
  /** Optional initial project scope; `undefined` shows the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace search board (C675 backend / C677 mocks / C678 CI
 * follow-up), backed by the `useWorkspaceSearch` query hook so the same view
 * works in mock and live mode. Project/kind and page-size filter chips drive the
 * query; rows reuse the canonical search-feed identity/deep-link helpers, the
 * single-document-overview count derivation and the search-stats zero-filled
 * `by_kind` breakdown, so labels, counts and breakdowns agree with
 * `/search/feed`, `/search/{kind}/{id}/overview` and `/search/stats`. Renders
 * explicit loading, error, missing-data, empty and populated states, and derives
 * every display value in `workspaceSearchBoardHelpers`. Choosing a row deep-links
 * to the existing project, asset or chat route (assets scope the browser to the
 * owning project first); no new route is added.
 */
export function WorkspaceSearchBoardPanel({
  projectId,
  title = "Workspace search board",
  description =
    "Newest-first searchable documents with authoritative overview counts and a zero-filled kind breakdown.",
}: WorkspaceSearchBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [scopeProjectId, setScopeProjectId] = useState<string | undefined>(projectId);
  const [kind, setKind] = useState<SearchResultKind | "all">("all");
  const projects = useProjects().data ?? [];
  const scopeChips = workspaceSearchBoardScopeChips(projects);
  const { data, isPending, isError, error, refetch } = useWorkspaceSearch(
    buildWorkspaceSearchBoardOptions(scopeProjectId, kind, limit),
  );
  const rows = workspaceSearchBoardRows(data);
  const summary = workspaceSearchBoardSummary(rows, data?.total);

  const navigate = useUiStore((s) => s.navigate);
  const setAssetsProjectId = useUiStore((s) => s.setAssetsProjectId);
  const openDocument = (row: WorkspaceSearchBoardRowModel) => {
    const target = workspaceSearchBoardNavigation(row);
    if (target.assetsProjectId) setAssetsProjectId(target.assetsProjectId);
    navigate(target.route, target.params);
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
          aria-label="Workspace search board project scope"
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
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Workspace search board kind filter"
        >
          <span className="text-2xs text-content-subtle">Kind</span>
          {WORKSPACE_SEARCH_BOARD_KIND_FILTERS.map((filter) => (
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

      <div className="border-t border-line">
        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading workspace search board">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load the search board"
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
              title="Search board unavailable"
              description="No workspace search board could be resolved right now."
            />
          </div>
        ) : (
          <BoardContent
            board={data}
            projectScoped={Boolean(scopeProjectId)}
            kind={kind}
            limit={limit}
            onLimitChange={setLimit}
            onOpen={openDocument}
          />
        )}
      </div>
    </Card>
  );
}

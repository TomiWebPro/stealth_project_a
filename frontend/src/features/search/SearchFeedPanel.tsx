import { useState } from "react";
import { useSearchFeed } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { SearchResultKind } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildSearchFeedOptions,
  searchFeedEmptyDescription,
  searchFeedGeneratedAtLabel,
  searchFeedNavigation,
  searchFeedRows,
  searchFeedSummary,
  SEARCH_FEED_KIND_FILTERS,
  SEARCH_FEED_LIMITS,
  type SearchFeedRow,
} from "./searchFeedHelpers";

function DocumentRow({
  row,
  onOpen,
}: {
  readonly row: SearchFeedRow;
  readonly onOpen: (row: SearchFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.title}>
          {row.title}
        </p>
        <p className="truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="truncate">{row.subtitle}</span>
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

export interface SearchFeedPanelProps {
  /** Optional project scope; omitted renders the workspace-wide feed. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative searchable-document feed (C302/C304/C305 follow-up), backed by
 * the `useSearchFeed` query hook so the same view works in mock and live mode.
 * Renders explicit loading, error, missing-data, empty and populated states;
 * every display value is derived in `searchFeedHelpers`. Rows deep-link to the
 * project, asset or chat route (assets scope the browser to the owning project
 * first so the selected asset is always resolvable).
 */
export function SearchFeedPanel({
  projectId,
  title = "Search documents",
  description = "Newest-first searchable projects, assets and conversations derived from the authoritative stores.",
}: SearchFeedPanelProps) {
  const [kind, setKind] = useState<SearchResultKind | "all">("all");
  const [limit, setLimit] = useState(25);
  const navigate = useUiStore((s) => s.navigate);
  const setAssetsProjectId = useUiStore((s) => s.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useSearchFeed(
    buildSearchFeedOptions(projectId, kind, limit),
  );
  const rows = searchFeedRows(data);
  const summary = searchFeedSummary(rows, data?.total);
  const generatedAt = searchFeedGeneratedAtLabel(data);

  const openDocument = (row: SearchFeedRow) => {
    const target = searchFeedNavigation(row);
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
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Document kind filter">
          <span className="text-2xs text-content-subtle">Kind</span>
          {SEARCH_FEED_KIND_FILTERS.map((filter) => (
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
        <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Document rows to show">
          <span className="text-2xs text-content-subtle">Show</span>
          {SEARCH_FEED_LIMITS.map((value) => (
            <Button
              key={value}
              variant={limit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={limit === value}
              onClick={() => setLimit(value)}
            >
              {value}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line">
        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading search documents">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load search documents"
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
              title="Document feed unavailable"
              description="No searchable-document feed could be resolved right now."
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No documents in this scope"
              description={searchFeedEmptyDescription(Boolean(projectId), kind)}
            />
          </div>
        ) : (
          <>
            <ol className="divide-y divide-line">
              {rows.map((row) => (
                <DocumentRow key={row.key} row={row} onOpen={openDocument} />
              ))}
            </ol>
            {generatedAt ? (
              <p className="border-t border-line px-4 py-2 text-2xs text-content-subtle">
                Feed generated {generatedAt}.
              </p>
            ) : null}
          </>
        )}
      </div>
    </Card>
  );
}

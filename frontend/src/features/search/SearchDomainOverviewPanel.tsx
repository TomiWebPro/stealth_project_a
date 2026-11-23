import { useState } from "react";
import { useSearchDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  searchFeedNavigation,
  type SearchFeedRow,
} from "./searchFeedHelpers";
import {
  buildSearchDomainOverviewOptions,
  DEFAULT_SEARCH_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasSearchDomainOverviewData,
  SEARCH_DOMAIN_OVERVIEW_RECENT_LIMITS,
  searchDomainOverviewEmptyDescription,
  searchDomainOverviewGeneratedAtLabel,
  searchDomainOverviewKindRows,
  searchDomainOverviewLimitChipLabel,
  searchDomainOverviewNewestLabel,
  searchDomainOverviewRecentRows,
  searchDomainOverviewStatRows,
  searchDomainOverviewSummary,
} from "./searchDomainOverviewHelpers";
import type { SearchKindRow, SearchStatsCard } from "./searchStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly SearchStatsCard[] }) {
  return (
    <section aria-label="Search overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {rows.map((row) => (
        <div key={row.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">
            {row.label}
          </p>
          <p className="mt-1 truncate text-xl font-semibold tabular-nums text-content" title={row.value}>
            {row.value}
          </p>
          <p className="mt-0.5 text-2xs text-content-muted">{row.hint}</p>
        </div>
      ))}
    </section>
  );
}

function KindRows({ rows }: { readonly rows: readonly SearchKindRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.kind} className="flex items-center gap-3">
          <span className="w-24 shrink-0">
            <Badge tone={row.tone}>{row.label}</Badge>
          </span>
          <ProgressBar value={row.fraction} label={`${row.label} share`} className="flex-1" />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">
            {row.count}
          </span>
          <span className="w-9 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.percent}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentRow({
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

export interface SearchDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative search-domain overview (C555/C558/C559 follow-up), backed by
 * the `useSearchDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope searchable-document counts and a zero-filled
 * project/asset/conversation breakdown with a bounded newest-first recent page.
 * Renders explicit loading, error, missing-data, empty and populated states;
 * every display value is derived in `searchDomainOverviewHelpers` (which reuses
 * the canonical stats/feed view models so the overview cannot drift from those
 * panels). Recent rows deep-link to the project, asset or chat route via the
 * canonical feed navigation rules (assets scope the browser to the owning
 * project first). No new route was added.
 */
export function SearchDomainOverviewPanel({
  projectId,
  title = "Search overview",
  description = "Authoritative searchable-document counts, breakdowns and the newest indexed documents.",
}: SearchDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_SEARCH_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);
  const setAssetsProjectId = useUiStore((state) => state.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useSearchDomainOverview(
    buildSearchDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = searchDomainOverviewStatRows(data);
  const kinds = searchDomainOverviewKindRows(data);
  const recent = searchDomainOverviewRecentRows(data);
  const summary = searchDomainOverviewSummary(data);
  const newest = searchDomainOverviewNewestLabel(data);
  const generatedAt = searchDomainOverviewGeneratedAtLabel(data);

  const openDocument = (row: SearchFeedRow) => {
    const target = searchFeedNavigation(row);
    if (target.assetsProjectId) setAssetsProjectId(target.assetsProjectId);
    navigate(target.route, target.params);
  };

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader
            title={title}
            description={!hasSearchDomainOverviewData(data) ? description : summary}
          />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Recent documents shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {SEARCH_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {searchDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading search overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the search overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Search overview unavailable"
            description="The authoritative search snapshot is not available right now."
          />
        ) : !hasSearchDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No documents indexed yet"
              description={searchDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <section aria-label="Documents by kind" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Documents by kind</h3>
              <KindRows rows={kinds} />
            </section>

            <section aria-label="Newest documents" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest documents
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">No documents in this page.</p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow key={row.key} row={row} onOpen={openDocument} />
                  ))}
                </ol>
              )}
            </section>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newest ? <span>Newest document {newest}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

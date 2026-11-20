import { useState } from "react";
import { useSearchFeed, useSearchOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildSearchOverviewOptions,
  buildSearchPickerOptions,
  DEFAULT_SEARCH_OVERVIEW_RECENT_LIMIT,
  hasSearchOverviewData,
  searchOverviewActiveOption,
  searchOverviewEmptyDescription,
  searchOverviewGeneratedAtLabel,
  searchOverviewIdentity,
  searchOverviewKindRows,
  searchOverviewNavigation,
  searchOverviewPickerOptions,
  searchOverviewRecentDocuments,
  searchOverviewStatRows,
  searchOverviewSummaryLabel,
  SEARCH_OVERVIEW_LIMITS,
  type SearchOverviewIdentity,
  type SearchOverviewSibling,
  type SearchOverviewStat,
} from "./searchOverviewHelpers";
import type { SearchKindRow } from "./searchStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly SearchOverviewStat[] }) {
  return (
    <section aria-label="Search document snapshot" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function IdentityHeader({ identity }: { readonly identity: SearchOverviewIdentity }) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={identity.kindTone}>{identity.kindLabel}</Badge>
        <span className="min-w-0 truncate text-sm font-semibold text-content" title={identity.title}>
          {identity.title}
        </span>
        <time className="shrink-0 text-2xs text-content-subtle">{identity.relativeTime}</time>
      </div>
      <p className="truncate text-xs text-content-muted" title={identity.subtitle}>
        {identity.subtitle}
      </p>
      <p className="text-xs text-content-muted">{identity.projectLabel}</p>
    </div>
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
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">{row.count}</span>
          <span className="w-9 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.percent}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentSiblings({ rows }: { readonly rows: readonly SearchOverviewSibling[] }) {
  return (
    <section aria-label="Recent documents in this project" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Newest documents in this project</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-content-muted">No sibling documents for this snapshot yet.</p>
      ) : (
        <ol className="divide-y divide-line">
          {rows.map((row) => (
            <li
              key={row.key}
              className={`flex items-start gap-3 px-1 py-2 ${row.isCurrent ? "bg-accent-muted" : ""}`}
              aria-current={row.isCurrent ? "true" : undefined}
            >
              <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-content" title={row.title}>
                  {row.title}
                </p>
                <p className="truncate text-2xs text-content-muted" title={row.projectName}>
                  {row.projectName} · {row.subtitle}
                </p>
              </div>
              <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.updatedAt}>
                {row.relativeTime}
              </time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export interface SearchOverviewPanelProps {
  /** Optional project scope for the picker; omitted renders the workspace-wide feed. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative single searchable-document overview (C306/C308/C309 follow-up),
 * backed by the `useSearchOverview` query hook so the same view works in mock and
 * live mode. The picker is fed by the authoritative `useSearchFeed` feed for the
 * active project scope. Renders explicit loading, error, missing-data, empty and
 * populated states; every display value is derived in `searchOverviewHelpers`.
 * Document rows deep-link to the project, asset or chat route (assets scope the
 * browser to the owning project first), reusing the canonical feed navigation.
 */
export function SearchOverviewPanel({
  projectId,
  title = "Search document overview",
  description = "Select a searchable document to inspect its identity, project index and newest siblings.",
}: SearchOverviewPanelProps) {
  const navigate = useUiStore((state) => state.navigate);
  const setAssetsProjectId = useUiStore((state) => state.setAssetsProjectId);
  const [selectedValue, setSelectedValue] = useState("");
  const [recentLimit, setRecentLimit] = useState(DEFAULT_SEARCH_OVERVIEW_RECENT_LIMIT);

  const {
    data: feed,
    isPending: feedPending,
    isError: feedError,
    error: feedErr,
    refetch: refetchFeed,
  } = useSearchFeed(buildSearchPickerOptions(projectId));

  const options = searchOverviewPickerOptions(feed);
  // Fall back to the first document when the current selection disappears (e.g.
  // the feed refreshed) without an effect fighting the query cache.
  const active = searchOverviewActiveOption(options, selectedValue);

  const { data, isPending, isError, error, refetch } = useSearchOverview(
    active?.kind ?? "project",
    active?.id ?? "",
    buildSearchOverviewOptions(recentLimit),
  );

  const identity = searchOverviewIdentity(data);
  const stats = searchOverviewStatRows(data);
  const kinds = searchOverviewKindRows(data);
  const siblings = searchOverviewRecentDocuments(data);
  const generatedAt = searchOverviewGeneratedAtLabel(data);
  const summary = searchOverviewSummaryLabel(data);
  const navigation = searchOverviewNavigation(data);

  const openDocument = () => {
    if (!navigation) return;
    if (navigation.assetsProjectId) setAssetsProjectId(navigation.assetsProjectId);
    navigate(navigation.route, navigation.params);
  };

  const picker = (
    <label className="flex items-center gap-2 text-xs text-content-muted">
      <span>Document</span>
      <select
        aria-label="Select a searchable document to inspect"
        className="h-8 max-w-96 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
        value={active?.value ?? ""}
        onChange={(event) => setSelectedValue(event.target.value)}
        disabled={options.length === 0}
      >
        {options.length === 0 ? <option value="">No search documents</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Card>
      <div className="p-4">
        <SectionHeader title={title} description={description} action={picker} />
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Sibling documents shown"
        >
          <span className="text-2xs text-content-subtle">Siblings</span>
          {SEARCH_OVERVIEW_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {value}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {feedPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading search documents">
            <Skeleton className="h-8 w-1/2" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-40" />
          </div>
        ) : feedError ? (
          <EmptyState
            title="Could not load search documents"
            description={errorMessage(feedErr)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetchFeed()}>
                Try again
              </Button>
            }
          />
        ) : options.length === 0 ? (
          <EmptyState
            title="No search documents to inspect"
            description={searchOverviewEmptyDescription(Boolean(projectId))}
          />
        ) : isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading search document overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-40" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load search document overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Overview unavailable"
            description="The authoritative snapshot for this searchable document is not available right now."
          />
        ) : !hasSearchOverviewData(data) ? (
          <EmptyState
            title="No indexed documents"
            description="This document's project has no searchable documents to summarize yet."
          />
        ) : (
          <div className="space-y-6">
            <IdentityHeader identity={identity} />
            <div className="flex flex-wrap gap-2">
              {navigation ? (
                <Button variant="secondary" size="sm" onClick={openDocument}>
                  Open document
                </Button>
              ) : null}
              {data.project_id ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate("projects", { projectId: data.project_id ?? "" })}
                >
                  Open project
                </Button>
              ) : null}
            </div>

            <StatGrid rows={stats} />

            <section aria-label="Documents by kind" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Documents by kind</h3>
              <KindRows rows={kinds} />
            </section>

            <RecentSiblings rows={siblings} />

            {generatedAt ? (
              <p className="text-2xs text-content-subtle">
                {summary} · Snapshot generated {generatedAt}.
              </p>
            ) : null}
          </div>
        )}
      </div>
    </Card>
  );
}

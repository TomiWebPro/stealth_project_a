import { useState } from "react";
import { useRetryDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { RetryFeedRow } from "./retryFeedHelpers";
import {
  buildRetryDomainOverviewOptions,
  DEFAULT_RETRY_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasRetryDomainOverviewData,
  RETRY_DOMAIN_OVERVIEW_RECENT_LIMITS,
  retryDomainOverviewEmptyDescription,
  retryDomainOverviewGeneratedAtLabel,
  retryDomainOverviewLimitChipLabel,
  retryDomainOverviewNewestLabel,
  retryDomainOverviewProjectRows,
  retryDomainOverviewRecentRows,
  retryDomainOverviewStatRows,
  retryDomainOverviewStatusRows,
  retryDomainOverviewSummary,
} from "./retryDomainOverviewHelpers";
import type {
  RetryProjectRow,
  RetryStatsCard,
  RetryStatusRow,
} from "./retryStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly RetryStatsCard[] }) {
  return (
    <section aria-label="Retry overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function StatusRows({ rows }: { readonly rows: readonly RetryStatusRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.status} className="flex items-center gap-3">
          <span className="w-24 shrink-0">
            <Badge tone={row.tone}>{row.label}</Badge>
          </span>
          <ProgressBar value={row.fraction} label={`${row.label} share`} className="flex-1" />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">
            {row.jobs}
          </span>
          <span className="w-9 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.percent}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function ProjectRows({ rows }: { readonly rows: readonly RetryProjectRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No project activity in this scope.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span className="w-24 shrink-0 truncate text-xs text-content" title={row.projectId}>
            {row.label}
          </span>
          <ProgressBar
            value={row.fraction}
            label={`${row.label} retry share`}
            className="flex-1"
          />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">
            {row.retries}
          </span>
          <span className="w-16 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.jobs} jobs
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
  readonly row: RetryFeedRow;
  readonly onOpen: (row: RetryFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.operationId}>
          {row.operationLabel}
        </p>
        <p className="truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="font-mono">{row.jobLabel}</span> · {row.attemptLabel}
        </p>
        <p className="mt-1 truncate text-xs text-content-subtle">
          <Badge tone="accent">{row.retriesLabel}</Badge>
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.retriedAt}>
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

export interface RetryDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative retry-domain overview (C552/C554/C556 follow-up), backed by the
 * `useRetryDomainOverview` query hook so the same view works in mock and live
 * mode. Combines whole-scope retry counts and zero-filled status/per-project
 * breakdowns with a bounded newest-first recent-retry page. Renders explicit
 * loading, error, missing-data, empty and populated states; every display value
 * is derived in `retryDomainOverviewHelpers` (which reuses the canonical stats/
 * feed view models so the overview cannot drift from those panels). Recent rows
 * deep-link to the existing project-detail screen (there is no per-job route).
 * No new route was added.
 */
export function RetryDomainOverviewPanel({
  projectId,
  title = "Retry overview",
  description = "Authoritative retry counts and breakdowns with the newest retried jobs.",
}: RetryDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_RETRY_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = useRetryDomainOverview(
    buildRetryDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = retryDomainOverviewStatRows(data);
  const statuses = retryDomainOverviewStatusRows(data);
  const projects = retryDomainOverviewProjectRows(data);
  const recent = retryDomainOverviewRecentRows(data);
  const summary = retryDomainOverviewSummary(data);
  const newest = retryDomainOverviewNewestLabel(data);
  const generatedAt = retryDomainOverviewGeneratedAtLabel(data);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader
            title={title}
            description={!hasRetryDomainOverviewData(data) ? description : summary}
          />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Recent retries shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {RETRY_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {retryDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading retry overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton className="h-40" />
              <Skeleton className="h-40" />
            </div>
            <Skeleton className="h-32" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the retry overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Retry overview unavailable"
            description="The authoritative retry snapshot is not available right now."
          />
        ) : !hasRetryDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No job retries yet"
              description={retryDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Retried jobs by status" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Retried jobs by status</h3>
                <StatusRows rows={statuses} />
              </section>
              <section aria-label="Retries by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Retries by project</h3>
                <ProjectRows rows={projects} />
              </section>
            </div>

            <section aria-label="Newest retries" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest retries
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">No retries in this page.</p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow
                      key={row.id}
                      row={row}
                      onOpen={(target) => navigate("projects", { projectId: target.projectId })}
                    />
                  ))}
                </ol>
              )}
            </section>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newest ? <span>Newest retry {newest}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

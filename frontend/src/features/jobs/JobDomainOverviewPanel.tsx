import { useState } from "react";
import { useJobDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { JobFeedRow } from "./jobFeedHelpers";
import {
  DEFAULT_JOB_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasJobDomainOverviewData,
  jobDomainOverviewEmptyDescription,
  jobDomainOverviewGeneratedAtLabel,
  jobDomainOverviewLimitChipLabel,
  jobDomainOverviewOperationRows,
  jobDomainOverviewRecentRows,
  jobDomainOverviewStatRows,
  jobDomainOverviewStatusRows,
  jobDomainOverviewSummary,
  JOB_DOMAIN_OVERVIEW_RECENT_LIMITS,
  buildJobDomainOverviewOptions,
} from "./jobDomainOverviewHelpers";
import type { JobOperationStatRow, JobStatsStat, JobStatusStatRow } from "./jobStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly JobStatsStat[] }) {
  return (
    <section aria-label="Job overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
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

function StatusRows({ rows }: { readonly rows: readonly JobStatusStatRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.status} className="flex items-center gap-3">
          <span className="w-20 shrink-0">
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

function OperationRows({ rows }: { readonly rows: readonly JobOperationStatRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No operations recorded yet.</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.operationId} className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-content" title={row.operationId}>
              {row.label}
            </span>
            <div className="flex items-center gap-2">
              <Badge tone="success">{`${row.succeeded} succeeded`}</Badge>
              {row.failed > 0 ? <Badge tone="danger">{`${row.failed} failed`}</Badge> : null}
              <span className="text-2xs tabular-nums text-content-subtle">{row.total} total</span>
            </div>
          </div>
          <ProgressBar value={row.successFraction} label={`${row.label} success rate`} />
          <p className="text-2xs text-content-subtle">{row.successPercent}% succeeded</p>
        </li>
      ))}
    </ul>
  );
}

function RecentRow({
  row,
  onOpen,
}: {
  readonly row: JobFeedRow;
  readonly onOpen: (row: JobFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.operationId}>
          {row.operationLabel}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="tabular-nums">{row.progressPercent}%</span> ·{" "}
          <span>{row.attemptLabel}</span>
        </p>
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

export interface JobDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative job-domain overview (C479/C481/C482 follow-up), backed by the
 * `useJobDomainOverview` query hook so the same view works in mock and live mode.
 * Combines whole-scope execution counts and zero-filled status/per-operation
 * breakdowns with a bounded newest-first recent-job page. Renders explicit
 * loading, error, missing-data, empty and populated states; every display value
 * is derived in `jobDomainOverviewHelpers` (which reuses the canonical stats/
 * feed view models so the overview cannot drift from those panels). Recent rows
 * deep-link to the existing project-detail screen.
 */
export function JobDomainOverviewPanel({
  projectId,
  title = "Job overview",
  description = "Authoritative job execution counts and breakdowns with the newest jobs across the workspace.",
}: JobDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_JOB_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = useJobDomainOverview(
    buildJobDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = jobDomainOverviewStatRows(data);
  const statuses = jobDomainOverviewStatusRows(data);
  const operations = jobDomainOverviewOperationRows(data);
  const recent = jobDomainOverviewRecentRows(data);
  const summary = jobDomainOverviewSummary(data);
  const generatedAt = jobDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Recent jobs shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {JOB_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {jobDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading job overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }, (_, index) => (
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
            title="Could not load the job overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Job overview unavailable"
            description="The authoritative job snapshot is not available right now."
          />
        ) : !hasJobDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No jobs yet"
              description={jobDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Jobs by status" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Jobs by status</h3>
                <StatusRows rows={statuses} />
              </section>
              <section aria-label="Jobs by operation" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Jobs by operation</h3>
                <OperationRows rows={operations} />
              </section>
            </div>

            <section aria-label="Newest jobs" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest jobs
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No jobs in this page.
                </p>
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

            {generatedAt ? (
              <p className="text-2xs text-content-subtle">Snapshot generated {generatedAt}.</p>
            ) : null}
          </div>
        )}
      </div>
    </Card>
  );
}

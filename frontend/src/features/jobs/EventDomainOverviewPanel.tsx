import { useState } from "react";
import { useEventDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { EventFeedRow } from "./eventFeedHelpers";
import {
  DEFAULT_EVENT_DOMAIN_OVERVIEW_RECENT_LIMIT,
  EVENT_DOMAIN_OVERVIEW_RECENT_LIMITS,
  buildEventDomainOverviewOptions,
  eventDomainOverviewEmptyDescription,
  eventDomainOverviewGeneratedAtLabel,
  eventDomainOverviewJobRows,
  eventDomainOverviewLimitChipLabel,
  eventDomainOverviewNewestLabel,
  eventDomainOverviewRecentRows,
  eventDomainOverviewStatRows,
  eventDomainOverviewSummary,
  eventDomainOverviewTypeRows,
  hasEventDomainOverviewData,
} from "./eventDomainOverviewHelpers";
import type {
  EventJobRow,
  EventStatsCard,
  EventTypeRow,
} from "./eventStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly EventStatsCard[] }) {
  return (
    <section aria-label="Event overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function TypeRows({ rows }: { readonly rows: readonly EventTypeRow[] }) {
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.type} className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Badge tone={row.tone}>{row.label}</Badge>
              <span className="text-2xs tabular-nums text-content-subtle">{row.count} events</span>
            </span>
            <span className="text-2xs tabular-nums text-content-subtle">{row.percent}%</span>
          </div>
          <ProgressBar value={row.fraction} label={`${row.label} share`} />
        </li>
      ))}
    </ul>
  );
}

function JobRows({ rows }: { readonly rows: readonly EventJobRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No jobs have emitted events yet.</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.jobId} className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-content" title={row.jobId}>
              {row.label}
            </span>
            <span className="text-2xs tabular-nums text-content-subtle">
              {row.events} events · {row.percent}%
            </span>
          </div>
          <ProgressBar value={row.fraction} label={`${row.label} event share`} />
          {row.newestLabel ? (
            <p className="text-2xs text-content-subtle">Newest {row.newestLabel}.</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function RecentRow({
  row,
  onOpen,
}: {
  readonly row: EventFeedRow;
  readonly onOpen: (row: EventFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.tone}>{row.typeLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-content" title={row.message || row.operationLabel}>
          {row.message || `${row.operationLabel} · job ${row.jobLabel}`}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · {row.jobLabel} · #{row.seq}
          {row.statusLabel ? ` · ${row.statusLabel}` : ""}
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

export interface EventDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative event-domain overview (C534/C535/C536 follow-up), backed by the
 * `useEventDomainOverview` query hook so the same view works in mock and live
 * mode. Combines whole-scope event counts and zero-filled type/per-job
 * breakdowns with a bounded newest-first recent-event page. Renders explicit
 * loading, error, missing-data, empty and populated states; every display value
 * is derived in `eventDomainOverviewHelpers` (which reuses the canonical stats/
 * feed view models so the overview cannot drift from those panels). Recent rows
 * deep-link to the existing project-detail screen. No new route was added.
 */
export function EventDomainOverviewPanel({
  projectId,
  title = "Event overview",
  description = "Authoritative job event counts and breakdowns with the newest events across the workspace.",
}: EventDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_EVENT_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = useEventDomainOverview(
    buildEventDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = eventDomainOverviewStatRows(data);
  const types = eventDomainOverviewTypeRows(data);
  const jobs = eventDomainOverviewJobRows(data);
  const recent = eventDomainOverviewRecentRows(data);
  const summary = eventDomainOverviewSummary(data);
  const newest = eventDomainOverviewNewestLabel(data);
  const generatedAt = eventDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Recent events shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {EVENT_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {eventDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading event overview">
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
            title="Could not load the event overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Event overview unavailable"
            description="The authoritative event snapshot is not available right now."
          />
        ) : !hasEventDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No job events yet"
              description={eventDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Events by type" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Events by type</h3>
                <TypeRows rows={types} />
              </section>
              <section aria-label="Events by job" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Events by job</h3>
                <JobRows rows={jobs} />
              </section>
            </div>

            <section aria-label="Newest events" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest events
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No events in this page.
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

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newest ? <span>Newest event {newest}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

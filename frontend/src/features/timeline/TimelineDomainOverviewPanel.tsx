import { useState } from "react";
import { useProjects, useTimelineDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { TimelineKind } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildTimelineDomainOverviewOptions,
  DEFAULT_TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasTimelineDomainOverviewData,
  TIMELINE_DOMAIN_OVERVIEW_KIND_FILTERS,
  TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMITS,
  timelineDomainOverviewEmptyDescription,
  timelineDomainOverviewGeneratedAtLabel,
  timelineDomainOverviewKindChipLabel,
  timelineDomainOverviewKindRows,
  timelineDomainOverviewLimitChipLabel,
  timelineDomainOverviewNavigation,
  timelineDomainOverviewNewestLabel,
  timelineDomainOverviewProjectRows,
  timelineDomainOverviewRecentRows,
  timelineDomainOverviewStatRows,
  timelineDomainOverviewSummary,
} from "./timelineDomainOverviewHelpers";
import type {
  TimelineKindStatRow,
  TimelineProjectStatRow,
  TimelineStatsCard,
} from "./timelineStatsHelpers";
import type { TimelineRow } from "./timelineHelpers";

function StatGrid({ rows }: { readonly rows: readonly TimelineStatsCard[] }) {
  return (
    <section aria-label="Timeline overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function KindRows({ rows }: { readonly rows: readonly TimelineKindStatRow[] }) {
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

function ProjectRows({ rows }: { readonly rows: readonly TimelineProjectStatRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No projects in this scope.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span
            className="w-28 shrink-0 truncate text-xs text-content-muted"
            title={row.projectId}
          >
            {row.label}
          </span>
          <ProgressBar value={row.fraction} label={`${row.label} entry share`} className="flex-1" />
          <span className="w-16 shrink-0 text-right text-xs tabular-nums text-content">
            {row.entries} {row.entries === 1 ? "entry" : "entries"}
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
  readonly row: TimelineRow;
  readonly onOpen: (row: TimelineRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.tone}>{row.kindLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.label}>
          {row.label}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.detail}>
          {row.detail}
        </p>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.occurredAt}>
        {row.relativeTime}
      </time>
      <Button variant="secondary" size="sm" onClick={() => onOpen(row)}>
        Open
      </Button>
    </li>
  );
}

export interface TimelineDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative timeline-domain overview (C570/C571/C572 follow-up), backed by
 * the `useTimelineDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope entry/project totals, zero-filled kind/project
 * breakdowns and newest-entry recency with a bounded newest-first recent-entry
 * page. Renders explicit loading, error, missing-data, empty and populated
 * states; every display value is derived in `timelineDomainOverviewHelpers`
 * (which reuses the canonical timeline feed/stats view models so the overview
 * cannot drift from those panels). Recent rows open their entity's existing
 * route (assets scope their browser to the owning project first); no new route
 * was added.
 */
export function TimelineDomainOverviewPanel({
  projectId,
  title = "Timeline overview dashboard",
  description = "Authoritative timeline counts, breakdowns and the newest entries across the workspace.",
}: TimelineDomainOverviewPanelProps) {
  const [kind, setKind] = useState<TimelineKind | "all">("all");
  const [recentLimit, setRecentLimit] = useState(DEFAULT_TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);
  const setAssetsProjectId = useUiStore((state) => state.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useTimelineDomainOverview(
    buildTimelineDomainOverviewOptions(projectId, kind, recentLimit),
  );
  const projectNames: Record<string, string> = {};
  for (const project of useProjects().data ?? []) projectNames[project.id] = project.name;

  const rows = timelineDomainOverviewStatRows(data);
  const kinds = timelineDomainOverviewKindRows(data);
  const projects = timelineDomainOverviewProjectRows(data, projectNames);
  const recent = timelineDomainOverviewRecentRows(data);
  const summary = timelineDomainOverviewSummary(data);
  const newest = timelineDomainOverviewNewestLabel(data);
  const generatedAt = timelineDomainOverviewGeneratedAtLabel(data);

  const openEntry = (row: TimelineRow) => {
    const target = timelineDomainOverviewNavigation(row);
    if (target.assetsProjectId) setAssetsProjectId(target.assetsProjectId);
    navigate(target.route, target.params);
  };

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader
            title={title}
            description={hasTimelineDomainOverviewData(data) ? summary : description}
          />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div
          className="mt-3 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter timeline overview by kind"
        >
          {TIMELINE_DOMAIN_OVERVIEW_KIND_FILTERS.map((filter) => (
            <Button
              key={filter.value}
              variant={kind === filter.value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={kind === filter.value}
              onClick={() => setKind(filter.value)}
            >
              {timelineDomainOverviewKindChipLabel(filter.value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Recent timeline entries shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {timelineDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading timeline overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton className="h-48" />
              <Skeleton className="h-48" />
            </div>
            <Skeleton className="h-32" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the timeline overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Timeline overview unavailable"
            description="The authoritative timeline snapshot is not available right now."
          />
        ) : !hasTimelineDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No timeline activity in this scope"
              description={timelineDomainOverviewEmptyDescription(Boolean(projectId), kind !== "all")}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Entries by kind" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Entries by kind</h3>
                <KindRows rows={kinds} />
              </section>
              <section aria-label="Timeline by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Timeline by project</h3>
                <ProjectRows rows={projects} />
              </section>
            </div>

            <section aria-label="Newest timeline entries" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest timeline entries
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No entries in this page.
                </p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow key={row.key} row={row} onOpen={openEntry} />
                  ))}
                </ol>
              )}
            </section>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newest ? <span>Newest entry {newest}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

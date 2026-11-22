import { useState } from "react";
import { useActivityDomainOverview, useProjects } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { ActivityFeedItem } from "./activityHelpers";
import {
  ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMITS,
  activityDomainOverviewEmptyDescription,
  activityDomainOverviewGeneratedAtLabel,
  activityDomainOverviewKindRows,
  activityDomainOverviewLimitChipLabel,
  activityDomainOverviewProjectRows,
  activityDomainOverviewRecentRows,
  activityDomainOverviewStatRows,
  activityDomainOverviewSummary,
  buildActivityDomainOverviewOptions,
  DEFAULT_ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasActivityDomainOverviewData,
} from "./activityDomainOverviewHelpers";
import type { ActivityKindRow, ActivityProjectRow, ActivityStatsCard } from "./activityStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly ActivityStatsCard[] }) {
  return (
    <section aria-label="Activity overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function KindRows({ rows }: { readonly rows: readonly ActivityKindRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.kind} className="flex items-center gap-3">
          <span className="w-16 shrink-0">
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

function ProjectRows({ rows }: { readonly rows: readonly ActivityProjectRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-xs text-content-muted" title={row.projectId}>
            {row.label}
          </span>
          <span className="flex shrink-0 gap-1">
            <Badge tone="info">{`${row.events} events`}</Badge>
            <Badge tone="success">{`${row.participants} actors`}</Badge>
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
  readonly row: ActivityFeedItem;
  readonly onOpen: (projectId: string) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.tone}>{row.kindLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-content" title={row.label}>
          {row.label}
        </p>
        <p className="truncate text-xs text-content-muted" title={row.detail}>
          {row.detail}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <div className="mt-1 flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => onOpen(row.projectId)}>
            Open
          </Button>
        </div>
      </div>
    </li>
  );
}

export interface ActivityDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative activity-domain overview (C513/C515/C516 follow-up), backed by
 * the `useActivityDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope event/participant counts and zero-filled
 * per-kind/per-project breakdowns with a bounded newest-first recent-event page.
 * Renders explicit loading, error, missing-data, empty and populated states;
 * every display value is derived in `activityDomainOverviewHelpers` (which reuses
 * the canonical stats/feed view models so the overview cannot drift from those
 * panels). Recent rows deep-link to the existing project-detail route; no new
 * route is added.
 */
export function ActivityDomainOverviewPanel({
  projectId,
  title = "Activity overview",
  description = "Authoritative event counts and breakdowns with the newest events across the workspace.",
}: ActivityDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = useActivityDomainOverview(
    buildActivityDomainOverviewOptions(projectId, recentLimit),
  );

  const projectNames: Record<string, string> = {};
  for (const project of useProjects().data ?? []) projectNames[project.id] = project.name;

  const rows = activityDomainOverviewStatRows(data);
  const kinds = activityDomainOverviewKindRows(data);
  const projects = activityDomainOverviewProjectRows(data, projectNames);
  const recent = activityDomainOverviewRecentRows(data);
  const summary = activityDomainOverviewSummary(data);
  const generatedAt = activityDomainOverviewGeneratedAtLabel(data);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={rows[0]?.value === "0" ? description : summary} />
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
          {ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {activityDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading activity overview">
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
            title="Could not load the activity overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Activity overview unavailable"
            description="The authoritative activity snapshot is not available right now."
          />
        ) : !hasActivityDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No activity yet"
              description={activityDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Events by kind" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Events by kind</h3>
                <KindRows rows={kinds} />
              </section>
              <section aria-label="Activity by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Activity by project</h3>
                {projects.length === 0 ? (
                  <p className="text-xs text-content-muted">No projects in this scope.</p>
                ) : (
                  <ProjectRows rows={projects} />
                )}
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
                      onOpen={(targetProjectId) => navigate("projects", { projectId: targetProjectId })}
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

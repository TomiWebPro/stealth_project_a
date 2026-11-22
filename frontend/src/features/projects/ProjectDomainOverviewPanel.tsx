import { useState } from "react";
import { useProjectDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  DEFAULT_PROJECT_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasProjectDomainOverviewData,
  PROJECT_DOMAIN_OVERVIEW_RECENT_LIMITS,
  projectDomainOverviewAverageRows,
  projectDomainOverviewDomainRows,
  projectDomainOverviewEmptyDescription,
  projectDomainOverviewGeneratedAtLabel,
  projectDomainOverviewLifecycleRows,
  projectDomainOverviewLimitChipLabel,
  projectDomainOverviewRecentRows,
  projectDomainOverviewStatRows,
  projectDomainOverviewSummary,
  buildProjectDomainOverviewOptions,
} from "./projectDomainOverviewHelpers";
import type { ProjectAverageRow, ProjectDomainRow, ProjectLifecycleRow, ProjectStatsStat } from "./projectStatsHelpers";
import type { ProjectFeedRow } from "./projectFeedHelpers";

function StatGrid({ rows }: { readonly rows: readonly ProjectStatsStat[] }) {
  return (
    <section aria-label="Project overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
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

function LifecycleRows({ rows }: { readonly rows: readonly ProjectLifecycleRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.lifecycle} className="flex items-center gap-3">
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

function AcrossProjects({
  domains,
  averages,
}: {
  readonly domains: readonly ProjectDomainRow[];
  readonly averages: readonly ProjectAverageRow[];
}) {
  return (
    <section aria-label="Across projects" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Across projects</h3>
      <ul className="space-y-2">
        {domains.map((row) => (
          <li key={row.key} className="flex items-center justify-between gap-3">
            <span className="text-xs text-content-muted">
              {row.label}
              <span className="ml-1 text-2xs text-content-subtle">· {row.hint}</span>
            </span>
            <span className="text-sm font-medium tabular-nums text-content">{row.value}</span>
          </li>
        ))}
      </ul>
      <ul className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
        {averages.map((row) => (
          <li key={row.key}>
            <Badge tone="info">{`${row.label}: ${row.value}`}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RecentRow({
  row,
  onOpen,
}: {
  readonly row: ProjectFeedRow;
  readonly onOpen: (row: ProjectFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.lifecycleTone}>{row.lifecycleLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.name}>
          {row.name}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.orgName}>
          {row.orgName} · <span>{row.descriptionLabel}</span>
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

export interface ProjectDomainOverviewPanelProps {
  /** Optional organization scope; omitted renders the workspace-wide overview. */
  readonly orgId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative project-domain overview (C483/C485/C486 follow-up), backed by the
 * `useProjectDomainOverview` query hook so the same view works in mock and live
 * mode. Combines whole-scope portfolio counts and zero-filled lifecycle/cross-
 * domain breakdowns with a bounded newest-first recent-project page. Renders
 * explicit loading, error, missing-data, empty and populated states; every
 * display value is derived in `projectDomainOverviewHelpers` (which reuses the
 * canonical `projectStatsHelpers`/`projectFeedHelpers` view models so the
 * overview cannot drift from those panels). Recent rows deep-link to the
 * existing project-detail screen. The scope is organization-wide (the endpoint
 * takes `org_id`, not `project_id`), so there is no project-detail variant.
 */
export function ProjectDomainOverviewPanel({
  orgId,
  title = "Project overview",
  description = "Authoritative portfolio counts and breakdowns with the newest projects across the workspace.",
}: ProjectDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_PROJECT_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = useProjectDomainOverview(
    buildProjectDomainOverviewOptions(orgId, recentLimit),
  );

  const rows = projectDomainOverviewStatRows(data);
  const lifecycles = projectDomainOverviewLifecycleRows(data);
  const domains = projectDomainOverviewDomainRows(data);
  const averages = projectDomainOverviewAverageRows(data);
  const recent = projectDomainOverviewRecentRows(data);
  const summary = projectDomainOverviewSummary(data);
  const generatedAt = projectDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Recent projects shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {PROJECT_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {projectDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading project overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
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
            title="Could not load the project overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Project overview unavailable"
            description="The authoritative project snapshot is not available right now."
          />
        ) : !hasProjectDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No projects yet"
              description={projectDomainOverviewEmptyDescription(Boolean(orgId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Projects by lifecycle" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Projects by lifecycle</h3>
                <LifecycleRows rows={lifecycles} />
              </section>
              <AcrossProjects domains={domains} averages={averages} />
            </div>

            <section aria-label="Newest projects" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest projects
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No projects in this page.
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

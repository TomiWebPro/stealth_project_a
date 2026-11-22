import { useState } from "react";
import { useOrchestrationOverview, useProjects } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { OrchestrationFeedKind } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildOrchestrationOverviewOptions,
  DEFAULT_ORCHESTRATION_OVERVIEW_RECENT_LIMIT,
  hasOrchestrationOverviewData,
  ORCHESTRATION_OVERVIEW_KIND_FILTERS,
  ORCHESTRATION_OVERVIEW_RECENT_LIMITS,
  orchestrationOverviewEmptyDescription,
  orchestrationOverviewGeneratedAtLabel,
  orchestrationOverviewKindChipLabel,
  orchestrationOverviewLimitChipLabel,
  orchestrationOverviewNewestSignalLabel,
  orchestrationOverviewProjectRows,
  orchestrationOverviewRecentRows,
  orchestrationOverviewStageRows,
  orchestrationOverviewStatRows,
  orchestrationOverviewSummary,
} from "./orchestrationOverviewHelpers";
import type { OrchestrationFeedRow } from "./orchestrationFeedHelpers";
import type {
  OrchestrationProjectRow,
  OrchestrationStageRow,
  OrchestrationStatsCard,
} from "./orchestrationStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly OrchestrationStatsCard[] }) {
  return (
    <section aria-label="Orchestration overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function StageRows({ rows }: { readonly rows: readonly OrchestrationStageRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.stage} className="flex items-center gap-3">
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

function ProjectRows({ rows }: { readonly rows: readonly OrchestrationProjectRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No projects have orchestration activity yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-xs text-content-muted" title={row.projectId}>
            {row.label}
          </span>
          <span className="flex shrink-0 gap-1">
            <Badge tone="info">{`${row.plans} plans`}</Badge>
            <Badge tone="success">{`${row.runs} runs`}</Badge>
          </span>
          <span className="ml-auto text-2xs tabular-nums text-content-subtle">
            {row.activity} signals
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
  readonly row: OrchestrationFeedRow;
  readonly onOpen: (row: OrchestrationFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="flex shrink-0 flex-col items-start gap-1">
        <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
        {row.stageTone ? <Badge tone={row.stageTone}>{row.stageLabel}</Badge> : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.detailLabel}>
          {row.detailLabel} <span className="font-mono text-xs text-content-muted">({row.shortId})</span>
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · {row.countsLabel}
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

export interface OrchestrationOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative orchestration-domain overview (C470/C472/C473 follow-up),
 * backed by the `useOrchestrationOverview` query hook so the same view works in
 * mock and live mode. Combines whole-scope counts and zero-filled lifecycle/
 * per-project breakdowns with a bounded newest-first recent plan/run page.
 * Renders explicit loading, error, missing-data, empty and populated states;
 * every display value is derived in `orchestrationOverviewHelpers` (which reuses
 * the canonical stats/feed view models so the overview cannot drift from those
 * panels). Recent rows deep-link to the existing project-detail screen.
 */
export function OrchestrationOverviewPanel({
  projectId,
  title = "Orchestration overview",
  description = "Authoritative orchestration counts and breakdowns with the newest plans and runs across the workspace.",
}: OrchestrationOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_ORCHESTRATION_OVERVIEW_RECENT_LIMIT);
  const [kind, setKind] = useState<OrchestrationFeedKind | undefined>(undefined);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = useOrchestrationOverview(
    buildOrchestrationOverviewOptions(projectId, kind, recentLimit),
  );

  const projectNames: Record<string, string> = {};
  for (const project of useProjects().data ?? []) projectNames[project.id] = project.name;

  const rows = orchestrationOverviewStatRows(data);
  const stages = orchestrationOverviewStageRows(data);
  const projects = orchestrationOverviewProjectRows(data, projectNames);
  const recent = orchestrationOverviewRecentRows(data);
  const summary = orchestrationOverviewSummary(data);
  const newestSignal = orchestrationOverviewNewestSignalLabel(data);
  const generatedAt = orchestrationOverviewGeneratedAtLabel(data);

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
          aria-label="Orchestration record kind filter"
        >
          <span className="text-2xs text-content-subtle">Kind</span>
          {ORCHESTRATION_OVERVIEW_KIND_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={kind === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
            >
              {orchestrationOverviewKindChipLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Recent plans and runs shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {ORCHESTRATION_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {orchestrationOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading orchestration overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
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
            title="Could not load the orchestration overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Orchestration overview unavailable"
            description="The authoritative orchestration snapshot is not available right now."
          />
        ) : !hasOrchestrationOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No orchestration activity yet"
              description={orchestrationOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Runs by lifecycle stage" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Runs by lifecycle stage</h3>
                <StageRows rows={stages} />
              </section>
              <section aria-label="Activity by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Activity by project</h3>
                <ProjectRows rows={projects} />
              </section>
            </div>

            <section aria-label="Newest orchestration activity" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest plans and runs
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No recent plans or runs in this page.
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
              {newestSignal ? <span>Newest plan or run {newestSignal}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

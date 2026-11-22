import { useState } from "react";
import { usePipelineOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildPipelineOverviewOptions,
  DEFAULT_PIPELINE_OVERVIEW_RECENT_LIMIT,
  hasPipelineOverviewData,
  PIPELINE_OVERVIEW_RECENT_LIMITS,
  pipelineOverviewEmptyDescription,
  pipelineOverviewGeneratedAtLabel,
  pipelineOverviewKindRows,
  pipelineOverviewLimitChipLabel,
  pipelineOverviewNewestChainLabel,
  pipelineOverviewProjectRows,
  pipelineOverviewRecentRows,
  pipelineOverviewStatRows,
  pipelineOverviewSummary,
} from "./pipelineOverviewHelpers";
import type { PipelineFeedRow } from "./pipelineFeedHelpers";
import type {
  PipelineKindRow,
  PipelineProjectRow,
  PipelineStat,
} from "./pipelineStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly PipelineStat[] }) {
  return (
    <section aria-label="Pipeline overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function KindRows({ rows }: { readonly rows: readonly PipelineKindRow[] }) {
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.kind} className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Badge tone={row.tone}>{row.label}</Badge>
              <span className="text-2xs tabular-nums text-content-subtle">{row.chains} chains</span>
            </span>
            <span className="flex items-center gap-2 text-2xs tabular-nums text-content-subtle">
              <span>{row.jobs} jobs</span>
              <span aria-hidden="true">·</span>
              <span>{row.assets} assets</span>
            </span>
          </div>
          <ProgressBar value={row.fraction} label={`${row.label} chain share`} />
          <p className="text-2xs text-content-subtle">{row.percent}% of chains</p>
        </li>
      ))}
    </ul>
  );
}

function ProjectRows({ rows }: { readonly rows: readonly PipelineProjectRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No projects have pipeline chains yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span className="w-20 shrink-0 truncate text-xs text-content" title={row.projectId}>
            {row.label}
          </span>
          <ProgressBar value={row.fraction} label={`Project ${row.label} chain share`} className="flex-1" />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">{row.chains}</span>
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
  readonly row: PipelineFeedRow;
  readonly onOpen: (row: PipelineFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.chainId}>
          {row.kindLabel} chain <span className="font-mono text-xs text-content-muted">({row.shortChainId})</span>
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

/**
 * Authoritative production-pipeline domain overview (C466/C468/C469 follow-up),
 * backed by the `usePipelineOverview` query hook so the same view works in mock
 * and live mode. Combines whole-scope counts and zero-filled per-kind/per-project
 * breakdowns with a bounded newest-first recent-chain page. Renders explicit
 * loading, error, missing-data, empty and populated states; every display value
 * is derived in `pipelineOverviewHelpers` (which reuses the canonical stats/feed
 * view models so the overview cannot drift from those panels). Recent rows
 * deep-link to the existing project-detail screen.
 */
export function PipelineOverviewPanel({
  projectId,
  title = "Production pipeline overview",
  description = "Authoritative pipeline counts and breakdowns with the newest chains across the workspace.",
}: {
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_PIPELINE_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = usePipelineOverview(
    buildPipelineOverviewOptions(projectId, recentLimit),
  );

  const rows = pipelineOverviewStatRows(data);
  const kinds = pipelineOverviewKindRows(data);
  const projects = pipelineOverviewProjectRows(data);
  const recent = pipelineOverviewRecentRows(data);
  const summary = pipelineOverviewSummary(data);
  const newestChain = pipelineOverviewNewestChainLabel(data);
  const generatedAt = pipelineOverviewGeneratedAtLabel(data);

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
          aria-label="Recent chains shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {PIPELINE_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {pipelineOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading production pipeline overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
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
            title="Could not load the production pipeline overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Pipeline overview unavailable"
            description="The authoritative pipeline snapshot is not available right now."
          />
        ) : !hasPipelineOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No pipeline chains yet"
              description={pipelineOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Chains by pipeline kind" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Chains by kind</h3>
                <KindRows rows={kinds} />
              </section>
              <section aria-label="Chains by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Chains by project</h3>
                <ProjectRows rows={projects} />
              </section>
            </div>

            <section aria-label="Newest pipeline chains" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest chains
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No recent chains in this page.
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
              {newestChain ? <span>Newest chain {newestChain}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

import { useState } from "react";
import { useLineageDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { LineageFeedRow } from "./lineageFeedHelpers";
import {
  buildLineageDomainOverviewOptions,
  DEFAULT_LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasLineageDomainOverviewData,
  LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMITS,
  lineageDomainOverviewEmptyDescription,
  lineageDomainOverviewGeneratedAtLabel,
  lineageDomainOverviewLimitChipLabel,
  lineageDomainOverviewNewestLabel,
  lineageDomainOverviewProjectRows,
  lineageDomainOverviewRecentRows,
  lineageDomainOverviewStatRows,
  lineageDomainOverviewSummary,
  lineageDomainOverviewTypeRows,
} from "./lineageDomainOverviewHelpers";
import type {
  LineageProjectRow,
  LineageStat,
  LineageTypeRow,
} from "./lineageStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly LineageStat[] }) {
  return (
    <section aria-label="Lineage overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function TypeRows({ rows }: { readonly rows: readonly LineageTypeRow[] }) {
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.type} className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Badge tone={row.tone}>{row.label}</Badge>
              <span className="text-2xs tabular-nums text-content-subtle">{row.count} links</span>
            </span>
            <span className="text-2xs tabular-nums text-content-subtle">{row.percent}%</span>
          </div>
          <ProgressBar value={row.fraction} label={`${row.label} share`} />
        </li>
      ))}
    </ul>
  );
}

function ProjectRows({ rows }: { readonly rows: readonly LineageProjectRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No projects have asset relationships yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span className="w-20 shrink-0 truncate text-xs text-content" title={row.projectId}>
            {row.label}
          </span>
          <ProgressBar value={row.fraction} label={`Project ${row.label} link share`} className="flex-1" />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">
            {row.relationships}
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
  onOpenProject,
  onOpenSource,
  onOpenTarget,
}: {
  readonly row: LineageFeedRow;
  readonly onOpenProject: (row: LineageFeedRow) => void;
  readonly onOpenSource: (row: LineageFeedRow) => void;
  readonly onOpenTarget: (row: LineageFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.typeTone}>{row.typeLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-content" title={`${row.fromAssetName} → ${row.toAssetName}`}>
          {row.fromAssetName} <span aria-hidden="true">→</span> {row.toAssetName}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <time className="text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <Button variant="secondary" size="sm" onClick={() => onOpenProject(row)}>
          Project
        </Button>
        {row.hasTarget ? (
          <Button variant="secondary" size="sm" onClick={() => onOpenTarget(row)}>
            Target
          </Button>
        ) : null}
        <Button variant="secondary" size="sm" onClick={() => onOpenSource(row)}>
          Source
        </Button>
      </div>
    </li>
  );
}

export interface LineageDomainOverviewPanelProps {
  /** Optional project scope; omitted describes the whole workspace. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative lineage-domain overview (C525/C527/C528 follow-up), backed by
 * the `useLineageDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope relationship metrics and zero-filled
 * type/project breakdowns with a bounded newest-first recent-link page. Renders
 * explicit loading, error, missing-data, empty and populated states; every
 * display value is derived in `lineageDomainOverviewHelpers` (which reuses the
 * canonical stats/feed view models so the overview cannot drift from those
 * panels). Recent rows deep-link to the existing project and asset screens,
 * scoping the assets browser to the row's project before selecting an endpoint.
 * No new route was added.
 */
export function LineageDomainOverviewPanel({
  projectId,
  title = "Asset lineage overview",
  description = "Authoritative relationship metrics, breakdowns and the newest asset links across the workspace.",
}: LineageDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);
  const setAssetsProjectId = useUiStore((state) => state.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useLineageDomainOverview(
    buildLineageDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = lineageDomainOverviewStatRows(data);
  const types = lineageDomainOverviewTypeRows(data);
  const projects = lineageDomainOverviewProjectRows(data);
  const recent = lineageDomainOverviewRecentRows(data);
  const summary = lineageDomainOverviewSummary(data);
  const newest = lineageDomainOverviewNewestLabel(data);
  const generatedAt = lineageDomainOverviewGeneratedAtLabel(data);

  const openAsset = (assetId: string, scopeProjectId: string) => {
    setAssetsProjectId(scopeProjectId);
    navigate("assets", { assetId });
  };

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
          aria-label="Recent links shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {lineageDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading asset lineage overview">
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
            title="Could not load the asset lineage overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Lineage overview unavailable"
            description="The authoritative lineage snapshot is not available right now."
          />
        ) : !hasLineageDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No asset relationships yet"
              description={lineageDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Relationships by type" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Links by type</h3>
                <TypeRows rows={types} />
              </section>
              <section aria-label="Relationships by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Links by project</h3>
                <ProjectRows rows={projects} />
              </section>
            </div>

            <section aria-label="Newest asset relationships" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest links
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No recent relationships in this page.
                </p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow
                      key={row.id}
                      row={row}
                      onOpenProject={(target) => navigate("projects", { projectId: target.projectId })}
                      onOpenSource={(target) => openAsset(target.fromAssetId, target.projectId)}
                      onOpenTarget={(target) => openAsset(target.toAssetId, target.projectId)}
                    />
                  ))}
                </ol>
              )}
            </section>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newest ? <span>Newest link {newest}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

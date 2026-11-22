import { useState } from "react";
import { useVersionDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildVersionDomainOverviewOptions,
  DEFAULT_VERSION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasVersionDomainOverviewData,
  VERSION_DOMAIN_OVERVIEW_RECENT_LIMITS,
  versionDomainOverviewEmptyDescription,
  versionDomainOverviewGeneratedAtLabel,
  versionDomainOverviewLimitChipLabel,
  versionDomainOverviewProjectRows,
  versionDomainOverviewRecentRows,
  versionDomainOverviewStatRows,
  versionDomainOverviewSummary,
  versionDomainOverviewVersionRows,
  type VersionDomainBreakdownRow,
} from "./versionDomainOverviewHelpers";
import type { VersionFeedRow } from "./versionFeedHelpers";
import type { VersionStatsCard } from "./versionStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly VersionStatsCard[] }) {
  return (
    <section aria-label="Version overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function BreakdownRows({ rows }: { readonly rows: readonly VersionDomainBreakdownRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.key} className="flex items-center gap-3">
          <span className="w-20 shrink-0">
            <Badge tone="neutral">{row.label}</Badge>
          </span>
          <ProgressBar value={row.fraction} label={`${row.label} share`} className="flex-1" />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">
            {row.count}
          </span>
          <span className="w-9 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.percent}%
          </span>
          <span className="hidden w-24 shrink-0 truncate text-right text-2xs text-content-subtle sm:block" title={row.detail}>
            {row.detail}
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
  readonly row: VersionFeedRow;
  readonly onOpen: (row: VersionFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="flex shrink-0 flex-col items-start gap-1">
        <Badge tone="info">{row.versionLabel}</Badge>
        <Badge tone={row.typeTone}>{row.assetType}</Badge>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.assetName}>
          {row.assetName}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span title={row.creatorId}>{row.creatorLabel}</span>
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

export interface VersionDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative version-domain overview (C496/C498/C499 follow-up), backed by
 * the `useVersionDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope version counts and zero-filled version/project
 * breakdowns with a bounded newest-first recent-version page. Renders explicit
 * loading, error, missing-data, empty and populated states; every display value
 * is derived in `versionDomainOverviewHelpers` (which reuses the canonical
 * stats/feed view models so the overview cannot drift from those panels). Recent
 * rows deep-link to the asset detail panel, scoping the assets browser to the
 * row's project first so the selected asset is always resolvable. No new route
 * is added.
 */
export function VersionDomainOverviewPanel({
  projectId,
  title = "Version overview",
  description = "Authoritative version counts and breakdowns with the newest asset versions across the workspace.",
}: VersionDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_VERSION_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);
  const setAssetsProjectId = useUiStore((state) => state.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useVersionDomainOverview(
    buildVersionDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = versionDomainOverviewStatRows(data);
  const versions = versionDomainOverviewVersionRows(data);
  const projects = versionDomainOverviewProjectRows(data);
  const recent = versionDomainOverviewRecentRows(data);
  const summary = versionDomainOverviewSummary(data);
  const generatedAt = versionDomainOverviewGeneratedAtLabel(data);

  const openAsset = (row: VersionFeedRow) => {
    setAssetsProjectId(row.projectId);
    navigate("assets", { assetId: row.assetId });
  };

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
          aria-label="Recent versions shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {VERSION_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {versionDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading version overview">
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
            title="Could not load the version overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Version overview unavailable"
            description="The authoritative version snapshot is not available right now."
          />
        ) : !hasVersionDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No asset versions yet"
              description={versionDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Versions by number" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Versions by number</h3>
                <BreakdownRows rows={versions} />
              </section>
              <section aria-label="Versions by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Versions by project</h3>
                <BreakdownRows rows={projects} />
              </section>
            </div>

            <section aria-label="Newest versions" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest versions
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No versions in this page.
                </p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow key={row.id} row={row} onOpen={openAsset} />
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

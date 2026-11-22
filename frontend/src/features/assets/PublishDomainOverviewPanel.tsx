import { useState } from "react";
import { usePublishDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { PublishFeedRow } from "./publishFeedHelpers";
import {
  buildPublishDomainOverviewOptions,
  DEFAULT_PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasPublishDomainOverviewData,
  PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMITS,
  publishDomainOverviewEmptyDescription,
  publishDomainOverviewGeneratedAtLabel,
  publishDomainOverviewLimitChipLabel,
  publishDomainOverviewProjectRows,
  publishDomainOverviewRecentRows,
  publishDomainOverviewStatRows,
  publishDomainOverviewSummary,
  publishDomainOverviewVersionRows,
  type PublishDomainBreakdownRow,
} from "./publishDomainOverviewHelpers";
import type { PublishStatsCard } from "./publishStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly PublishStatsCard[] }) {
  return (
    <section aria-label="Publish overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function BreakdownRows({ rows }: { readonly rows: readonly PublishDomainBreakdownRow[] }) {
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
  readonly row: PublishFeedRow;
  readonly onOpen: (row: PublishFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.typeTone}>{row.assetType}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.assetName}>
          {row.assetName}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="tabular-nums">{row.versionLabel}</span> ·{" "}
          <span className="tabular-nums">{row.sizeLabel}</span>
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

export interface PublishDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative publish-domain overview (C492/C494/C495 follow-up), backed by
 * the `usePublishDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope publish counts and zero-filled version/project
 * breakdowns with a bounded newest-first recent-publication page. Renders
 * explicit loading, error, missing-data, empty and populated states; every
 * display value is derived in `publishDomainOverviewHelpers` (which reuses the
 * canonical stats/feed view models so the overview cannot drift from those
 * panels). Recent rows deep-link to the asset detail panel, scoping the assets
 * browser to the row's project first so the selected asset is always resolvable.
 */
export function PublishDomainOverviewPanel({
  projectId,
  title = "Publish overview",
  description = "Authoritative publish counts and breakdowns with the newest publications across the workspace.",
}: PublishDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);
  const setAssetsProjectId = useUiStore((state) => state.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = usePublishDomainOverview(
    buildPublishDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = publishDomainOverviewStatRows(data);
  const versions = publishDomainOverviewVersionRows(data);
  const projects = publishDomainOverviewProjectRows(data);
  const recent = publishDomainOverviewRecentRows(data);
  const summary = publishDomainOverviewSummary(data);
  const generatedAt = publishDomainOverviewGeneratedAtLabel(data);

  const openAsset = (row: PublishFeedRow) => {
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
          aria-label="Recent publications shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {publishDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading publish overview">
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
            title="Could not load the publish overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Publish overview unavailable"
            description="The authoritative publish snapshot is not available right now."
          />
        ) : !hasPublishDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No published deliverables yet"
              description={publishDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Publications by version" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Publications by version</h3>
                <BreakdownRows rows={versions} />
              </section>
              <section aria-label="Published by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Published by project</h3>
                <BreakdownRows rows={projects} />
              </section>
            </div>

            <section aria-label="Newest publications" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest publications
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No publications in this page.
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

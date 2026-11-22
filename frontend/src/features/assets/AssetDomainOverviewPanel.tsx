import { useState } from "react";
import { useAssetDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  ASSET_DOMAIN_OVERVIEW_RECENT_LIMITS,
  assetDomainOverviewEmptyDescription,
  assetDomainOverviewGeneratedAtLabel,
  assetDomainOverviewLimitChipLabel,
  assetDomainOverviewNewestSignalLabel,
  assetDomainOverviewRecentRows,
  assetDomainOverviewStatusRows,
  assetDomainOverviewStatRows,
  assetDomainOverviewSummary,
  assetDomainOverviewTypeRows,
  buildAssetDomainOverviewOptions,
  DEFAULT_ASSET_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasAssetDomainOverviewData,
} from "./assetDomainOverviewHelpers";
import type { AssetFeedRow } from "./assetFeedHelpers";
import type { AssetStatusRow, AssetStatsStat, AssetTypeRow } from "./assetStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly AssetStatsStat[] }) {
  return (
    <section aria-label="Asset overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function BreakdownRows({
  rows,
  label,
}: {
  readonly rows: readonly (AssetTypeRow | AssetStatusRow)[];
  readonly label: string;
}) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.label} className="flex items-center gap-3">
          <span className="w-20 shrink-0">
            <Badge tone={row.tone}>{row.label}</Badge>
          </span>
          <ProgressBar value={row.fraction} label={`${row.label} ${label}`} className="flex-1" />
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

function RecentRow({
  row,
  onOpen,
}: {
  readonly row: AssetFeedRow;
  readonly onOpen: (row: AssetFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.typeTone}>{row.typeLabel}</Badge>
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
        <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
        <time className="mt-1 block text-2xs text-content-subtle" dateTime={row.timestamp}>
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

export interface AssetDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative asset-domain overview (C474/C476/C477 follow-up), backed by the
 * `useAssetDomainOverview` query hook so the same view works in mock and live
 * mode. Combines whole-scope inventory counts and zero-filled type/status
 * breakdowns with a bounded newest-first recent-asset page. Renders explicit
 * loading, error, missing-data, empty and populated states; every display value
 * is derived in `assetDomainOverviewHelpers` (which reuses the canonical stats/
 * feed view models so the overview cannot drift from those panels). Recent rows
 * deep-link to the asset detail panel, scoping the assets browser to the row's
 * project first so the selected asset is always resolvable.
 */
export function AssetDomainOverviewPanel({
  projectId,
  title = "Asset overview",
  description = "Authoritative asset inventory counts and breakdowns with the newest assets across the workspace.",
}: AssetDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_ASSET_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);
  const setAssetsProjectId = useUiStore((state) => state.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useAssetDomainOverview(
    buildAssetDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = assetDomainOverviewStatRows(data);
  const types = assetDomainOverviewTypeRows(data);
  const statuses = assetDomainOverviewStatusRows(data);
  const recent = assetDomainOverviewRecentRows(data);
  const summary = assetDomainOverviewSummary(data);
  const newestSignal = assetDomainOverviewNewestSignalLabel(data);
  const generatedAt = assetDomainOverviewGeneratedAtLabel(data);

  const openAsset = (row: AssetFeedRow) => {
    setAssetsProjectId(row.projectId);
    navigate("assets", { assetId: row.assetId });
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
          aria-label="Recent assets shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {ASSET_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {assetDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading asset overview">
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
            title="Could not load the asset overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Asset overview unavailable"
            description="The authoritative asset snapshot is not available right now."
          />
        ) : !hasAssetDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No assets yet"
              description={assetDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Assets by type" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Assets by type</h3>
                <BreakdownRows rows={types} label="share" />
              </section>
              <section aria-label="Assets by status" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Assets by status</h3>
                <BreakdownRows rows={statuses} label="share" />
              </section>
            </div>

            <section aria-label="Newest assets" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest assets
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No assets in this page.
                </p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow key={row.id} row={row} onOpen={openAsset} />
                  ))}
                </ol>
              )}
            </section>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newestSignal ? <span>Newest asset {newestSignal}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

import { useState } from "react";
import { useProviderDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ProviderLocation, ProviderStatus } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { ProviderFeedRow } from "./providerFeedHelpers";
import {
  DEFAULT_PROVIDER_DOMAIN_OVERVIEW_LIMIT,
  hasProviderDomainOverviewData,
  buildProviderDomainOverviewOptions,
  providerDomainOverviewEmptyDescription,
  providerDomainOverviewGeneratedAtLabel,
  providerDomainOverviewLimitChipLabel,
  providerDomainOverviewLocationRows,
  providerDomainOverviewOperationRows,
  providerDomainOverviewRecentRows,
  providerDomainOverviewStatRows,
  providerDomainOverviewStatusRows,
  providerDomainOverviewSummary,
  PROVIDER_DOMAIN_OVERVIEW_LIMITS,
} from "./providerDomainOverviewHelpers";
import type {
  ProviderLocationStatRow,
  ProviderOperationStatRow,
  ProviderStatsStat,
  ProviderStatusStatRow,
} from "./providerStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly ProviderStatsStat[] }) {
  return (
    <section aria-label="Provider overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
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

type DistributionRow = ProviderStatusStatRow | ProviderLocationStatRow;

function distributionRowKey(row: DistributionRow): string {
  return "status" in row ? row.status : row.location;
}

function DistributionRows({ rows }: { readonly rows: readonly DistributionRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={distributionRowKey(row)} className="flex items-center gap-3">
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

function OperationRows({ rows }: { readonly rows: readonly ProviderOperationStatRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No operation capabilities advertised yet.</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.operationId} className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-content" title={row.operationId}>
              {row.label}
            </span>
            <div className="flex items-center gap-2">
              <Badge tone={row.tone}>{`${row.available}/${row.providers} available`}</Badge>
              <span className="text-2xs tabular-nums text-content-subtle">{row.providers} total</span>
            </div>
          </div>
          <ProgressBar value={row.availabilityFraction} label={`${row.label} availability`} />
          <p className="text-2xs text-content-subtle">{row.availabilityPercent}% available</p>
        </li>
      ))}
    </ul>
  );
}

function ProviderRow({ row }: { readonly row: ProviderFeedRow }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.id}>
          {row.name}
        </p>
        <p className="mt-0.5 truncate font-mono text-xs text-content-muted" title={row.id}>
          {row.id}
        </p>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.operationPreview}>
          {row.operationPreview}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          <Badge tone={row.locationTone}>{row.locationLabel}</Badge>
          <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
          <Badge tone="info">{row.capabilityLabel}</Badge>
        </div>
      </div>
    </li>
  );
}

export interface ProviderDomainOverviewPanelProps {
  /** Optional runtime-location filter; omitted renders all locations. */
  readonly location?: ProviderLocation;
  /** Optional health-status filter; omitted renders all statuses. */
  readonly status?: ProviderStatus;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative provider-domain overview (C517/C519/C520 follow-up), backed by the
 * `useProviderDomainOverview` query hook so the same view works in mock and live
 * mode. Combines whole-scope fleet totals and zero-filled status/location/operation
 * breakdowns with a bounded deterministic provider page. Renders explicit loading,
 * error, missing-data, empty and populated states; every display value is derived
 * in `providerDomainOverviewHelpers` (which reuses the canonical stats/feed view
 * models so the overview cannot drift from those panels). Rows stay read-only —
 * there is no provider-detail route — and no new route was added.
 */
export function ProviderDomainOverviewPanel({
  location,
  status,
  title = "Provider overview",
  description = "Authoritative fleet metrics and breakdowns with a snapshot of the provider registry.",
}: ProviderDomainOverviewPanelProps) {
  const [limit, setLimit] = useState(DEFAULT_PROVIDER_DOMAIN_OVERVIEW_LIMIT);
  const filtered = Boolean(location || status);

  const { data, isPending, isError, error, refetch } = useProviderDomainOverview(
    buildProviderDomainOverviewOptions(location, status, limit),
  );

  const rows = providerDomainOverviewStatRows(data);
  const statuses = providerDomainOverviewStatusRows(data);
  const locations = providerDomainOverviewLocationRows(data);
  const operations = providerDomainOverviewOperationRows(data);
  const recent = providerDomainOverviewRecentRows(data);
  const summary = providerDomainOverviewSummary(data);
  const generatedAt = providerDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Providers shown"
        >
          <span className="text-2xs text-content-subtle">Providers</span>
          {PROVIDER_DOMAIN_OVERVIEW_LIMITS.map((value) => (
            <Button
              key={value}
              variant={limit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={limit === value}
              onClick={() => setLimit(value)}
            >
              {providerDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading provider overview">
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
            title="Could not load the provider overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Provider overview unavailable"
            description="The authoritative provider snapshot is not available right now."
          />
        ) : !hasProviderDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No providers in this scope"
              description={providerDomainOverviewEmptyDescription(filtered)}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Providers by health status" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Providers by status</h3>
                <DistributionRows rows={statuses} />
              </section>
              <section aria-label="Providers by runtime location" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Providers by location</h3>
                <DistributionRows rows={locations} />
              </section>
            </div>

            <section aria-label="Operation coverage" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Operation coverage</h3>
              <OperationRows rows={operations} />
            </section>

            <section aria-label="Provider snapshot" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Provider snapshot
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">No providers in this page.</p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <ProviderRow key={row.id} row={row} />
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

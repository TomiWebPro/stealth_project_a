import { useState } from "react";
import { useCapabilityDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ProviderLocation, ProviderStatus } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { CapabilityFeedRow } from "./capabilityFeedHelpers";
import {
  buildCapabilityDomainOverviewOptions,
  CAPABILITY_DOMAIN_OVERVIEW_LIMITS,
  capabilityDomainOverviewAdvertisementCoverage,
  capabilityDomainOverviewEmptyDescription,
  capabilityDomainOverviewGeneratedAtLabel,
  capabilityDomainOverviewLimitChipLabel,
  capabilityDomainOverviewLocationRows,
  capabilityDomainOverviewRecentRows,
  capabilityDomainOverviewSchemaCoverage,
  capabilityDomainOverviewStatRows,
  capabilityDomainOverviewStatusRows,
  capabilityDomainOverviewSummary,
  DEFAULT_CAPABILITY_DOMAIN_OVERVIEW_LIMIT,
  hasCapabilityDomainOverviewData,
} from "./capabilityDomainOverviewHelpers";
import type {
  CapabilityStatsBucketRow,
  CapabilityStatsCard,
  CapabilityStatsCoverage,
} from "./capabilityStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly CapabilityStatsCard[] }) {
  return (
    <section aria-label="Capability overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function DistributionRows({ rows }: { readonly rows: readonly CapabilityStatsBucketRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.key} className="flex items-center gap-3">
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

function CoverageRow({ coverage }: { readonly coverage: CapabilityStatsCoverage }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-content">{coverage.label}</span>
        <span className="text-2xs tabular-nums text-content-subtle">
          {`${coverage.matched}/${coverage.total} · ${coverage.percent}%`}
        </span>
      </div>
      <ProgressBar
        value={coverage.fraction}
        label={`${coverage.label} share`}
        className="mt-2"
      />
    </div>
  );
}

function CapabilityRow({ row }: { readonly row: CapabilityFeedRow }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.operationId}>
            {row.title}
          </p>
          <Badge tone={row.catalogTone}>{row.catalogBadge}</Badge>
          <Badge tone={row.schemaTone}>{row.schemaLabel}</Badge>
        </div>
        <p className="mt-0.5 truncate font-mono text-xs text-content-muted" title={row.operationId}>
          {row.operationId}
        </p>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.advertisedPreview}>
          {row.advertisedPreview}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          <Badge tone="info">{row.version}</Badge>
          <Badge tone="neutral">{row.providerLabel}</Badge>
          <Badge tone="neutral">{row.healthLabel}</Badge>
        </div>
      </div>
    </li>
  );
}

export interface CapabilityDomainOverviewPanelProps {
  /** Optional runtime-location filter; omitted renders all locations. */
  readonly location?: ProviderLocation;
  /** Optional health-status filter; omitted renders all statuses. */
  readonly status?: ProviderStatus;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative capability-domain overview (C545/C547/C548 follow-up), backed by
 * the `useCapabilityDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope catalog counts and zero-filled provider health/
 * location breakdowns with a bounded ascending-operation-id capability page.
 * Renders explicit loading, error, missing-data, empty and populated states; every
 * display value is derived in `capabilityDomainOverviewHelpers` (which reuses the
 * canonical stats/feed view models so the overview cannot drift from those
 * panels). Rows stay read-only — there is no capability-detail route — and no new
 * route was added.
 */
export function CapabilityDomainOverviewPanel({
  location,
  status,
  title = "Capability overview",
  description = "Authoritative catalog metrics and breakdowns with a snapshot of advertised capabilities.",
}: CapabilityDomainOverviewPanelProps) {
  const [limit, setLimit] = useState(DEFAULT_CAPABILITY_DOMAIN_OVERVIEW_LIMIT);
  const filtered = Boolean(location || status);

  const { data, isPending, isError, error, refetch } = useCapabilityDomainOverview(
    buildCapabilityDomainOverviewOptions(location, status, limit),
  );

  const rows = capabilityDomainOverviewStatRows(data);
  const statuses = capabilityDomainOverviewStatusRows(data);
  const locations = capabilityDomainOverviewLocationRows(data);
  const schemaCoverage = capabilityDomainOverviewSchemaCoverage(data);
  const advertisementCoverage = capabilityDomainOverviewAdvertisementCoverage(data);
  const recent = capabilityDomainOverviewRecentRows(data);
  const summary = capabilityDomainOverviewSummary(data);
  const generatedAt = capabilityDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Capabilities shown"
        >
          <span className="text-2xs text-content-subtle">Capabilities</span>
          {CAPABILITY_DOMAIN_OVERVIEW_LIMITS.map((value) => (
            <Button
              key={value}
              variant={limit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={limit === value}
              onClick={() => setLimit(value)}
            >
              {capabilityDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading capability overview">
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
            title="Could not load the capability overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Capability overview unavailable"
            description="The authoritative capability snapshot is not available right now."
          />
        ) : !hasCapabilityDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No capabilities in this scope"
              description={capabilityDomainOverviewEmptyDescription(filtered)}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Advertisements by provider health" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Advertisements by status</h3>
                <DistributionRows rows={statuses} />
              </section>
              <section aria-label="Advertisements by runtime location" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Advertisements by location</h3>
                <DistributionRows rows={locations} />
              </section>
            </div>

            <section aria-label="Catalog coverage" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Catalog coverage</h3>
              <div className="grid gap-6 lg:grid-cols-2">
                <CoverageRow coverage={schemaCoverage} />
                <CoverageRow coverage={advertisementCoverage} />
              </div>
            </section>

            <section aria-label="Capability snapshot" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Capability snapshot
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">No capabilities in this page.</p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <CapabilityRow key={row.operationId} row={row} />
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

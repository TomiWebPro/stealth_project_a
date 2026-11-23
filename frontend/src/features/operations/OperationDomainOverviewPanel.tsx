import { useState } from "react";
import { useOperationDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildOperationDomainOverviewOptions,
  DEFAULT_OPERATION_DOMAIN_OVERVIEW_LIMIT,
  hasOperationDomainOverviewData,
  OPERATION_DOMAIN_OVERVIEW_LIMITS,
  OPERATION_DOMAIN_OVERVIEW_STREAMING_FILTERS,
  operationDomainOverviewEmptyDescription,
  operationDomainOverviewGeneratedAtLabel,
  operationDomainOverviewLimitChipLabel,
  operationDomainOverviewProviderCoverage,
  operationDomainOverviewRecentRows,
  operationDomainOverviewStatRows,
  operationDomainOverviewStreamingChipLabel,
  operationDomainOverviewSummary,
  operationDomainOverviewTypeRows,
} from "./operationDomainOverviewHelpers";
import type { OperationFeedRow } from "./operationFeedHelpers";
import type {
  OperationProviderCoverage,
  OperationStatsStat,
  OperationTypeRow,
} from "./operationStatsHelpers";

const inputClass =
  "w-full rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-content placeholder:text-content-subtle";

function StatGrid({ rows }: { readonly rows: readonly OperationStatsStat[] }) {
  return (
    <section
      aria-label="Operation overview totals"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6"
    >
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

function TypeRows({ rows }: { readonly rows: readonly OperationTypeRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No asset types recorded yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.assetType} className="flex items-center gap-3">
          <span className="w-20 shrink-0">
            <Badge tone="info">{row.label}</Badge>
          </span>
          <ProgressBar value={row.fraction} label={`${row.label} share`} className="flex-1" />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">
            {row.operations}
          </span>
          <span className="w-9 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.percent}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function ProviderCoverage({ coverage }: { readonly coverage: OperationProviderCoverage }) {
  return (
    <section aria-label="Overview provider binding coverage" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Provider binding</h3>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={coverage.tone}>{`${coverage.withProvider} with provider`}</Badge>
        <Badge tone="neutral">{`${coverage.withoutProvider} unbound`}</Badge>
        <span className="text-2xs tabular-nums text-content-subtle">
          {coverage.coveredPercent}% bound
        </span>
      </div>
      <ProgressBar
        value={coverage.coveredFraction}
        label="Overview provider-bound operation share"
        className="mt-3"
      />
    </section>
  );
}

function RecentRow({ row }: { readonly row: OperationFeedRow }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.id}>
            {row.title}
          </p>
          <Badge tone={row.streamingTone}>{row.streamingLabel}</Badge>
        </div>
        <p className="mt-0.5 truncate font-mono text-xs text-content-muted" title={row.id}>
          {row.id}
        </p>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.description}>
          {row.description}
        </p>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.inputLabel}>
          {row.inputLabel}
        </p>
        <p className="truncate text-xs text-content-muted" title={row.outputLabel}>
          {row.outputLabel}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          <Badge tone="info">{row.versionLabel}</Badge>
          <Badge tone="neutral">{row.settingsLabel}</Badge>
          <Badge tone="neutral">{row.providerLabel}</Badge>
        </div>
        <p className="mt-1 truncate text-2xs text-content-subtle" title={row.providerPreview}>
          {row.providerPreview}
        </p>
      </div>
    </li>
  );
}

export interface OperationDomainOverviewPanelProps {
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative operation-domain overview (C537/C539/C540 follow-up), backed by
 * the `useOperationDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope catalog counts and zero-filled asset-type /
 * provider-coverage breakdowns with a bounded newest-first recent-operation page.
 * Renders explicit loading, error, missing-data, empty and populated states; every
 * display value is derived in `operationDomainOverviewHelpers` (which reuses the
 * canonical stats/feed view models so the overview cannot drift from those
 * panels). Rows stay read-only because there is no operation-detail route; no new
 * route was added.
 */
export function OperationDomainOverviewPanel({
  title = "Operation overview",
  description = "Authoritative operation catalog counts and breakdowns with the newest operations.",
}: OperationDomainOverviewPanelProps) {
  const [streaming, setStreaming] = useState<boolean | undefined>(undefined);
  const [providerId, setProviderId] = useState("");
  const [limit, setLimit] = useState(DEFAULT_OPERATION_DOMAIN_OVERVIEW_LIMIT);

  const filtered = streaming !== undefined || providerId.trim() !== "";
  const { data, isPending, isError, error, refetch } = useOperationDomainOverview(
    buildOperationDomainOverviewOptions(streaming, providerId, limit),
  );

  const rows = operationDomainOverviewStatRows(data);
  const summary = operationDomainOverviewSummary(data);
  const outputTypes = operationDomainOverviewTypeRows(data, "output");
  const inputTypes = operationDomainOverviewTypeRows(data, "input");
  const coverage = operationDomainOverviewProviderCoverage(data);
  const recent = operationDomainOverviewRecentRows(data);
  const generatedAt = operationDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Operation overview streaming filter"
        >
          <span className="text-2xs text-content-subtle">Mode</span>
          {OPERATION_DOMAIN_OVERVIEW_STREAMING_FILTERS.map((value) => (
            <Button
              key={value === undefined ? "all" : String(value)}
              variant={streaming === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={streaming === value}
              onClick={() => setStreaming(value)}
            >
              {operationDomainOverviewStreamingChipLabel(value)}
            </Button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-2xs text-content-subtle">
            Provider ID
            <input
              className={inputClass}
              value={providerId}
              placeholder="All providers"
              aria-label="Filter operation overview by provider id"
              onChange={(event) => setProviderId(event.target.value)}
            />
          </label>
          {providerId ? (
            <Button variant="ghost" size="sm" onClick={() => setProviderId("")}>
              Clear
            </Button>
          ) : null}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Recent operations shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {OPERATION_DOMAIN_OVERVIEW_LIMITS.map((value) => (
            <Button
              key={value}
              variant={limit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={limit === value}
              onClick={() => setLimit(value)}
            >
              {operationDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading operation overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }, (_, index) => (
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
            title="Could not load the operation overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Operation overview unavailable"
            description="The authoritative operation snapshot is not available right now."
          />
        ) : !hasOperationDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No operations in this scope"
              description={operationDomainOverviewEmptyDescription(filtered)}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Outputs by asset type" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Outputs by asset type</h3>
                <TypeRows rows={outputTypes} />
              </section>
              <section aria-label="Inputs by asset type" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Inputs by asset type</h3>
                <TypeRows rows={inputTypes} />
              </section>
            </div>

            <ProviderCoverage coverage={coverage} />

            <section aria-label="Newest operations" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest operations
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">No operations in this page.</p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow key={row.id} row={row} />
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

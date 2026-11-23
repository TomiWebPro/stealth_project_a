import { useState } from "react";
import { useExtensionDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ExtensionStatus, ExtensionType } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { ExtensionFeedRow } from "./extensionFeedHelpers";
import {
  DEFAULT_EXTENSION_DOMAIN_OVERVIEW_LIMIT,
  EXTENSION_DOMAIN_OVERVIEW_LIMITS,
  buildExtensionDomainOverviewOptions,
  extensionDomainOverviewEmptyDescription,
  extensionDomainOverviewGeneratedAtLabel,
  extensionDomainOverviewLimitChipLabel,
  extensionDomainOverviewPermissionRows,
  extensionDomainOverviewRecentRows,
  extensionDomainOverviewStatRows,
  extensionDomainOverviewStatusRows,
  extensionDomainOverviewSummary,
  extensionDomainOverviewTrustRows,
  extensionDomainOverviewTypeRows,
  hasExtensionDomainOverviewData,
} from "./extensionDomainOverviewHelpers";
import type {
  ExtensionPermissionStatRow,
  ExtensionStatsStat,
  ExtensionStatusStatRow,
  ExtensionTrustStatRow,
  ExtensionTypeStatRow,
} from "./extensionStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly ExtensionStatsStat[] }) {
  return (
    <section aria-label="Extension overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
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

type DistributionRow = ExtensionTypeStatRow | ExtensionStatusStatRow;

function distributionRowKey(row: DistributionRow): string {
  return "type" in row ? row.type : row.status;
}

function DistributionRows({ rows }: { readonly rows: readonly DistributionRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={distributionRowKey(row)} className="flex items-center gap-3">
          <span className="w-24 shrink-0">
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

function PermissionRows({ rows }: { readonly rows: readonly ExtensionPermissionStatRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No permissions declared yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.permission} className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-content" title={row.permission}>
              {row.permission}
            </span>
            <span className="text-2xs tabular-nums text-content-subtle">
              {`${row.extensions} extension${row.extensions === 1 ? "" : "s"} · ${row.percent}%`}
            </span>
          </div>
          <ProgressBar value={row.fraction} label={`${row.permission} coverage`} />
        </li>
      ))}
    </ul>
  );
}

function TrustRows({ rows }: { readonly rows: readonly ExtensionTrustStatRow[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {rows.map((row) => (
        <li key={row.key} className="flex items-center gap-2">
          <Badge tone={row.tone}>{row.label}</Badge>
          <span className="text-xs tabular-nums text-content">
            {`${row.count}/${row.percent}%`}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ExtensionRow({ row }: { readonly row: ExtensionFeedRow }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.extensionId}>
          {row.name}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted">
          {`${row.publisher} · ${row.versionLabel}`}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          <Badge tone={row.typeTone}>{row.typeLabel}</Badge>
          <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
          <Badge tone={row.trustTone}>{row.trustLabel}</Badge>
          <span className="self-center text-2xs text-content-subtle">{row.relativeTime}</span>
        </div>
      </div>
    </li>
  );
}

export interface ExtensionDomainOverviewPanelProps {
  /** Optional registry-type filter; omitted renders all types. */
  readonly type?: ExtensionType;
  /** Optional installation-status filter; omitted renders all statuses. */
  readonly status?: ExtensionStatus;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative extension-domain overview (C521/C523/C524 follow-up), backed by
 * the `useExtensionDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope fleet totals and zero-filled type/status/
 * permission breakdowns with a bounded deterministic extension page. Renders
 * explicit loading, error, missing-data, empty and populated states; every
 * display value is derived in `extensionDomainOverviewHelpers` (which reuses the
 * canonical stats/feed view models so the overview cannot drift from those
 * panels). No new route was added.
 */
export function ExtensionDomainOverviewPanel({
  type,
  status,
  title = "Extension overview",
  description = "Authoritative fleet metrics and breakdowns with a snapshot of installed extensions.",
}: ExtensionDomainOverviewPanelProps) {
  const [limit, setLimit] = useState(DEFAULT_EXTENSION_DOMAIN_OVERVIEW_LIMIT);
  const filtered = Boolean(type || status);

  const { data, isPending, isError, error, refetch } = useExtensionDomainOverview(
    buildExtensionDomainOverviewOptions(type, status, limit),
  );

  const rows = extensionDomainOverviewStatRows(data);
  const types = extensionDomainOverviewTypeRows(data);
  const statuses = extensionDomainOverviewStatusRows(data);
  const permissions = extensionDomainOverviewPermissionRows(data);
  const trust = extensionDomainOverviewTrustRows(data);
  const recent = extensionDomainOverviewRecentRows(data);
  const summary = extensionDomainOverviewSummary(data);
  const generatedAt = extensionDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Extensions shown"
        >
          <span className="text-2xs text-content-subtle">Extensions</span>
          {EXTENSION_DOMAIN_OVERVIEW_LIMITS.map((value) => (
            <Button
              key={value}
              variant={limit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={limit === value}
              onClick={() => setLimit(value)}
            >
              {extensionDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading extension overview">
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
            title="Could not load the extension overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Extension overview unavailable"
            description="The authoritative extension snapshot is not available right now."
          />
        ) : !hasExtensionDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No extensions in this scope"
              description={extensionDomainOverviewEmptyDescription(filtered)}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Registry extensions by type" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Registry by type</h3>
                <DistributionRows rows={types} />
              </section>
              <section aria-label="Installed extensions by status" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Installed by status</h3>
                <DistributionRows rows={statuses} />
              </section>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Trust signals" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Trust signals</h3>
                <TrustRows rows={trust} />
              </section>
              <section aria-label="Permission coverage" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Permission coverage</h3>
                <PermissionRows rows={permissions} />
              </section>
            </div>

            <section aria-label="Extension snapshot" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Extension snapshot
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">No extensions in this page.</p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <ExtensionRow key={row.id} row={row} />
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

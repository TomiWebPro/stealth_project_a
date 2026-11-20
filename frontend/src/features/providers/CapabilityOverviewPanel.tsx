import { useState } from "react";
import { useCapabilities, useCapabilityOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  capabilityOptionLabel,
  capabilityOverviewCoverage,
  capabilityOverviewGeneratedAtLabel,
  capabilityOverviewHealth,
  capabilityOverviewIdentity,
  capabilityOverviewProviderRows,
  capabilityPickerOptions,
  capabilityOverviewSchemaVersions,
  capabilityOverviewStatRows,
  capabilityOverviewSummaryLabel,
  hasCapabilityOverviewData,
  type CapabilityProviderRow,
} from "./capabilityOverviewHelpers";

function StatGrid({ rows }: { readonly rows: ReturnType<typeof capabilityOverviewStatRows> }) {
  return (
    <section aria-label="Capability coverage" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {rows.map((row) => (
        <div key={row.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">{row.label}</p>
          <p className="mt-1 truncate text-xl font-semibold tabular-nums text-content" title={row.value}>
            {row.value}
          </p>
          <p className="mt-0.5 text-2xs text-content-muted">{row.hint}</p>
        </div>
      ))}
    </section>
  );
}

function HealthDistribution({
  slices,
}: {
  readonly slices: ReturnType<typeof capabilityOverviewHealth>;
}) {
  return (
    <section aria-label="Provider health distribution" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Provider health</h3>
      <ul className="space-y-3">
        {slices.map((slice) => (
          <li key={slice.key} className="space-y-1">
            <div className="flex items-center justify-between text-xs text-content-muted">
              <Badge tone={slice.tone}>{slice.label}</Badge>
              <span className="tabular-nums text-content">{`${slice.count} · ${slice.percent}%`}</span>
            </div>
            <ProgressBar value={slice.fraction} label={`${slice.label} providers`} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProviderRows({ rows }: { readonly rows: readonly CapabilityProviderRow[] }) {
  return (
    <section aria-label="Advertising providers" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Advertising providers</h3>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.key} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="min-w-0 truncate text-xs font-medium text-content" title={row.nameLabel}>
              {row.nameLabel}
            </span>
            <span className="text-2xs text-content-subtle" title={row.providerId}>
              {row.providerId || "—"}
            </span>
            <Badge tone="neutral">{row.locationLabel}</Badge>
            <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
            <Badge tone={row.schemaTone}>{row.schemaLabel}</Badge>
            <span className="text-2xs text-content-muted" title="Advertised schema versions">
              versions: {row.advertisedLabel}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export interface CapabilityOverviewPanelProps {
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative single-capability overview (C298/C300/C301 follow-up), backed
 * by the `useCapabilityOverview` query hook so the same view works in mock and
 * live mode. The capability picker is populated from the authoritative
 * `useCapabilities` discovery rows. Renders explicit loading, error,
 * missing-data, empty and populated states; every display value is derived in
 * `capabilityOverviewHelpers`. Rows stay read-only (no capability-detail route).
 */
export function CapabilityOverviewPanel({
  title = "Capability overview snapshot",
  description = "Compact authoritative snapshot: catalog binding, advertising providers and health.",
}: CapabilityOverviewPanelProps) {
  const [selectedOperationId, setSelectedOperationId] = useState("");
  const { data: capabilities, isPending: capabilitiesPending } = useCapabilities();
  const options = capabilityPickerOptions(capabilities ?? []);

  // Fall back to the first capability when the current selection disappears
  // (e.g. the provider catalog changed) without an effect fighting the cache.
  const activeOperationId = options.includes(selectedOperationId) ? selectedOperationId : (options[0] ?? "");

  const { data, isPending, isError, error, refetch } = useCapabilityOverview(activeOperationId);

  const identity = capabilityOverviewIdentity(data);
  const stats = capabilityOverviewStatRows(data);
  const health = capabilityOverviewHealth(data);
  const coverage = capabilityOverviewCoverage(data);
  const providers = capabilityOverviewProviderRows(data);
  const versions = capabilityOverviewSchemaVersions(data);
  const generatedAt = capabilityOverviewGeneratedAtLabel(data);
  const summary = capabilityOverviewSummaryLabel(data);

  const capabilityPicker = (
    <label className="flex items-center gap-2 text-xs text-content-muted">
      <span>Capability</span>
      <select
        aria-label="Select a capability to inspect"
        className="h-8 max-w-64 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
        value={activeOperationId}
        onChange={(event) => setSelectedOperationId(event.target.value)}
        disabled={options.length === 0}
      >
        {options.length === 0 ? <option value="">No capabilities</option> : null}
        {options.map((operationId) => (
          <option key={operationId} value={operationId}>
            {capabilityOptionLabel(operationId)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Card>
      <div className="p-4">
        <SectionHeader title={title} description={description} action={capabilityPicker} />
      </div>
      <div className="border-t border-line p-4">
        {capabilitiesPending && options.length === 0 ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading capabilities">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-40" />
          </div>
        ) : options.length === 0 ? (
          <EmptyState
            title="No capabilities to inspect"
            description="No provider advertises a capability in the current data."
          />
        ) : isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading capability overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-40" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load capability overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Overview unavailable"
            description="The authoritative snapshot for this capability is not available right now."
          />
        ) : (
          <div className="space-y-6">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 truncate text-sm font-semibold text-content" title={identity.titleLabel}>
                  {identity.titleLabel}
                </span>
                <span className="text-2xs text-content-subtle">{identity.operationIdLabel}</span>
                <Badge tone={identity.catalogTone}>{identity.catalogLabel}</Badge>
                <Badge tone="neutral">{`Version ${identity.catalogVersionLabel}`}</Badge>
              </div>
            </div>

            <StatGrid rows={stats} />

            <section aria-label="Schema-match coverage" className="rounded-md border border-line p-4">
              <div className="mb-2 flex items-center justify-between text-xs text-content-muted">
                <span>Schema-match coverage</span>
                <span className="tabular-nums text-content">
                  {coverage.matched}/{coverage.total} · {coverage.percent}%
                </span>
              </div>
              <ProgressBar value={coverage.fraction} label="Schema-match coverage" />
            </section>

            {!hasCapabilityOverviewData(data) ? (
              <EmptyState
                title="No capability activity recorded"
                description="This capability is not in the catalog and no provider advertises it yet."
              />
            ) : (
              <div className="space-y-4">
                <HealthDistribution slices={health} />
                {versions.length > 0 ? (
                  <section aria-label="Advertised schema versions" className="rounded-md border border-line p-4">
                    <h3 className="mb-2 text-sm font-medium text-content">Advertised schema versions</h3>
                    <ul className="flex flex-wrap gap-2">
                      {versions.map((version) => (
                        <li key={version}>
                          <Badge tone="info">{version}</Badge>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                {providers.length > 0 ? <ProviderRows rows={providers} /> : null}
              </div>
            )}

            {generatedAt ? (
              <p className="text-2xs text-content-subtle">
                {summary} · Snapshot generated {generatedAt}.
              </p>
            ) : null}
          </div>
        )}
      </div>
    </Card>
  );
}

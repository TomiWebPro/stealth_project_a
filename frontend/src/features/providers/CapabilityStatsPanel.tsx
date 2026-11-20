import { useCapabilityStats } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { CapabilityStats } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  capabilityAdvertisementCoverage,
  capabilityLocationRows,
  capabilitySchemaCoverage,
  capabilityStatsCards,
  capabilityStatsGeneratedAtLabel,
  capabilityStatusRows,
  hasCapabilityStatsData,
  type CapabilityStatsBucketRow,
  type CapabilityStatsCoverage,
} from "./capabilityStatsHelpers";

function StatGrid({ stats }: { readonly stats: CapabilityStats }) {
  const cards = capabilityStatsCards(stats);
  return (
    <section
      aria-label="Capability catalog totals"
      className="grid grid-cols-2 gap-3 md:grid-cols-4"
    >
      {cards.map((card) => (
        <div key={card.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">
            {card.label}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-content">{card.value}</p>
          <p className="mt-0.5 text-2xs text-content-muted">{card.hint}</p>
        </div>
      ))}
    </section>
  );
}

function CoverageBar({ coverage, id }: { readonly coverage: CapabilityStatsCoverage; readonly id: string }) {
  return (
    <section aria-label={`${coverage.label} coverage`} className="rounded-md border border-line p-4">
      <div className="mb-2 flex items-center justify-between text-xs text-content-muted">
        <span>{coverage.label} coverage</span>
        <span className="tabular-nums text-content">
          {`${coverage.matched}/${coverage.total} · ${coverage.percent}%`}
        </span>
      </div>
      <ProgressBar value={coverage.fraction} label={`${coverage.label} coverage`} />
      <p className="mt-1 text-2xs text-content-subtle">
        {`${coverage.other} of ${coverage.total} ${id}`}
      </p>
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

function CapabilityStatsContent({ stats }: { readonly stats: CapabilityStats }) {
  const generatedAt = capabilityStatsGeneratedAtLabel(stats);
  return (
    <div className="space-y-6">
      <StatGrid stats={stats} />
      {!hasCapabilityStatsData(stats) ? (
        <EmptyState
          title="No capabilities discovered"
          description="Known capabilities will populate these metrics as providers advertise them."
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <CoverageBar coverage={capabilitySchemaCoverage(stats)} id="advertised catalog operations" />
            <CoverageBar coverage={capabilityAdvertisementCoverage(stats)} id="known capabilities" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <section
              aria-label="Capability advertisements by provider health"
              className="rounded-md border border-line p-4"
            >
              <h3 className="mb-3 text-sm font-medium text-content">
                Advertisements by provider status
              </h3>
              <DistributionRows rows={capabilityStatusRows(stats)} />
            </section>
            <section
              aria-label="Capability advertisements by runtime location"
              className="rounded-md border border-line p-4"
            >
              <h3 className="mb-3 text-sm font-medium text-content">
                Advertisements by provider location
              </h3>
              <DistributionRows rows={capabilityLocationRows(stats)} />
            </section>
          </div>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Metrics generated {generatedAt}.</p>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface CapabilityStatsPanelProps {
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative capability-catalog metrics from the `useCapabilityStats` query
 * hook (C310/C312/C313 follow-up). Renders explicit loading, error, missing,
 * empty and populated states; every display value is derived in
 * `capabilityStatsHelpers` so mock and live transports render identically and
 * JSX stays free of inline derivation.
 */
export function CapabilityStatsPanel({
  title = "Capability catalog stats",
  description = "Authoritative capability coverage derived from the provider store and operation catalog.",
}: CapabilityStatsPanelProps) {
  const { data, isPending, isError, error, refetch } = useCapabilityStats();

  return (
    <Card>
      <div className="p-4">
        <SectionHeader title={title} description={description} />
      </div>
      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading capability statistics">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
            </div>
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load capability statistics"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Statistics unavailable"
            description="Capability catalog metrics are not available right now."
          />
        ) : (
          <CapabilityStatsContent stats={data} />
        )}
      </div>
    </Card>
  );
}

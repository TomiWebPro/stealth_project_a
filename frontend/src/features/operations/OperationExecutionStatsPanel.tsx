import { useState } from "react";
import { useOperationExecutionStats } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { OperationExecutionStats, OperationSpec } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  hasOperationExecutionStatsData,
  operationExecutionGeneratedAtLabel,
  operationExecutionNewestJobLabel,
  operationExecutionOptionLabel,
  operationExecutionOutcome,
  operationExecutionStatCards,
  operationExecutionStatusRows,
  operationExecutionTitle,
  type OperationExecutionStatusRow,
} from "./operationExecutionStatsHelpers";

function StatGrid({ stats }: { readonly stats: OperationExecutionStats }) {
  const cards = operationExecutionStatCards(stats);
  return (
    <section
      aria-label="Operation execution totals"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5"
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

function StatusRows({ rows }: { readonly rows: readonly OperationExecutionStatusRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.status} className="flex items-center gap-3">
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

function Outcomes({ stats }: { readonly stats: OperationExecutionStats }) {
  const outcome = operationExecutionOutcome(stats);
  return (
    <section aria-label="Terminal outcomes" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Terminal outcomes</h3>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="success">{`${outcome.succeeded} succeeded`}</Badge>
        {outcome.failed > 0 ? <Badge tone="danger">{`${outcome.failed} failed`}</Badge> : null}
        {outcome.canceled > 0 ? (
          <Badge tone="neutral">{`${outcome.canceled} canceled`}</Badge>
        ) : null}
      </div>
      <ProgressBar
        value={stats.success_rate ?? 0}
        label="Terminal success rate"
        className="mt-3"
      />
      <p className="mt-1 text-2xs text-content-subtle">Share of terminal jobs that succeeded.</p>
    </section>
  );
}

function ExecutionContent({
  stats,
  operationId,
  scoped,
}: {
  readonly stats: OperationExecutionStats;
  readonly operationId: string;
  readonly scoped: boolean;
}) {
  const newestJob = operationExecutionNewestJobLabel(stats);
  const generatedAt = operationExecutionGeneratedAtLabel(stats);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-content">
          {operationExecutionTitle(operationId)}
        </span>
        <span className="text-2xs text-content-subtle">{operationId}</span>
        <Badge tone={scoped ? "info" : "neutral"}>
          {scoped ? "Project scope" : "All projects"}
        </Badge>
      </div>

      <StatGrid stats={stats} />

      {!hasOperationExecutionStatsData(stats) ? (
        <EmptyState
          title="No executions recorded"
          description="Submitted jobs for this operation will populate these metrics as they run."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-label="Jobs by status" className="rounded-md border border-line p-4">
            <h3 className="mb-3 text-sm font-medium text-content">Jobs by status</h3>
            <StatusRows rows={operationExecutionStatusRows(stats)} />
          </section>
          <Outcomes stats={stats} />
        </div>
      )}

      {newestJob || generatedAt ? (
        <p className="text-2xs text-content-subtle">
          {[
            newestJob ? `Newest job ${newestJob}` : "",
            generatedAt ? `Metrics generated ${generatedAt}` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
          .
        </p>
      ) : null}
    </div>
  );
}

export interface OperationExecutionStatsPanelProps {
  /** Catalog operations available to inspect; the panel renders a picker over them. */
  readonly operations: readonly OperationSpec[];
  /** Optional project scope; omitted renders the workspace-wide snapshot. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative per-operation execution statistics (C345/C347/C348 follow-up),
 * backed by the `useOperationExecutionStats` query hook so the same view works
 * in mock and live mode. Renders explicit loading, error, missing-data, empty
 * and populated states; every display value is derived in
 * `operationExecutionStatsHelpers` (reusing the canonical job-stats rules) so
 * JSX stays free of inline derivation. Rows stay read-only (no job-detail
 * route); no new route was added.
 */
export function OperationExecutionStatsPanel({
  operations,
  projectId,
  title = "Operation execution stats",
  description = "Select a catalog operation to inspect its authoritative execution history.",
}: OperationExecutionStatsPanelProps) {
  const [selectedOperationId, setSelectedOperationId] = useState("");

  // Fall back to the first operation when the current selection disappears
  // (e.g. the catalog changed) without an effect fighting the query cache.
  const activeOperationId = operations.some((operation) => operation.id === selectedOperationId)
    ? selectedOperationId
    : (operations[0]?.id ?? "");

  const { data, isPending, isError, error, refetch } = useOperationExecutionStats(
    activeOperationId,
    projectId ? { projectId } : undefined,
  );

  const operationPicker = (
    <label className="flex items-center gap-2 text-xs text-content-muted">
      <span>Operation</span>
      <select
        aria-label="Select an operation to inspect execution stats"
        className="h-8 max-w-64 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
        value={activeOperationId}
        onChange={(event) => setSelectedOperationId(event.target.value)}
        disabled={operations.length === 0}
      >
        {operations.length === 0 ? <option value="">No operations</option> : null}
        {operations.map((operation) => (
          <option key={operation.id} value={operation.id}>
            {operationExecutionOptionLabel(operation)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Card>
      <div className="p-4">
        <SectionHeader title={title} description={description} action={operationPicker} />
      </div>
      <div className="border-t border-line p-4">
        {operations.length === 0 ? (
          <EmptyState
            title="No operations to inspect"
            description="The authoritative operation catalog is empty in the current data."
          />
        ) : isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading operation execution statistics">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton className="h-40" />
              <Skeleton className="h-40" />
            </div>
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load operation execution stats"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Execution stats unavailable"
            description="The authoritative execution snapshot for this operation is not available right now."
          />
        ) : (
          <ExecutionContent stats={data} operationId={activeOperationId} scoped={Boolean(projectId)} />
        )}
      </div>
    </Card>
  );
}

import { useState } from "react";
import { useOperationJobFeed } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { JobStatus, OperationSpec } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildOperationJobFeedOptions,
  hasOperationJobFeedData,
  OPERATION_JOB_FEED_LIMITS,
  OPERATION_JOB_FEED_STATUS_FILTERS,
  operationJobFeedEmptyDescription,
  operationJobFeedGeneratedAtLabel,
  operationJobFeedOptionLabel,
  operationJobFeedRows,
  operationJobFeedStatusChipLabel,
  operationJobFeedSummary,
  operationJobFeedTitle,
  type OperationJobFeedRow,
} from "./operationJobFeedHelpers";

function OperationJobRow({
  row,
  onOpen,
}: {
  readonly row: OperationJobFeedRow;
  readonly onOpen: (row: OperationJobFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.operationId}>
          {row.operationLabel}
        </p>
        <p className="truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="tabular-nums">{row.progressPercent}%</span> ·{" "}
          <span>{row.attemptLabel}</span>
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

export interface OperationJobFeedPanelProps {
  /** Catalog operations available to inspect; the panel renders a picker over them. */
  readonly operations: readonly OperationSpec[];
  /** Optional project scope; omitted renders the workspace-wide feed for the operation. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative per-operation job feed (C349/C351/C352 follow-up), backed by the
 * `useOperationJobFeed` query hook so the same view works in mock and live mode.
 * Renders explicit loading, error, missing-data, empty and populated states with
 * status and page-size filters; every display value is derived in tested
 * `operationJobFeedHelpers`. Rows deep-link to the existing project-detail screen
 * (the only job navigation target), so no new route was added.
 */
export function OperationJobFeedPanel({
  operations,
  projectId,
  title = "Operation job feed",
  description = "Select a catalog operation to inspect its newest-first job drill-down.",
}: OperationJobFeedPanelProps) {
  const [selectedOperationId, setSelectedOperationId] = useState("");
  const [limit, setLimit] = useState(25);
  const [status, setStatus] = useState<JobStatus | undefined>(undefined);
  const navigate = useUiStore((s) => s.navigate);

  // Fall back to the first operation when the current selection disappears
  // (e.g. the catalog changed) without an effect fighting the query cache.
  const activeOperationId = operations.some((operation) => operation.id === selectedOperationId)
    ? selectedOperationId
    : (operations[0]?.id ?? "");

  const { data, isPending, isError, error, refetch } = useOperationJobFeed(
    activeOperationId,
    buildOperationJobFeedOptions(projectId, status, limit),
  );
  const rows = operationJobFeedRows(data);
  const summary = operationJobFeedSummary(rows, data?.total);
  const generatedAt = operationJobFeedGeneratedAtLabel(data);

  const operationPicker = (
    <label className="flex items-center gap-2 text-xs text-content-muted">
      <span>Operation</span>
      <select
        aria-label="Select an operation to inspect its job feed"
        className="h-8 max-w-64 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
        value={activeOperationId}
        onChange={(event) => setSelectedOperationId(event.target.value)}
        disabled={operations.length === 0}
      >
        {operations.length === 0 ? <option value="">No operations</option> : null}
        {operations.map((operation) => (
          <option key={operation.id} value={operation.id}>
            {operationJobFeedOptionLabel(operation)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader
            title={title}
            description={
              operations.length === 0
                ? description
                : `${operationJobFeedTitle(activeOperationId)} · ${summary}`
            }
            action={operationPicker}
          />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Job status filter"
        >
          <span className="text-2xs text-content-subtle">Status</span>
          {OPERATION_JOB_FEED_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {operationJobFeedStatusChipLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Job rows to show"
        >
          <span className="text-2xs text-content-subtle">Show</span>
          {OPERATION_JOB_FEED_LIMITS.map((value) => (
            <Button
              key={value}
              variant={limit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={limit === value}
              onClick={() => setLimit(value)}
            >
              {value}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line">
        {operations.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No operations to inspect"
              description="The authoritative operation catalog is empty in the current data."
            />
          </div>
        ) : isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading operation job feed">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load the operation job feed"
              description={errorMessage(error)}
              action={
                <Button variant="primary" size="sm" onClick={() => void refetch()}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : !data ? (
          <div className="p-4">
            <EmptyState
              title="Operation job feed unavailable"
              description="No job feed could be resolved for this operation right now."
            />
          </div>
        ) : !hasOperationJobFeedData(data) ? (
          <div className="p-4">
            <EmptyState
              title="No jobs for this operation yet"
              description={operationJobFeedEmptyDescription(Boolean(projectId), Boolean(status))}
            />
          </div>
        ) : (
          <>
            <ol className="divide-y divide-line">
              {rows.map((row) => (
                <OperationJobRow
                  key={row.id}
                  row={row}
                  onOpen={(target) => navigate("projects", { projectId: target.projectId })}
                />
              ))}
            </ol>
            {generatedAt ? (
              <p className="border-t border-line px-4 py-2 text-2xs text-content-subtle">
                Feed generated {generatedAt}.
              </p>
            ) : null}
          </>
        )}
      </div>
    </Card>
  );
}

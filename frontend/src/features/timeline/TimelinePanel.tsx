import { useState } from "react";
import { useTimeline } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { TimelineKind } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildTimelineOptions,
  timelineEmptyDescription,
  timelineGeneratedAtLabel,
  timelineKindBreakdown,
  timelineNavigation,
  timelineRows,
  timelineSummary,
  TIMELINE_KIND_FILTERS,
  TIMELINE_LIMITS,
  type TimelineRow,
} from "./timelineHelpers";

function TimelineRowView({
  row,
  onOpen,
}: {
  readonly row: TimelineRow;
  readonly onOpen: (row: TimelineRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.tone}>{row.kindLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-content" title={row.label}>
          {row.label}
        </p>
        <p className="truncate text-xs text-content-muted" title={row.detail}>
          {row.detail}
        </p>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.occurredAt}>
        {row.relativeTime}
      </time>
      <Button variant="secondary" size="sm" onClick={() => onOpen(row)}>
        Open
      </Button>
    </li>
  );
}

export interface TimelinePanelProps {
  /** Optional project scope; omitted renders the workspace-wide stream. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative unified workspace timeline (C365/C367/C368 follow-up), backed
 * by the `useTimeline` query so the same view works in mock and live mode.
 * Renders explicit loading, error, missing-data, empty and populated states;
 * every display value and deep link is derived in `timelineHelpers`. Rows open
 * the entity's existing route (assets scope the browser to their project first)
 * without adding a new route.
 */
export function TimelinePanel({
  projectId,
  title = "Workspace timeline",
  description = "A unified, newest-first stream of projects, assets, jobs, conversations, messages, comments and uploads.",
}: TimelinePanelProps) {
  const [kind, setKind] = useState<TimelineKind | "all">("all");
  const [limit, setLimit] = useState(25);
  const navigate = useUiStore((s) => s.navigate);
  const setAssetsProjectId = useUiStore((s) => s.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useTimeline(
    buildTimelineOptions(projectId, kind, limit),
  );
  const rows = timelineRows(data);
  const summary = timelineSummary(rows, data?.total);
  const breakdown = timelineKindBreakdown(data);
  const generatedAt = timelineGeneratedAtLabel(data);

  const openEntry = (row: TimelineRow) => {
    const target = timelineNavigation(row);
    if (target.assetsProjectId) setAssetsProjectId(target.assetsProjectId);
    navigate(target.route, target.params);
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
          className="mt-3 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter timeline by kind"
        >
          {TIMELINE_KIND_FILTERS.map((filter) => (
            <Button
              key={filter.value}
              variant={kind === filter.value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={kind === filter.value}
              onClick={() => setKind(filter.value)}
            >
              {filter.label}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Timeline rows to show"
        >
          <span className="text-2xs text-content-subtle">Show</span>
          {TIMELINE_LIMITS.map((value) => (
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
        {breakdown.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2" aria-label="Entries by kind">
            {breakdown.map((bucket) => (
              <span
                key={bucket.kind}
                className="rounded-full border border-line bg-surface-overlay px-2 py-0.5 text-2xs text-content-muted"
              >
                {bucket.label} · {bucket.count}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div className="border-t border-line">
        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading workspace timeline">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load the timeline"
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
              title="Timeline unavailable"
              description="No unified timeline could be resolved right now."
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Nothing on the timeline yet"
              description={timelineEmptyDescription(Boolean(projectId), kind)}
            />
          </div>
        ) : (
          <>
            <ol className="divide-y divide-line">
              {rows.map((row) => (
                <TimelineRowView key={row.key} row={row} onOpen={openEntry} />
              ))}
            </ol>
            {generatedAt ? (
              <p className="border-t border-line px-4 py-2 text-2xs text-content-subtle">
                Timeline generated {generatedAt}.
              </p>
            ) : null}
          </>
        )}
      </div>
    </Card>
  );
}

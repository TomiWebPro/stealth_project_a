import { useState } from "react";
import { useTimeline, useTimelineOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { TimelineKindStatRow } from "./timelineStatsHelpers";
import {
  TIMELINE_OVERVIEW_LIMITS,
  buildTimelineOverviewOptions,
  buildTimelinePickerOptions,
  hasTimelineOverviewData,
  timelineOverviewActiveOption,
  timelineOverviewEmptyDescription,
  timelineOverviewGeneratedAtLabel,
  timelineOverviewIdentity,
  timelineOverviewKindRows,
  timelineOverviewPickerOptions,
  timelineOverviewRecentEntries,
  timelineOverviewStatRows,
  timelineOverviewSummaryLabel,
  type TimelineOverviewIdentity,
  type TimelineOverviewSibling,
  type TimelineOverviewStat,
} from "./timelineOverviewHelpers";

function StatGrid({ rows }: { readonly rows: readonly TimelineOverviewStat[] }) {
  return (
    <section aria-label="Timeline snapshot" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function IdentityHeader({ identity }: { readonly identity: TimelineOverviewIdentity }) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={identity.kindTone}>{identity.kindLabel}</Badge>
        <Badge tone={identity.tone}>{identity.tone}</Badge>
        <span className="min-w-0 truncate text-sm font-semibold text-content" title={identity.label}>
          {identity.label}
        </span>
        <time className="shrink-0 text-2xs text-content-subtle">{identity.relativeTime}</time>
      </div>
      {identity.detail ? (
        <p className="truncate text-xs text-content-muted" title={identity.detail}>
          {identity.detail}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 text-xs text-content-muted">
        {identity.projectLabel ? <span>{identity.projectLabel}</span> : null}
      </div>
    </div>
  );
}

function KindRows({ rows }: { readonly rows: readonly TimelineKindStatRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.kind} className="flex items-center gap-3">
          <span className="w-24 shrink-0">
            <Badge tone={row.tone}>{row.label}</Badge>
          </span>
          <ProgressBar value={row.fraction} label={`${row.label} share`} className="flex-1" />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">{row.count}</span>
          <span className="w-9 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.percent}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentSiblings({ rows }: { readonly rows: readonly TimelineOverviewSibling[] }) {
  return (
    <section aria-label="Recent entries in this project" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Newest entries in this project</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-content-muted">No sibling entries for this snapshot yet.</p>
      ) : (
        <ol className="space-y-2">
          {rows.map((row) => (
            <li
              key={row.key}
              className={`flex flex-wrap items-start gap-x-3 gap-y-1 rounded-sm px-1 py-0.5 ${row.isCurrent ? "bg-accent-muted" : ""}`}
              aria-current={row.isCurrent ? "true" : undefined}
            >
              <span className="w-24 shrink-0">
                <Badge tone={row.kindTone}>{row.kindLabel}</Badge>
              </span>
              <span className="min-w-0 flex-1 truncate text-xs text-content" title={row.label}>
                {row.label}
                {row.detail && row.detail !== "—" ? (
                  <span className="ml-2 text-2xs text-content-muted" title={row.detail}>
                    {row.detail}
                  </span>
                ) : null}
              </span>
              <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.occurredAt}>
                {row.relativeTime}
              </time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export interface TimelineOverviewPanelProps {
  /** Optional project scope for the picker; omitted renders the workspace-wide feed. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative single timeline-entry overview (C374/C376/C377 follow-up),
 * backed by the `useTimelineOverview` query hook so the same view works in mock
 * and live mode. The picker is fed by the authoritative `useTimeline` feed for
 * the active project scope. Renders explicit loading, error, missing-data, empty
 * and populated states; every display value is derived in `timelineOverviewHelpers`.
 * The project link deep-links to the existing project-detail screen; sibling rows
 * stay read-only because there is no per-entry detail route.
 */
export function TimelineOverviewPanel({
  projectId,
  title = "Timeline overview",
  description = "Select a timeline entry to inspect its identity, project activity and newest siblings.",
}: TimelineOverviewPanelProps) {
  const navigate = useUiStore((state) => state.navigate);
  const [selectedValue, setSelectedValue] = useState("");
  const [recentLimit, setRecentLimit] = useState(TIMELINE_OVERVIEW_LIMITS[0]);

  const {
    data: feed,
    isPending: feedPending,
    isError: feedError,
    error: feedErr,
    refetch: refetchFeed,
  } = useTimeline(buildTimelinePickerOptions(projectId));

  const options = timelineOverviewPickerOptions(feed);
  // Fall back to the first entry when the current selection disappears (e.g. the
  // feed refreshed) without an effect fighting the query cache.
  const active = timelineOverviewActiveOption(options, selectedValue);

  const { data, isPending, isError, error, refetch } = useTimelineOverview(
    active?.entryKey ?? "",
    buildTimelineOverviewOptions(recentLimit),
  );

  const identity = timelineOverviewIdentity(data);
  const stats = timelineOverviewStatRows(data);
  const kinds = timelineOverviewKindRows(data);
  const siblings = timelineOverviewRecentEntries(data);
  const generatedAt = timelineOverviewGeneratedAtLabel(data);
  const summary = timelineOverviewSummaryLabel(data);

  const picker = (
    <label className="flex items-center gap-2 text-xs text-content-muted">
      <span>Timeline entry</span>
      <select
        aria-label="Select a timeline entry to inspect"
        className="h-8 max-w-96 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
        value={active?.value ?? ""}
        onChange={(event) => setSelectedValue(event.target.value)}
        disabled={options.length === 0}
      >
        {options.length === 0 ? <option value="">No timeline entries</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Card>
      <div className="p-4">
        <SectionHeader title={title} description={description} action={picker} />
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Sibling entries shown"
        >
          <span className="text-2xs text-content-subtle">Siblings</span>
          {TIMELINE_OVERVIEW_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {value}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {feedPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading timeline entries">
            <Skeleton className="h-8 w-1/2" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-40" />
          </div>
        ) : feedError ? (
          <EmptyState
            title="Could not load timeline entries"
            description={errorMessage(feedErr)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetchFeed()}>
                Try again
              </Button>
            }
          />
        ) : options.length === 0 ? (
          <EmptyState
            title="No timeline entries to inspect"
            description={timelineOverviewEmptyDescription(Boolean(projectId))}
          />
        ) : isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading timeline overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-40" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load timeline overview"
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
            description="The authoritative snapshot for this timeline entry is not available right now."
          />
        ) : !hasTimelineOverviewData(data) ? (
          <EmptyState
            title="No recorded timeline activity"
            description="This entry's project has no timeline activity to summarize yet."
          />
        ) : (
          <div className="space-y-6">
            <IdentityHeader identity={identity} />
            {identity.projectLabel && data.project_id ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate("projects", { projectId: data.project_id ?? "" })}
              >
                Open project
              </Button>
            ) : null}

            <StatGrid rows={stats} />

            <section aria-label="Entries by kind" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Entries by kind</h3>
              <KindRows rows={kinds} />
            </section>

            <RecentSiblings rows={siblings} />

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

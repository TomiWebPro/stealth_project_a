import { useProjects, useTimelineStats } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { TimelineStats } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  hasTimelineStatsData,
  timelineKindStatRows,
  timelineProjectStatRows,
  timelineStatsCards,
  timelineStatsGeneratedAtLabel,
  type TimelineKindStatRow,
  type TimelineProjectStatRow,
} from "./timelineStatsHelpers";

function StatGrid({ stats }: { readonly stats: TimelineStats }) {
  const cards = timelineStatsCards(stats);
  return (
    <section aria-label="Timeline totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function KindRows({ rows }: { readonly rows: readonly TimelineKindStatRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.kind} className="flex items-center gap-3">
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

function ProjectRows({ rows }: { readonly rows: readonly TimelineProjectStatRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span
            className="w-28 shrink-0 truncate text-xs text-content-muted"
            title={row.projectId}
          >
            {row.label}
          </span>
          <ProgressBar
            value={row.fraction}
            label={`${row.label} entry share`}
            className="flex-1"
          />
          <span className="w-16 shrink-0 text-right text-xs tabular-nums text-content">
            {row.entries} {row.entries === 1 ? "entry" : "entries"}
          </span>
        </li>
      ))}
    </ul>
  );
}

function TimelineStatsContent({
  stats,
  projectNames,
}: {
  readonly stats: TimelineStats;
  readonly projectNames: Readonly<Record<string, string>>;
}) {
  const generatedAt = timelineStatsGeneratedAtLabel(stats);
  const kinds = timelineKindStatRows(stats);
  const projects = timelineProjectStatRows(stats, projectNames);

  return (
    <div className="space-y-6">
      <StatGrid stats={stats} />
      {!hasTimelineStatsData(stats) ? (
        <EmptyState
          title="No timeline activity in this scope"
          description="Projects, assets, jobs, conversations, messages, comments and uploads will populate these metrics as the studio works."
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <section aria-label="Entries by kind" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Entries by kind</h3>
              <KindRows rows={kinds} />
            </section>
            <section aria-label="Timeline by project" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Timeline by project</h3>
              {projects.length === 0 ? (
                <p className="text-xs text-content-muted">No projects in this scope.</p>
              ) : (
                <ProjectRows rows={projects} />
              )}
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

export interface TimelineStatsPanelProps {
  /** Optional project scope; omitted renders the workspace-wide snapshot. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative unified timeline metrics from the `useTimelineStats` query hook
 * (C369/C372/C373 follow-up). Backed by the same hook in mock and live mode;
 * renders explicit loading, error, missing-data, empty and populated states.
 * Every display value comes from `timelineStatsHelpers` so JSX stays free of
 * inline derivation and both transports render identically. Read-only: no new
 * route is added.
 */
export function TimelineStatsPanel({
  projectId,
  title = "Timeline stats",
  description = "Authoritative cross-domain metrics derived from the unified workspace timeline.",
}: TimelineStatsPanelProps) {
  const { data, isPending, isError, error, refetch } = useTimelineStats(
    projectId ? { projectId } : undefined,
  );
  const projectNames: Record<string, string> = {};
  for (const project of useProjects().data ?? []) projectNames[project.id] = project.name;

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={description} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
      </div>
      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading timeline statistics">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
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
            title="Could not load timeline statistics"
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
            description="Timeline metrics are not available right now."
          />
        ) : (
          <TimelineStatsContent stats={data} projectNames={projectNames} />
        )}
      </div>
    </Card>
  );
}

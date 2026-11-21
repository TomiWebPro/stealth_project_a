import { useTagStats } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { TagStats } from "../../lib/types";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  hasTagStatsData,
  tagProjectRows,
  tagStatsAverageLabel,
  tagStatsCards,
  tagStatsGeneratedAtLabel,
  type TagProjectRow,
} from "./tagStatsHelpers";

function StatGrid({ stats }: { readonly stats: TagStats }) {
  const cards = tagStatsCards(stats);
  return (
    <section aria-label="Tag index totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((card) => (
        <div key={card.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">
            {card.label}
          </p>
          <p className="mt-1 truncate text-xl font-semibold tabular-nums text-content" title={card.value}>
            {card.value}
          </p>
          <p className="mt-0.5 text-2xs text-content-muted">{card.hint}</p>
        </div>
      ))}
    </section>
  );
}

function ProjectRows({ rows }: { readonly rows: readonly TagProjectRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span
            className="w-24 shrink-0 truncate text-xs text-content"
            title={row.projectId}
          >
            {row.label}
          </span>
          <ProgressBar
            value={row.fraction}
            label={`${row.label} tag assignment share`}
            className="flex-1"
          />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content" title="Assignments">
            {row.assignments}
          </span>
          <span className="w-16 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.tags}t · {row.taggedAssets}a
          </span>
        </li>
      ))}
    </ul>
  );
}

function TagStatsContent({ stats }: { readonly stats: TagStats }) {
  const generatedAt = tagStatsGeneratedAtLabel(stats);
  const projects = tagProjectRows(stats);

  return (
    <div className="space-y-6">
      <StatGrid stats={stats} />
      {!hasTagStatsData(stats) ? (
        <EmptyState
          title="No tags in this scope"
          description="Tag facets will appear here as live assets are registered with tags."
        />
      ) : (
        <>
          {projects.length > 0 ? (
            <section aria-label="Tag activity by project" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Tag activity by project</h3>
              <ProjectRows rows={projects} />
            </section>
          ) : null}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
            <span>Average {tagStatsAverageLabel(stats)}</span>
            {generatedAt ? <span>Statistics generated {generatedAt}.</span> : null}
          </div>
        </>
      )}
    </div>
  );
}

export interface TagStatsPanelProps {
  /** Optional project scope; omitted renders the workspace-wide snapshot. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative asset tag statistics (C319/C320/C321 follow-up) from the
 * `useTagStats` query hook. Renders explicit loading, error, missing, empty and
 * populated states; every display value comes from `tagStatsHelpers` so JSX
 * stays free of inline derivation and mock/live transports render identically.
 */
export function TagStatsPanel({
  projectId,
  title = "Tag stats",
  description = "Authoritative tag-index metrics derived from the asset store.",
}: TagStatsPanelProps) {
  const { data, isPending, isError, error, refetch } = useTagStats(
    projectId ? { projectId } : undefined,
  );

  return (
    <Card>
      <div className="p-4">
        <SectionHeader title={title} description={description} />
      </div>
      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading tag statistics">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-24" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load tag statistics"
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
            description="Tag index metrics are not available right now."
          />
        ) : (
          <TagStatsContent stats={data} />
        )}
      </div>
    </Card>
  );
}

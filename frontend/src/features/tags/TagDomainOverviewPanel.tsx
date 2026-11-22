import { useState } from "react";
import { useTagDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import { tagFeedCountLabel, type TagFeedRow } from "./tagFeedHelpers";
import type { TagProjectRow, TagStatsStat } from "./tagStatsHelpers";
import {
  buildTagDomainOverviewOptions,
  DEFAULT_TAG_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasTagDomainOverviewData,
  TAG_DOMAIN_OVERVIEW_RECENT_LIMITS,
  tagDomainOverviewEmptyDescription,
  tagDomainOverviewGeneratedAtLabel,
  tagDomainOverviewLimitChipLabel,
  tagDomainOverviewProjectRows,
  tagDomainOverviewRecentRows,
  tagDomainOverviewStatRows,
  tagDomainOverviewSummary,
} from "./tagDomainOverviewHelpers";

function StatGrid({ rows }: { readonly rows: readonly TagStatsStat[] }) {
  return (
    <section aria-label="Tag overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function ProjectRows({ rows }: { readonly rows: readonly TagProjectRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span className="w-24 shrink-0 truncate text-xs text-content" title={row.projectId}>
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

function RecentTagRow({ row }: { readonly row: TagFeedRow }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Badge tone="accent">{row.tagLabel}</Badge>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-content-muted">
        <span title="Live assets carrying this tag">{tagFeedCountLabel(row.assetCount, "asset")}</span>
        <span title="Projects with an asset carrying this tag">
          {tagFeedCountLabel(row.projectCount, "project")}
        </span>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.newestAssetAt}>
        {row.relativeTime}
      </time>
    </li>
  );
}

export interface TagDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative tag-domain overview (C509/C511/C512 follow-up), backed by the
 * `useTagDomainOverview` query hook so the same view works in mock and live
 * mode. Combines whole-scope tag counts and zero-filled per-project breakdowns
 * with a bounded newest-first recent-tag page. Renders explicit loading, error,
 * missing-data, empty and populated states; every display value is derived in
 * `tagDomainOverviewHelpers` (which bridges to the canonical tag stats/feed view
 * models so this panel cannot drift from those screens). Recent rows stay
 * read-only because there is no tag-detail route; no new route was added.
 */
export function TagDomainOverviewPanel({
  projectId,
  title = "Tag overview",
  description = "Authoritative tag counts and breakdowns with the newest tags across the workspace.",
}: TagDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_TAG_DOMAIN_OVERVIEW_RECENT_LIMIT);

  const { data, isPending, isError, error, refetch } = useTagDomainOverview(
    buildTagDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = tagDomainOverviewStatRows(data);
  const projects = tagDomainOverviewProjectRows(data);
  const recent = tagDomainOverviewRecentRows(data);
  const summary = tagDomainOverviewSummary(data);
  const generatedAt = tagDomainOverviewGeneratedAtLabel(data);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={rows[0]?.value === "0" ? description : summary} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>Refresh</Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2"
          role="group" aria-label="Recent tags shown">
          <span className="text-2xs text-content-subtle">Recent</span>
          {TAG_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm" aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}>
              {tagDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading tag overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {Array.from({ length: 5 }, (_, index) => (<Skeleton key={index} className="h-20" />))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton className="h-32" /><Skeleton className="h-32" />
            </div>
          </div>
        ) : isError ? (
          <EmptyState title="Could not load the tag overview" description={errorMessage(error)}
            action={<Button variant="primary" size="sm" onClick={() => void refetch()}>Try again</Button>} />
        ) : !data ? (
          <EmptyState title="Tag overview unavailable"
            description="The authoritative tag snapshot is not available right now." />
        ) : !hasTagDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState title="No tags in this scope"
              description={tagDomainOverviewEmptyDescription(Boolean(projectId))} />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <div className="grid gap-6 lg:grid-cols-2">
              {projects.length > 0 ? (
                <section aria-label="Tag activity by project" className="rounded-md border border-line p-4">
                  <h3 className="mb-3 text-sm font-medium text-content">Tag activity by project</h3>
                  <ProjectRows rows={projects} />
                </section>
              ) : null}
              <section aria-label="Newest tags" className="overflow-hidden rounded-md border border-line">
                <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                  Newest tags
                </h3>
                {recent.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-content-muted">No tags in this page.</p>
                ) : (
                  <ol className="divide-y divide-line">
                    {recent.map((row) => (
                      <RecentTagRow key={row.key} row={row} />
                    ))}
                  </ol>
                )}
              </section>
            </div>
            {generatedAt ? (
              <p className="text-2xs text-content-subtle">Snapshot generated {generatedAt}.</p>
            ) : null}
          </div>
        )}
      </div>
    </Card>
  );
}

import { useState } from "react";
import { useCommentDomainOverview, useProjects } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  commentDomainOverviewAuthorRows,
  commentDomainOverviewEmptyDescription,
  commentDomainOverviewGeneratedAtLabel,
  commentDomainOverviewLimitChipLabel,
  commentDomainOverviewProjectRows,
  commentDomainOverviewRecentRows,
  commentDomainOverviewReferenceRows,
  commentDomainOverviewStatRows,
  commentDomainOverviewSummary,
  buildCommentDomainOverviewOptions,
  COMMENT_DOMAIN_OVERVIEW_RECENT_LIMITS,
  DEFAULT_COMMENT_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasCommentDomainOverviewData,
} from "./commentDomainOverviewHelpers";
import type { CommentFeedRow } from "./commentFeedHelpers";
import type {
  CommentAuthorRow,
  CommentProjectRow,
  CommentReferenceRow,
  CommentStatsCard,
} from "./commentStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly CommentStatsCard[] }) {
  return (
    <section aria-label="Comment overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function ReferenceRows({ rows }: { readonly rows: readonly CommentReferenceRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.reference} className="flex items-center gap-3">
          <span className="w-28 shrink-0">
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

function ProjectRows({ rows }: { readonly rows: readonly CommentProjectRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-xs text-content-muted" title={row.projectId}>
            {row.label}
          </span>
          <span className="flex shrink-0 gap-1">
            <Badge tone="info">{`${row.comments} comments`}</Badge>
            <Badge tone="accent">{`${row.authors} authors`}</Badge>
          </span>
          <span className="ml-auto text-2xs tabular-nums text-content-subtle">
            {row.activity} signals
          </span>
        </li>
      ))}
    </ul>
  );
}

function AuthorRows({ rows }: { readonly rows: readonly CommentAuthorRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.authorId} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-xs text-content-muted" title={row.authorId}>
            {row.label}
          </span>
          <ProgressBar
            value={row.comments > 0 ? 1 : 0}
            label={`${row.label} author share`}
            className="flex-1"
          />
          <span className="w-16 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.comments} comments
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentRow({
  row,
  onOpen,
  onOpenAsset,
}: {
  readonly row: CommentFeedRow;
  readonly onOpen: (row: CommentFeedRow) => void;
  readonly onOpenAsset: (row: CommentFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="flex shrink-0 flex-col items-start gap-1">
        <Badge tone={row.authorTone}>{row.authorLabel}</Badge>
        {row.hasAsset ? <Badge tone="accent">{row.assetLabel}</Badge> : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-content" title={row.body}>
          {row.bodyPreview}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <div className="mt-1 flex items-center justify-end gap-2">
          {row.hasAsset ? (
            <Button variant="secondary" size="sm" onClick={() => onOpenAsset(row)}>
              Asset
            </Button>
          ) : null}
          <Button variant="secondary" size="sm" onClick={() => onOpen(row)}>
            Open
          </Button>
        </div>
      </div>
    </li>
  );
}

export interface CommentDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative comment-domain overview (C500/C502/C503 follow-up), backed by
 * the `useCommentDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope comment counts and zero-filled reference/
 * project/author breakdowns with a bounded newest-first recent-comment page.
 * Renders explicit loading, error, missing-data, empty and populated states;
 * every display value is derived in `commentDomainOverviewHelpers` (which reuses
 * the canonical stats/feed view models so the overview cannot drift from those
 * panels). Recent rows deep-link to project detail, and comments that reference
 * an asset also link to the asset detail panel (scoping the assets browser to the
 * row's project first so the selection is always resolvable). No new route is
 * added.
 */
export function CommentDomainOverviewPanel({
  projectId,
  title = "Comment overview",
  description = "Authoritative comment counts and breakdowns with the newest comments across the workspace.",
}: CommentDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_COMMENT_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);
  const setAssetsProjectId = useUiStore((state) => state.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useCommentDomainOverview(
    buildCommentDomainOverviewOptions(projectId, recentLimit),
  );

  const projectNames: Record<string, string> = {};
  for (const project of useProjects().data ?? []) projectNames[project.id] = project.name;

  const rows = commentDomainOverviewStatRows(data);
  const references = commentDomainOverviewReferenceRows(data);
  const projects = commentDomainOverviewProjectRows(data, projectNames);
  const authors = commentDomainOverviewAuthorRows(data);
  const recent = commentDomainOverviewRecentRows(data);
  const summary = commentDomainOverviewSummary(data);
  const generatedAt = commentDomainOverviewGeneratedAtLabel(data);

  const openAsset = (row: CommentFeedRow) => {
    if (!row.assetId) return;
    setAssetsProjectId(row.projectId);
    navigate("assets", { assetId: row.assetId });
  };

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={rows[0]?.value === "0" ? description : summary} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Recent comments shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {COMMENT_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {commentDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading comment overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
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
            title="Could not load the comment overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Comment overview unavailable"
            description="The authoritative comment snapshot is not available right now."
          />
        ) : !hasCommentDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No comments yet"
              description={commentDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Comments by reference" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Comments by reference</h3>
                <ReferenceRows rows={references} />
              </section>
              <section aria-label="Activity by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Activity by project</h3>
                {projects.length === 0 ? (
                  <p className="text-xs text-content-muted">No projects in this scope.</p>
                ) : (
                  <ProjectRows rows={projects} />
                )}
              </section>
            </div>

            {authors.length > 0 ? (
              <section aria-label="Top authors" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Top authors</h3>
                <AuthorRows rows={authors} />
              </section>
            ) : null}

            <section aria-label="Newest comments" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest comments
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No comments in this page.
                </p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow
                      key={row.id}
                      row={row}
                      onOpen={(target) => navigate("projects", { projectId: target.projectId })}
                      onOpenAsset={openAsset}
                    />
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

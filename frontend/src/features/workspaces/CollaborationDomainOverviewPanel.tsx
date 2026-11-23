import { useState } from "react";
import { useCollaborationDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { CollaborationFeedRow } from "./collaborationFeedHelpers";
import {
  buildCollaborationDomainOverviewOptions,
  COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMITS,
  collaborationDomainOverviewEmptyDescription,
  collaborationDomainOverviewGeneratedAtLabel,
  collaborationDomainOverviewLimitChipLabel,
  collaborationDomainOverviewNewestLabel,
  collaborationDomainOverviewProjectRows,
  collaborationDomainOverviewRecentRows,
  collaborationDomainOverviewStateRows,
  collaborationDomainOverviewStatRows,
  collaborationDomainOverviewSummary,
  DEFAULT_COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasCollaborationDomainOverviewData,
} from "./collaborationDomainOverviewHelpers";
import type {
  CollaborationProjectRow,
  CollaborationStatsCard,
  CollaborationStateRow,
} from "./collaborationStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly CollaborationStatsCard[] }) {
  return (
    <section aria-label="Collaboration overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function StateRows({ rows }: { readonly rows: readonly CollaborationStateRow[] }) {
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.state} className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Badge tone={row.tone}>{row.label}</Badge>
              <span className="text-2xs tabular-nums text-content-subtle">{row.count} sessions</span>
            </span>
            <span className="text-2xs tabular-nums text-content-subtle">{row.percent}%</span>
          </div>
          <ProgressBar value={row.fraction} label={`${row.label} share`} />
        </li>
      ))}
    </ul>
  );
}

function ProjectRows({ rows }: { readonly rows: readonly CollaborationProjectRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No projects have collaboration activity yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-xs text-content-muted" title={row.projectId}>
            {row.label}
          </span>
          <span className="flex shrink-0 gap-1">
            <Badge tone="info">{`${row.comments} comments`}</Badge>
            <Badge tone="success">{`${row.presence} present`}</Badge>
          </span>
          <span className="ml-auto text-2xs tabular-nums text-content-subtle">
            {row.activity} signals
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentRow({
  row,
  onOpenProject,
  onOpenAsset,
}: {
  readonly row: CollaborationFeedRow;
  readonly onOpenProject: (row: CollaborationFeedRow) => void;
  readonly onOpenAsset: (row: CollaborationFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.signalTone}>{row.signalLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-content" title={row.bodyPreview || row.actorLabel}>
          {row.hasBody ? row.bodyPreview : `${row.actorLabel}${row.hasState ? ` · ${row.stateLabel}` : ""}`}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · {row.actorLabel}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <time className="text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <Button variant="secondary" size="sm" onClick={() => onOpenProject(row)}>
          Project
        </Button>
        {row.hasAsset ? (
          <Button variant="secondary" size="sm" onClick={() => onOpenAsset(row)}>
            Asset
          </Button>
        ) : null}
      </div>
    </li>
  );
}

export interface CollaborationDomainOverviewPanelProps {
  /** Optional project scope; omitted describes the whole workspace. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative collaboration-domain overview (C529/C531/C532 follow-up), backed
 * by the `useCollaborationDomainOverview` query hook so the same view works in
 * mock and live mode. Combines whole-scope presence/comment metrics and
 * zero-filled state/project breakdowns with a bounded newest-first recent-signal
 * page. Renders explicit loading, error, missing-data, empty and populated
 * states; every display value is derived in `collaborationDomainOverviewHelpers`
 * (which reuses the canonical stats/feed view models so the overview cannot
 * drift from those panels). Recent rows deep-link to the existing project and
 * asset screens, scoping the assets browser to the row's project before
 * selecting a referenced asset. No new route was added.
 */
export function CollaborationDomainOverviewPanel({
  projectId,
  title = "Collaboration overview",
  description = "Authoritative presence and comment metrics, breakdowns and the newest collaboration signals.",
}: CollaborationDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);
  const setAssetsProjectId = useUiStore((state) => state.setAssetsProjectId);

  const { data, isPending, isError, error, refetch } = useCollaborationDomainOverview(
    buildCollaborationDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = collaborationDomainOverviewStatRows(data);
  const states = collaborationDomainOverviewStateRows(data);
  const projects = collaborationDomainOverviewProjectRows(data);
  const recent = collaborationDomainOverviewRecentRows(data);
  const summary = collaborationDomainOverviewSummary(data);
  const newest = collaborationDomainOverviewNewestLabel(data);
  const generatedAt = collaborationDomainOverviewGeneratedAtLabel(data);

  const openAsset = (assetId: string, scopeProjectId: string) => {
    setAssetsProjectId(scopeProjectId);
    navigate("assets", { assetId });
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
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Recent signals shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {collaborationDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading collaboration overview">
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
            title="Could not load the collaboration overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Collaboration overview unavailable"
            description="The authoritative collaboration snapshot is not available right now."
          />
        ) : !hasCollaborationDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No collaboration activity yet"
              description={collaborationDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Presence states" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Presence states</h3>
                <StateRows rows={states} />
              </section>
              <section aria-label="Activity by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Activity by project</h3>
                <ProjectRows rows={projects} />
              </section>
            </div>

            <section aria-label="Newest collaboration signals" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest signals
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No recent signals in this page.
                </p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow
                      key={row.id}
                      row={row}
                      onOpenProject={(target) => navigate("projects", { projectId: target.projectId })}
                      onOpenAsset={(target) => {
                        if (target.assetId) openAsset(target.assetId, target.projectId);
                      }}
                    />
                  ))}
                </ol>
              )}
            </section>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newest ? <span>Newest activity {newest}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

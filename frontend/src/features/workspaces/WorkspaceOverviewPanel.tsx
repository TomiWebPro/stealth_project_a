import { useState } from "react";
import { useWorkspaceOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceOverview } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { ActivityFeedItem } from "../activity/activityHelpers";
import {
  DEFAULT_RECENT_LIMIT,
  WORKSPACE_OVERVIEW_RECENT_LIMITS,
  buildWorkspaceOverviewOptions,
  hasWorkspaceOverviewData,
  workspaceOverviewActivityRows,
  workspaceOverviewActivitySummary,
  workspaceOverviewCountCards,
  workspaceOverviewGeneratedAtLabel,
  workspaceOverviewHealthSummary,
  workspaceOverviewReadiness,
  workspaceOverviewScope,
  workspaceOverviewStorage,
} from "./workspaceOverviewHelpers";

function ScopeBanner({ overview }: { readonly overview: WorkspaceOverview }) {
  const scope = workspaceOverviewScope(overview);
  const readiness = workspaceOverviewReadiness(overview);
  const generatedAt = workspaceOverviewGeneratedAtLabel(overview);
  return (
    <section
      aria-label="Workspace overview scope"
      className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-surface-raised p-3"
    >
      <Badge tone="accent">{scope.workspaceWide ? "Workspace" : "Project"}</Badge>
      <span className="text-sm font-medium text-content">{scope.label}</span>
      <Badge tone={readiness.tone}>{readiness.label}</Badge>
      <p className="text-xs text-content-muted">{readiness.description}</p>
      {generatedAt ? (
        <span className="ml-auto text-2xs text-content-subtle">Generated {generatedAt}</span>
      ) : null}
    </section>
  );
}

function CountGrid({ overview }: { readonly overview: WorkspaceOverview }) {
  const cards = workspaceOverviewCountCards(overview);
  return (
    <section aria-label="Workspace entity counts" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {cards.map((card) => (
        <div key={card.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">
            {card.label}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-content">{card.value}</p>
          <p className="mt-0.5 truncate text-2xs text-content-muted" title={card.hint}>
            {card.hint}
          </p>
          <Badge tone={card.tone} className="mt-2">
            {card.value}
          </Badge>
        </div>
      ))}
    </section>
  );
}

function HealthStrip({ overview }: { readonly overview: WorkspaceOverview }) {
  const health = workspaceOverviewHealthSummary(overview);
  const storage = workspaceOverviewStorage(overview);
  return (
    <section aria-label="Workspace health summary" className="rounded-md border border-line p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-content">Fleet readiness</h3>
        <Badge tone={storage.overQuota ? "danger" : "info"}>
          {storage.overQuota ? "Over quota" : `${storage.usedPercent}% storage`}
        </Badge>
      </div>
      <p className="text-xs text-content-muted">{health}</p>
      <ProgressBar value={storage.fraction} label="Workspace storage utilization" className="mt-3" />
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-2xs text-content-subtle">
        <span>{storage.usedLabel} used</span>
        <span>{storage.freeLabel} free</span>
        <span>{storage.objectCount} live assets</span>
      </div>
    </section>
  );
}

function ActivityRow({
  item,
  onOpen,
}: {
  readonly item: ActivityFeedItem;
  readonly onOpen: (projectId: string) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={item.tone}>{item.kindLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-content" title={item.label}>
          {item.label}
        </p>
        <p className="truncate text-xs text-content-muted" title={item.detail}>
          {item.detail}
        </p>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={item.timestamp}>
        {item.relativeTime}
      </time>
      <Button variant="secondary" size="sm" onClick={() => onOpen(item.projectId)}>
        Open
      </Button>
    </li>
  );
}

function RecentActivity({
  overview,
  recentLimit,
  onRecentLimitChange,
}: {
  readonly overview: WorkspaceOverview;
  readonly recentLimit: number;
  readonly onRecentLimitChange: (value: number) => void;
}) {
  const navigate = useUiStore((s) => s.navigate);
  const rows = workspaceOverviewActivityRows(overview);

  return (
    <section aria-label="Recent workspace activity" className="rounded-md border border-line">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <SectionHeader
          title="Recent activity"
          description={workspaceOverviewActivitySummary(rows)}
        />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Recent activity rows to show">
          <span className="text-2xs text-content-subtle">Show</span>
          {WORKSPACE_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => onRecentLimitChange(value)}
            >
              {value}
            </Button>
          ))}
        </div>
      </div>
      <div className="border-t border-line">
        {rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No recent activity"
              description="Assets, publishes, jobs and comments will appear here as the studio works."
            />
          </div>
        ) : (
          <ol className="divide-y divide-line">
            {rows.map((item) => (
              <ActivityRow
                key={item.id}
                item={item}
                onOpen={(projectId) => navigate("projects", { projectId })}
              />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function OverviewContent({
  overview,
  recentLimit,
  onRecentLimitChange,
}: {
  readonly overview: WorkspaceOverview;
  readonly recentLimit: number;
  readonly onRecentLimitChange: (value: number) => void;
}) {
  return (
    <div className="space-y-6">
      <ScopeBanner overview={overview} />
      <CountGrid overview={overview} />
      {!hasWorkspaceOverviewData(overview) ? (
        <EmptyState
          title="No workspace data yet"
          description="Projects, assets, jobs and activity will appear here as the studio is used."
        />
      ) : (
        <>
          <HealthStrip overview={overview} />
          <RecentActivity
            overview={overview}
            recentLimit={recentLimit}
            onRecentLimitChange={onRecentLimitChange}
          />
        </>
      )}
    </div>
  );
}

export interface WorkspaceOverviewPanelProps {
  /** Optional project scope; omitted renders a workspace-wide snapshot. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace command-center overview from the `useWorkspaceOverview`
 * query hook (C581 backend / C583 mocks / C584 CI follow-up). One call yields the
 * whole-scope entity counts, the readiness block and a bounded newest-first
 * activity page. Backed by the same hook in mock and live mode; renders explicit
 * loading, error, missing-data, empty and populated states. Every display value
 * comes from `workspaceOverviewHelpers` (reusing the canonical activity and
 * health view models) so JSX stays free of inline derivation and both transports
 * render identically. Activity rows deep-link to the existing project-detail
 * route; no new route is added.
 */
export function WorkspaceOverviewPanel({
  projectId,
  title = "Workspace command center",
  description = "Authoritative entity counts, readiness and recent activity from a single command-center snapshot.",
}: WorkspaceOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_RECENT_LIMIT);
  const { data, isPending, isError, error, refetch } = useWorkspaceOverview(
    buildWorkspaceOverviewOptions(projectId, recentLimit),
  );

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
          <div className="space-y-6" aria-busy="true" aria-label="Loading workspace overview">
            <Skeleton className="h-14" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-28" />
            <Skeleton className="h-40" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load workspace overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Workspace overview unavailable"
            description="The command-center snapshot is not available right now."
          />
        ) : (
          <OverviewContent
            overview={data}
            recentLimit={recentLimit}
            onRecentLimitChange={setRecentLimit}
          />
        )}
      </div>
    </Card>
  );
}

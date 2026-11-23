import { useWorkspaceHealth } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceHealth } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildWorkspaceHealthOptions,
  extensionHealthRows,
  hasWorkspaceHealthData,
  jobHealthRows,
  providerHealthRows,
  workspaceHealthGeneratedAtLabel,
  workspaceHealthHeadlineCards,
  workspaceHealthIssueRows,
  workspaceHealthStorageModel,
  workspaceReadiness,
  type WorkspaceHealthBreakdownRow,
  type WorkspaceHealthIssueRow,
} from "./workspaceHealthHelpers";

function StatGrid({ health }: { readonly health: WorkspaceHealth }) {
  const cards = workspaceHealthHeadlineCards(health);
  return (
    <section aria-label="Workspace health totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((card) => (
        <div key={card.key} className="rounded-md border border-line bg-surface-raised p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">
              {card.label}
            </p>
            <Badge tone={card.tone}>{card.value}</Badge>
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums text-content">{card.value}</p>
          <p className="mt-0.5 truncate text-2xs text-content-muted" title={card.hint}>
            {card.hint}
          </p>
        </div>
      ))}
    </section>
  );
}

function ReadinessBanner({ health }: { readonly health: WorkspaceHealth }) {
  const readiness = workspaceReadiness(health);
  return (
    <section
      aria-label="Workspace readiness"
      className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-surface-raised p-3"
    >
      <Badge tone={readiness.tone}>{readiness.label}</Badge>
      <p className="text-xs text-content-muted">{readiness.description}</p>
    </section>
  );
}

function BreakdownList({ rows }: { readonly rows: readonly WorkspaceHealthBreakdownRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.key} className="flex items-center gap-3">
          <span className="w-20 shrink-0 text-xs text-content-muted">{row.label}</span>
          <ProgressBar
            value={row.fraction}
            label={`${row.label} share`}
            className="flex-1"
          />
          <span className="w-10 shrink-0 text-right text-xs tabular-nums text-content">
            {row.count}
          </span>
          <span className="w-9 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.percent}%
          </span>
          <Badge tone={row.tone}>{row.label}</Badge>
        </li>
      ))}
    </ul>
  );
}

function StorageCard({ health }: { readonly health: WorkspaceHealth }) {
  const storage = workspaceHealthStorageModel(health);
  return (
    <section aria-label="Storage health" className="rounded-md border border-line p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-content">Storage</h3>
        <Badge tone={storage.tone}>{storage.overQuota ? "Over quota" : "Within quota"}</Badge>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xl font-semibold tabular-nums text-content">{storage.usedLabel}</span>
        <span className="text-xs tabular-nums text-content-muted">of {storage.quotaLabel}</span>
      </div>
      <ProgressBar
        value={storage.fraction}
        label="Storage utilization"
        className="mt-3"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-2xs text-content-subtle">
        <span>{storage.usedPercent}% used</span>
        <span>{storage.freeLabel} free</span>
        <span>{storage.objectCount} live assets</span>
      </div>
    </section>
  );
}

function IssueRow({ issue }: { readonly issue: WorkspaceHealthIssueRow }) {
  return (
    <li className="flex items-start gap-3">
      <Badge tone={issue.tone}>{issue.blocking ? "Blocking" : "Advisory"}</Badge>
      <div className="min-w-0">
        <p className="text-xs font-medium text-content">{issue.message}</p>
        <p className="text-2xs text-content-muted">{issue.hint}</p>
        <p className="text-2xs font-mono text-content-subtle">{issue.code}</p>
      </div>
    </li>
  );
}

function IssuesPanel({ issues }: { readonly issues: readonly WorkspaceHealthIssueRow[] }) {
  return (
    <section aria-label="Workspace health issues" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Issues</h3>
      {issues.length === 0 ? (
        <p className="text-xs text-content-muted">No issues reported.</p>
      ) : (
        <ul className="space-y-3">
          {issues.map((issue) => (
            <IssueRow key={issue.code} issue={issue} />
          ))}
        </ul>
      )}
    </section>
  );
}

function HealthContent({ health }: { readonly health: WorkspaceHealth }) {
  const generatedAt = workspaceHealthGeneratedAtLabel(health);
  return (
    <div className="space-y-6">
      <ReadinessBanner health={health} />
      <StatGrid health={health} />
      {!hasWorkspaceHealthData(health) ? (
        <EmptyState
          title="No workspace health signals yet"
          description="Provider, job, storage and extension health will appear here as the studio is used."
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <section aria-label="Provider availability" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Provider availability</h3>
              <BreakdownList rows={providerHealthRows(health)} />
            </section>
            <section aria-label="Job health" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Job health</h3>
              <BreakdownList rows={jobHealthRows(health)} />
            </section>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <StorageCard health={health} />
            <section aria-label="Extension trust" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Extension trust</h3>
              <BreakdownList rows={extensionHealthRows(health)} />
            </section>
          </div>
          <IssuesPanel issues={workspaceHealthIssueRows(health)} />
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Snapshot generated {generatedAt}.</p>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface WorkspaceHealthPanelProps {
  /** Optional project scope; omitted renders workspace-wide health. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace operational health from the `useWorkspaceHealth`
 * query hook (C577 backend / C579 mocks / C580 CI follow-up). Backed by the
 * same hook in mock and live mode; renders explicit loading, error,
 * missing-data, empty and populated states. Every display value comes from
 * `workspaceHealthHelpers` so JSX stays free of inline derivation and both
 * transports render identically. Read-only: readiness issues have no detail
 * route, so rows are non-interactive.
 */
export function WorkspaceHealthPanel({
  projectId,
  title = "Workspace health",
  description = "Authoritative provider, job, storage and extension readiness derived from the studio stores.",
}: WorkspaceHealthPanelProps) {
  const { data, isPending, isError, error, refetch } = useWorkspaceHealth(
    buildWorkspaceHealthOptions(projectId),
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
          <div className="space-y-6" aria-busy="true" aria-label="Loading workspace health">
            <Skeleton className="h-14" />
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
            title="Could not load workspace health"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Health snapshot unavailable"
            description="Workspace readiness is not available right now."
          />
        ) : (
          <HealthContent health={data} />
        )}
      </div>
    </Card>
  );
}

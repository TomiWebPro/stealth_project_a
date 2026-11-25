import { useState } from "react";
import { useProjects, useWorkspaceStats } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceStats, WorkspaceStatsDomain } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceStatsOptions,
  hasWorkspaceStatsData,
  WORKSPACE_STATS_DOMAIN_FILTERS,
  workspaceStatsCards,
  workspaceStatsDomainChipLabel,
  workspaceStatsDomainRows,
  workspaceStatsEmptyDescription,
  workspaceStatsGeneratedAtLabel,
  workspaceStatsScopeChips,
  workspaceStatsSummary,
  workspaceStatsTopDomains,
  type WorkspaceStatsCard,
  type WorkspaceStatsDomainRow,
  type WorkspaceStatsScopeChip,
} from "./workspaceStatsHelpers";

function StatGrid({ stats }: { readonly stats: WorkspaceStats }) {
  const cards: readonly WorkspaceStatsCard[] = workspaceStatsCards(stats);
  return (
    <section aria-label="Workspace statistics totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((card) => (
        <div key={card.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">{card.label}</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-content">{card.value}</p>
          <p className="mt-0.5 text-2xs text-content-muted">{card.hint}</p>
        </div>
      ))}
    </section>
  );
}

function DomainBreakdown({ stats }: { readonly stats: WorkspaceStats }) {
  const rows = workspaceStatsDomainRows(stats);
  return (
    <section aria-label="Zero-filled headline breakdown by domain" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">By domain (all 23)</h3>
      <ul className="flex flex-wrap gap-2">
        {rows.map((row) => (
          <li key={row.domain} className="flex items-center gap-1.5">
            <Badge tone={row.tone}>{row.label}</Badge>
            <span className="text-xs tabular-nums text-content-muted">{row.countLabel}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TopDomainRow({ row }: { readonly row: WorkspaceStatsDomainRow }) {
  return (
    <li className="flex items-center gap-3">
      <Badge tone={row.tone}>{row.label}</Badge>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-overlay" aria-hidden="true">
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${Math.round(row.share * 100)}%` }}
        />
      </div>
      <span className="w-16 shrink-0 text-right text-xs tabular-nums text-content">{row.countLabel}</span>
    </li>
  );
}

function TopDomains({ stats }: { readonly stats: WorkspaceStats }) {
  const rows = workspaceStatsTopDomains(stats);
  return (
    <section aria-label="Active domains by headline count" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Active domains</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-content-muted">No domain has indexed records in this scope.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <TopDomainRow key={row.domain} row={row} />
          ))}
        </ul>
      )}
    </section>
  );
}

function StatsContent({ stats, domain, projectScoped }: {
  readonly stats: WorkspaceStats;
  readonly domain: WorkspaceStatsDomain | undefined;
  readonly projectScoped: boolean;
}) {
  const generatedAt = workspaceStatsGeneratedAtLabel(stats);
  return (
    <div className="space-y-6">
      <StatGrid stats={stats} />
      {!hasWorkspaceStatsData(stats) ? (
        <EmptyState
          title="No workspace statistics in this scope"
          description={workspaceStatsEmptyDescription(domain, projectScoped)}
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <TopDomains stats={stats} />
            <DomainBreakdown stats={stats} />
          </div>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Statistics generated {generatedAt}.</p>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface WorkspaceStatsPanelProps {
  /** Optional initial project scope; omitted renders the workspace-wide rollup. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative cross-domain workspace statistics rollup (C698 backend / C700
 * mocks / C701 CI follow-up), backed by the `useWorkspaceStats` query hook so
 * the same view works in mock and live mode. A domain select and project-scope
 * chips drive the query; every display value is derived in
 * `workspaceStatsHelpers` and agrees with the 23 canonical `/{domain}/stats`
 * headlines. Rendering is read-only (a domain headline has no detail route), so
 * no new route was added. Explicit loading, error, missing-data, empty and
 * populated states are rendered.
 */
export function WorkspaceStatsPanel({
  projectId,
  title = "Workspace statistics",
  description =
    "Authoritative zero-filled headline counts aggregated from all 23 canonical workspace stats derivations.",
}: WorkspaceStatsPanelProps) {
  const [domain, setDomain] = useState<WorkspaceStatsDomain | undefined>(undefined);
  const [scopeProjectId, setScopeProjectId] = useState<string | undefined>(projectId);
  const projects = useProjects().data ?? [];
  const scopeChips: readonly WorkspaceStatsScopeChip[] = workspaceStatsScopeChips(projects);
  const { data, isPending, isError, error, refetch } = useWorkspaceStats(
    buildWorkspaceStatsOptions(domain, scopeProjectId),
  );
  const summary = workspaceStatsSummary(data, domain, Boolean(scopeProjectId));

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={data ? summary : description} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-2xs text-content-subtle">
            Domain
            <select
              aria-label="Filter workspace statistics by domain"
              className="h-8 max-w-56 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
              value={domain ?? ""}
              onChange={(event) =>
                setDomain((event.target.value || undefined) as WorkspaceStatsDomain | undefined)
              }
            >
              {WORKSPACE_STATS_DOMAIN_FILTERS.map((value) => (
                <option key={value ?? "all"} value={value ?? ""}>
                  {workspaceStatsDomainChipLabel(value)}
                </option>
              ))}
            </select>
          </label>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Workspace statistics project scope"
          >
            <span className="mr-1 text-2xs text-content-subtle">Project</span>
            {scopeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                aria-pressed={scopeProjectId === chip.projectId}
                onClick={() => setScopeProjectId(chip.projectId)}
                className={`rounded-full border px-2 py-0.5 text-2xs transition-colors ${
                  scopeProjectId === chip.projectId
                    ? "border-accent/50 bg-accent-muted text-accent"
                    : "border-line bg-surface-raised text-content-muted hover:text-content"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading workspace statistics">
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
            title="Could not load workspace statistics"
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
            description="Workspace headline counts are not available right now."
          />
        ) : (
          <StatsContent stats={data} domain={domain} projectScoped={Boolean(scopeProjectId)} />
        )}
      </div>
    </Card>
  );
}

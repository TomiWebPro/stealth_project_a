import { useState } from "react";
import { useProjects, useWorkspaceWeekdays } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import type { WorkspaceWeekdays } from "../../lib/types";
import { DEFAULT_WORKSPACE_WEEKDAY_WINDOW } from "../../lib/workspaceWeekdays";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceWeekdaysOptions,
  hasWorkspaceWeekdaysData,
  WORKSPACE_WEEKDAY_FILTERS,
  WORKSPACE_WEEKDAY_WINDOWS,
  workspaceWeekdaysCards,
  workspaceWeekdaysDistribution,
  workspaceWeekdaysDomainChipLabel,
  workspaceWeekdaysEmptyDescription,
  workspaceWeekdaysGeneratedAtLabel,
  workspaceWeekdaysRows,
  workspaceWeekdaysScopeChips,
  workspaceWeekdaysSummary,
  workspaceWeekdaysTopDomains,
  workspaceWeekdaysWindowChipLabel,
  type WorkspaceWeekdaysCard,
  type WorkspaceWeekdaysDistributionRow,
  type WorkspaceWeekdaysRow,
  type WorkspaceWeekdaysScopeChip,
} from "./workspaceWeekdaysHelpers";

function StatGrid({ directory }: { readonly directory: WorkspaceWeekdays }) {
  const cards: readonly WorkspaceWeekdaysCard[] = workspaceWeekdaysCards(directory);
  return (
    <section aria-label="Workspace weekday directory totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function WeekdayBar({ row }: { readonly row: WorkspaceWeekdaysDistributionRow }) {
  return (
    <li className="grid grid-cols-[3rem_1fr_4rem] items-center gap-3">
      <span className={`text-xs ${row.isPeak ? "font-semibold text-content" : "text-content-muted"}`}>
        {row.shortLabel}
      </span>
      <div className="h-2 overflow-hidden rounded-full bg-surface-overlay" aria-hidden="true">
        <div
          className={`h-full rounded-full ${row.isPeak ? "bg-accent" : "bg-accent/50"}`}
          style={{ width: row.barWidth }}
        />
      </div>
      <span className="text-right text-xs tabular-nums text-content">
        {row.countLabel}
        {row.isPeak ? <span className="sr-only"> (busiest weekday)</span> : null}
      </span>
    </li>
  );
}

function WeekdayDistribution({ directory }: { readonly directory: WorkspaceWeekdays }) {
  const rows = workspaceWeekdaysDistribution(directory);
  return (
    <section aria-label="Monday-first workspace weekday distribution" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Weekday distribution</h3>
      <ul className="space-y-2.5">
        {rows.map((row) => (
          <WeekdayBar key={row.weekday} row={row} />
        ))}
      </ul>
    </section>
  );
}

function TopDomainRow({ row }: { readonly row: WorkspaceWeekdaysRow }) {
  return (
    <li className="flex items-center gap-3">
      <span className="w-28 shrink-0 truncate text-xs text-content">{row.label}</span>
      <Badge tone={row.tone}>{row.peakWeekdayLabel}</Badge>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-overlay" aria-hidden="true">
        <div className="h-full rounded-full bg-accent" style={{ width: row.barWidth }} />
      </div>
      <span className="w-16 shrink-0 text-right text-xs tabular-nums text-content">
        {row.totalRecordsLabel}
      </span>
      <span className="w-20 shrink-0 text-right text-2xs tabular-nums text-content-muted">
        {row.activeDaysLabel}
      </span>
    </li>
  );
}

function TopDomains({ directory }: { readonly directory: WorkspaceWeekdays }) {
  const rows = workspaceWeekdaysTopDomains(directory);
  return (
    <section aria-label="Busiest domains by weekday record count" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Busiest domains</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-content-muted">No domain has weekday activity in this scope.</p>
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

function DirectoryTable({ directory }: { readonly directory: WorkspaceWeekdays }) {
  const rows = workspaceWeekdaysRows(directory);
  return (
    <section aria-label="Per-domain weekday profile directory" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">All domains (23, zero-filled)</h3>
      <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {rows.map((row) => (
          <li key={row.domain} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5">
              <Badge tone={row.tone}>{row.peakWeekdayLabel}</Badge>
              <span className="truncate text-2xs text-content-muted">{row.label}</span>
              {!row.active ? <span className="shrink-0 text-2xs text-content-subtle">no data</span> : null}
            </span>
            <span className="shrink-0 text-2xs tabular-nums text-content-muted">
              {row.summaryLabel}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DirectoryContent({
  directory,
  domain,
  projectScoped,
}: {
  readonly directory: WorkspaceWeekdays;
  readonly domain: WorkspaceDomain | undefined;
  readonly projectScoped: boolean;
}) {
  const generatedAt = workspaceWeekdaysGeneratedAtLabel(directory);
  return (
    <div className="space-y-6">
      <StatGrid directory={directory} />
      {!hasWorkspaceWeekdaysData(directory) ? (
        <EmptyState
          title="No weekday activity in this scope"
          description={workspaceWeekdaysEmptyDescription(domain, projectScoped)}
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <WeekdayDistribution directory={directory} />
            <TopDomains directory={directory} />
          </div>
          <DirectoryTable directory={directory} />
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Directory generated {generatedAt}.</p>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface WorkspaceWeekdaysPanelProps {
  /** Optional initial project scope; omitted renders the workspace-wide directory. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative cross-domain workspace weekday-profile directory, backed by
 * `useWorkspaceWeekdays` so the same view works in mock and live mode. Domain,
 * project and trailing-window controls drive the query; all display values are
 * derived in `workspaceWeekdaysHelpers` from the canonical calendar-backed
 * snapshot. This read-only view has no detail route. Loading, error, missing,
 * empty and populated states are explicit.
 */
export function WorkspaceWeekdaysPanel({
  projectId,
  title = "Workspace weekday-profile directory",
  description =
    "Authoritative Monday-first per-domain activity profiles aggregated from the canonical workspace calendar derivations.",
}: WorkspaceWeekdaysPanelProps) {
  const [domain, setDomain] = useState<WorkspaceDomain | undefined>(undefined);
  const [scopeProjectId, setScopeProjectId] = useState<string | undefined>(projectId);
  const [window, setWindow] = useState<number>(DEFAULT_WORKSPACE_WEEKDAY_WINDOW);
  const projects = useProjects().data ?? [];
  const scopeChips: readonly WorkspaceWeekdaysScopeChip[] = workspaceWeekdaysScopeChips(projects);
  const { data, isPending, isError, error, refetch } = useWorkspaceWeekdays(
    buildWorkspaceWeekdaysOptions(domain, scopeProjectId, window),
  );
  const summary = workspaceWeekdaysSummary(data, domain, Boolean(scopeProjectId), window);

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
              aria-label="Filter workspace weekday directory by domain"
              className="h-8 max-w-56 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
              value={domain ?? ""}
              onChange={(event) =>
                setDomain((event.target.value || undefined) as WorkspaceDomain | undefined)
              }
            >
              {WORKSPACE_WEEKDAY_FILTERS.map((value) => (
                <option key={value ?? "all"} value={value ?? ""}>
                  {workspaceWeekdaysDomainChipLabel(value)}
                </option>
              ))}
            </select>
          </label>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Workspace weekday directory measurement window"
          >
            <span className="mr-1 text-2xs text-content-subtle">Window</span>
            {WORKSPACE_WEEKDAY_WINDOWS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={window === value}
                onClick={() => setWindow(value)}
                className={`rounded-full border px-2 py-0.5 text-2xs transition-colors ${
                  window === value
                    ? "border-accent/50 bg-accent-muted text-accent"
                    : "border-line bg-surface-raised text-content-muted hover:text-content"
                }`}
              >
                {workspaceWeekdaysWindowChipLabel(value)}
              </button>
            ))}
          </div>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Workspace weekday directory project scope"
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
          <div className="space-y-6" aria-busy="true" aria-label="Loading workspace weekday directory">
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
            title="Could not load workspace weekday directory"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Directory unavailable"
            description="Workspace weekday profiles are not available right now."
          />
        ) : (
          <DirectoryContent directory={data} domain={domain} projectScoped={Boolean(scopeProjectId)} />
        )}
      </div>
    </Card>
  );
}

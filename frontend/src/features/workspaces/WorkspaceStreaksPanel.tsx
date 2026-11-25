import { useState } from "react";
import { useProjects, useWorkspaceStreaks } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import type { WorkspaceStreaks } from "../../lib/workspaceStreaks";
import { DEFAULT_WORKSPACE_STREAK_WINDOW } from "../../lib/workspaceStreaks";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceStreaksOptions,
  hasWorkspaceStreaksData,
  WORKSPACE_STREAK_FILTERS,
  WORKSPACE_STREAK_WINDOWS,
  workspaceStreakLeaders,
  workspaceStreaksCards,
  workspaceStreaksDomainChipLabel,
  workspaceStreaksEmptyDescription,
  workspaceStreaksGeneratedAtLabel,
  workspaceStreaksRows,
  workspaceStreaksScopeChips,
  workspaceStreaksSummary,
  workspaceStreaksWindowChipLabel,
  workspaceStreakToneCounts,
  type WorkspaceStreaksCard,
  type WorkspaceStreaksRow,
  type WorkspaceStreaksScopeChip,
} from "./workspaceStreaksHelpers";

function StatGrid({ directory }: { readonly directory: WorkspaceStreaks }) {
  const cards: readonly WorkspaceStreaksCard[] = workspaceStreaksCards(directory);
  return (
    <section aria-label="Workspace streak directory totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function LeaderRow({ row }: { readonly row: WorkspaceStreaksRow }) {
  return (
    <li className="flex items-center gap-3">
      <span className="w-24 shrink-0 truncate text-xs text-content">{row.label}</span>
      <Badge tone={row.toneBadgeTone}>{`${row.toneGlyph} ${row.toneLabel}`}</Badge>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-overlay" aria-hidden="true">
        <div className="h-full rounded-full bg-accent" style={{ width: row.barWidth }} />
      </div>
      <span className="w-20 shrink-0 text-right text-xs tabular-nums text-content">
        {row.currentStreakLabel}
      </span>
      <span className="w-20 shrink-0 text-right text-2xs tabular-nums text-content-muted">
        {row.longestStreakLabel} best
      </span>
    </li>
  );
}

function StreakLeaders({ directory }: { readonly directory: WorkspaceStreaks }) {
  const rows = workspaceStreakLeaders(directory);
  return (
    <section aria-label="Domains with an active streak" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Active streaks</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-content-muted">No domain has an active-day streak ending today.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <LeaderRow key={row.domain} row={row} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ToneLegend({ directory }: { readonly directory: WorkspaceStreaks }) {
  const buckets = workspaceStreakToneCounts(directory);
  return (
    <section aria-label="Streak tone legend" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Tone legend</h3>
      <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {buckets.map((bucket) => (
          <li key={bucket.tone} className="flex items-center justify-between gap-2">
            <Badge tone={bucket.badgeTone}>{`${bucket.glyph} ${bucket.label}`}</Badge>
            <span className="text-2xs tabular-nums text-content-muted">{bucket.count} domains</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DirectoryTable({ directory }: { readonly directory: WorkspaceStreaks }) {
  const rows = workspaceStreaksRows(directory);
  return (
    <section aria-label="Per-domain streak directory" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">All domains (zero-filled)</h3>
      <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {rows.map((row) => (
          <li key={row.domain} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Badge tone={row.toneBadgeTone}>{row.toneLabel}</Badge>
              {!row.active ? <span className="text-2xs text-content-subtle">no data</span> : null}
            </span>
            <span className="text-2xs tabular-nums text-content-muted">
              {row.currentStreakLabel} / {row.longestStreakLabel} best · {row.activeDaysLabel} active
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
  readonly directory: WorkspaceStreaks;
  readonly domain: WorkspaceDomain | undefined;
  readonly projectScoped: boolean;
}) {
  const generatedAt = workspaceStreaksGeneratedAtLabel(directory);
  return (
    <div className="space-y-6">
      <StatGrid directory={directory} />
      {!hasWorkspaceStreaksData(directory) ? (
        <EmptyState
          title="No streak data in this scope"
          description={workspaceStreaksEmptyDescription(domain, projectScoped)}
        />
      ) : (
        <>
          <StreakLeaders directory={directory} />
          <div className="grid gap-6 lg:grid-cols-2">
            <ToneLegend directory={directory} />
            <DirectoryTable directory={directory} />
          </div>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Directory generated {generatedAt}.</p>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface WorkspaceStreaksPanelProps {
  /** Optional initial project scope; omitted renders the workspace-wide directory. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative cross-domain workspace activity-streak directory (C719 mocks
 * follow-up), backed by the `useWorkspaceStreaks` query hook so the same view works
 * in mock and live mode. A domain select, project-scope chips and a window chip
 * group drive the query; every display value is derived in
 * `workspaceStreaksHelpers` and agrees with the canonical 23 `/{domain}/calendar`
 * active-day derivations. Rendering is read-only (a streak has no detail route),
 * so no new route was added. Explicit loading, error, missing-data, empty and
 * populated states are rendered.
 */
export function WorkspaceStreaksPanel({
  projectId,
  title = "Workspace activity-streak directory",
  description =
    "Authoritative per-domain current and longest active-day streaks aggregated from the canonical workspace calendar derivations.",
}: WorkspaceStreaksPanelProps) {
  const [domain, setDomain] = useState<WorkspaceDomain | undefined>(undefined);
  const [scopeProjectId, setScopeProjectId] = useState<string | undefined>(projectId);
  const [window, setWindow] = useState<number>(DEFAULT_WORKSPACE_STREAK_WINDOW);
  const projects = useProjects().data ?? [];
  const scopeChips: readonly WorkspaceStreaksScopeChip[] = workspaceStreaksScopeChips(projects);
  const { data, isPending, isError, error, refetch } = useWorkspaceStreaks(
    buildWorkspaceStreaksOptions(domain, scopeProjectId, window),
  );
  const summary = workspaceStreaksSummary(data, domain, Boolean(scopeProjectId), window);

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
              aria-label="Filter workspace streak directory by domain"
              className="h-8 max-w-56 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
              value={domain ?? ""}
              onChange={(event) =>
                setDomain((event.target.value || undefined) as WorkspaceDomain | undefined)
              }
            >
              {WORKSPACE_STREAK_FILTERS.map((value) => (
                <option key={value ?? "all"} value={value ?? ""}>
                  {workspaceStreaksDomainChipLabel(value)}
                </option>
              ))}
            </select>
          </label>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Workspace streak directory measurement window"
          >
            <span className="mr-1 text-2xs text-content-subtle">Window</span>
            {WORKSPACE_STREAK_WINDOWS.map((value) => (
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
                {workspaceStreaksWindowChipLabel(value)}
              </button>
            ))}
          </div>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Workspace streak directory project scope"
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
          <div className="space-y-6" aria-busy="true" aria-label="Loading workspace streak directory">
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
            title="Could not load workspace streak directory"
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
            description="Workspace activity-streak counts are not available right now."
          />
        ) : (
          <DirectoryContent directory={data} domain={domain} projectScoped={Boolean(scopeProjectId)} />
        )}
      </div>
    </Card>
  );
}

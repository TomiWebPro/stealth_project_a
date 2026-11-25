import { useState } from "react";
import { useProjects, useWorkspaceFeeds } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceFeedsOptions,
  hasWorkspaceFeedsData,
  WORKSPACE_FEED_FILTERS,
  workspaceFeedsCards,
  workspaceFeedsDomainChipLabel,
  workspaceFeedsEmptyDescription,
  workspaceFeedsGeneratedAtLabel,
  workspaceFeedsRows,
  workspaceFeedsScopeChips,
  workspaceFeedsSummary,
  workspaceFeedsTopFeeds,
  type WorkspaceFeedsCard,
  type WorkspaceFeedsRow,
  type WorkspaceFeedsScopeChip,
} from "./workspaceFeedsHelpers";
import type { WorkspaceFeeds } from "../../lib/workspaceFeeds";

function StatGrid({ directory }: { readonly directory: WorkspaceFeeds }) {
  const cards: readonly WorkspaceFeedsCard[] = workspaceFeedsCards(directory);
  return (
    <section aria-label="Workspace feed directory totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function FeedRow({ row }: { readonly row: WorkspaceFeedsRow }) {
  return (
    <li className="flex items-center gap-3">
      <Badge tone={row.tone}>{row.label}</Badge>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-overlay" aria-hidden="true">
        <div className="h-full rounded-full bg-accent" style={{ width: row.barWidth }} />
      </div>
      <span className="w-20 shrink-0 text-right text-xs tabular-nums text-content">{row.totalLabel}</span>
      <span className="w-28 shrink-0 text-right text-2xs tabular-nums text-content-muted">{row.newestDayLabel}</span>
    </li>
  );
}

function TopFeeds({ directory }: { readonly directory: WorkspaceFeeds }) {
  const rows = workspaceFeedsTopFeeds(directory);
  return (
    <section aria-label="Largest feeds by indexed items" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Largest feeds</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-content-muted">No feed has indexed items in this scope.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <FeedRow key={row.domain} row={row} />
          ))}
        </ul>
      )}
    </section>
  );
}

function DirectoryTable({ directory }: { readonly directory: WorkspaceFeeds }) {
  const rows = workspaceFeedsRows(directory);
  return (
    <section aria-label="Per-domain feed size and recency directory" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">All feeds (23, zero-filled)</h3>
      <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {rows.map((row) => (
          <li key={row.domain} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Badge tone={row.tone}>{row.label}</Badge>
              {!row.active ? <span className="text-2xs text-content-subtle">no data</span> : null}
            </span>
            <span className="text-2xs tabular-nums text-content-muted">
              {row.totalLabel} · {row.newestDayLabel}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DirectoryContent({ directory, domain, projectScoped }: {
  readonly directory: WorkspaceFeeds;
  readonly domain: WorkspaceDomain | undefined;
  readonly projectScoped: boolean;
}) {
  const generatedAt = workspaceFeedsGeneratedAtLabel(directory);
  return (
    <div className="space-y-6">
      <StatGrid directory={directory} />
      {!hasWorkspaceFeedsData(directory) ? (
        <EmptyState
          title="No feed data in this scope"
          description={workspaceFeedsEmptyDescription(domain, projectScoped)}
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <TopFeeds directory={directory} />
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

export interface WorkspaceFeedsPanelProps {
  /** Optional initial project scope; omitted renders the workspace-wide directory. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative cross-domain workspace feed directory (C707 backend / C708
 * mocks follow-up), backed by the `useWorkspaceFeeds` query hook so the same
 * view works in mock and live mode. A feed select and project-scope chips drive
 * the query; every display value is derived in `workspaceFeedsHelpers` and
 * agrees with the canonical 23 `/{domain}/feed` + `/{domain}/calendar` views.
 * Rendering is read-only (a feed headline has no detail route), so no new route
 * was added. Explicit loading, error, missing-data, empty and populated states
 * are rendered.
 */
export function WorkspaceFeedsPanel({
  projectId,
  title = "Workspace feed directory",
  description =
    "Authoritative per-domain feed item counts and newest active days aggregated from the canonical workspace feed and calendar derivations.",
}: WorkspaceFeedsPanelProps) {
  const [domain, setDomain] = useState<WorkspaceDomain | undefined>(undefined);
  const [scopeProjectId, setScopeProjectId] = useState<string | undefined>(projectId);
  const projects = useProjects().data ?? [];
  const scopeChips: readonly WorkspaceFeedsScopeChip[] = workspaceFeedsScopeChips(projects);
  const { data, isPending, isError, error, refetch } = useWorkspaceFeeds(
    buildWorkspaceFeedsOptions(domain, scopeProjectId),
  );
  const summary = workspaceFeedsSummary(data, domain, Boolean(scopeProjectId));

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
            Feed
            <select
              aria-label="Filter workspace feed directory by domain"
              className="h-8 max-w-56 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
              value={domain ?? ""}
              onChange={(event) =>
                setDomain((event.target.value || undefined) as WorkspaceDomain | undefined)
              }
            >
              {WORKSPACE_FEED_FILTERS.map((value) => (
                <option key={value ?? "all"} value={value ?? ""}>
                  {workspaceFeedsDomainChipLabel(value)}
                </option>
              ))}
            </select>
          </label>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Workspace feed directory project scope"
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
          <div className="space-y-6" aria-busy="true" aria-label="Loading workspace feed directory">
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
            title="Could not load workspace feed directory"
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
            description="Workspace feed item counts are not available right now."
          />
        ) : (
          <DirectoryContent directory={data} domain={domain} projectScoped={Boolean(scopeProjectId)} />
        )}
      </div>
    </Card>
  );
}

import { useState } from "react";
import { useUploadDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildUploadDomainOverviewOptions,
  DEFAULT_UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasUploadDomainOverviewData,
  UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMITS,
  uploadDomainOverviewEmptyDescription,
  uploadDomainOverviewGeneratedAtLabel,
  uploadDomainOverviewLimitChipLabel,
  uploadDomainOverviewProjectRows,
  uploadDomainOverviewRecentRows,
  uploadDomainOverviewStatRows,
  uploadDomainOverviewStatusRows,
  uploadDomainOverviewSummary,
} from "./uploadDomainOverviewHelpers";
import type { UploadFeedRow } from "./uploadFeedHelpers";
import type { UploadProjectRow, UploadStatsCard, UploadStatusRow } from "./uploadStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly UploadStatsCard[] }) {
  return (
    <section aria-label="Upload overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function StatusRows({ rows }: { readonly rows: readonly UploadStatusRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.status} className="flex items-center gap-3">
          <span className="w-24 shrink-0">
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

function ProjectRows({ rows }: { readonly rows: readonly UploadProjectRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.projectId} className="flex items-center gap-3">
          <span className="w-24 shrink-0 truncate text-xs text-content" title={row.projectId}>
            {row.label}
          </span>
          <ProgressBar
            value={row.fraction}
            label={`${row.label} completion`}
            className="flex-1"
          />
          <span className="w-12 shrink-0 text-right text-2xs tabular-nums text-content">
            {row.completed}/{row.total}
          </span>
          <span className="w-16 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.bytesLabel}
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentRow({
  row,
  onOpen,
}: {
  readonly row: UploadFeedRow;
  readonly onOpen: (row: UploadFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.filename}>
          {row.filename}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="tabular-nums">{row.sizeLabel}</span> /{" "}
          <span className="tabular-nums">{row.declaredSizeLabel}</span> · {row.contentType}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <Button variant="secondary" size="sm" className="mt-1" onClick={() => onOpen(row)}>
          Open
        </Button>
      </div>
    </li>
  );
}

export interface UploadDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative upload-domain overview (C504/C506/C507 follow-up), backed by
 * the `useUploadDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope upload counts and zero-filled status/project
 * breakdowns with a bounded newest-first recent-ticket page. Renders explicit
 * loading, error, missing-data, empty and populated states; every display value
 * is derived in `uploadDomainOverviewHelpers` (which reuses the canonical
 * stats/feed view models so the overview cannot drift from those panels). Recent
 * rows deep-link to the existing project-detail route without adding a route.
 */
export function UploadDomainOverviewPanel({
  projectId,
  title = "Upload overview",
  description = "Authoritative upload counts and breakdowns with the newest tickets across the workspace.",
}: UploadDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = useUploadDomainOverview(
    buildUploadDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = uploadDomainOverviewStatRows(data);
  const statuses = uploadDomainOverviewStatusRows(data);
  const projects = uploadDomainOverviewProjectRows(data);
  const recent = uploadDomainOverviewRecentRows(data);
  const summary = uploadDomainOverviewSummary(data);
  const generatedAt = uploadDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Recent upload tickets shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {uploadDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading upload overview">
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
            title="Could not load the upload overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Upload overview unavailable"
            description="The authoritative upload snapshot is not available right now."
          />
        ) : !hasUploadDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No upload tickets yet"
              description={uploadDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Tickets by status" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Tickets by status</h3>
                <StatusRows rows={statuses} />
              </section>
              <section aria-label="Uploads by project" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Uploads by project</h3>
                {projects.length === 0 ? (
                  <p className="text-xs text-content-muted">No projects in this scope.</p>
                ) : (
                  <ProjectRows rows={projects} />
                )}
              </section>
            </div>

            <section aria-label="Newest upload tickets" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest upload tickets
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No tickets in this page.
                </p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow
                      key={row.id}
                      row={row}
                      onOpen={(target) => navigate("projects", { projectId: target.projectId })}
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

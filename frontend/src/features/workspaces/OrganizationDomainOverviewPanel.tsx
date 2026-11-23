import { useState } from "react";
import { useOrganizationDomainOverview, useOrganizations } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { OrganizationFeedRow } from "./organizationFeedHelpers";
import {
  buildOrganizationDomainOverviewOptions,
  DEFAULT_ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasOrganizationDomainOverviewData,
  ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMITS,
  organizationDomainOverviewAverageLabel,
  organizationDomainOverviewEmptyDescription,
  organizationDomainOverviewGeneratedAtLabel,
  organizationDomainOverviewLimitChipLabel,
  organizationDomainOverviewMemberRows,
  organizationDomainOverviewNewestLabel,
  organizationDomainOverviewRecentRows,
  organizationDomainOverviewRoleRows,
  organizationDomainOverviewStatRows,
  organizationDomainOverviewSummary,
} from "./organizationDomainOverviewHelpers";
import type {
  OrganizationMemberRow,
  OrganizationRoleRow,
  OrganizationStatsStat,
} from "./organizationStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly OrganizationStatsStat[] }) {
  return (
    <section aria-label="Organization overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function RoleRows({ rows }: { readonly rows: readonly OrganizationRoleRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.role} className="flex items-center gap-3">
          <span className="w-16 shrink-0">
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

function MemberRows({ rows }: { readonly rows: readonly OrganizationMemberRow[] }) {
  if (rows.length === 0) {
    return <p className="text-xs text-content-muted">No organizations in this scope.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.orgId} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-xs text-content-muted" title={row.orgId}>
            {row.label}
          </span>
          <ProgressBar value={row.fraction} label={`${row.label} member share`} className="flex-1" />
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

function RecentRow({ row }: { readonly row: OrganizationFeedRow }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.name}>
          {row.name}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.slug}>
          @{row.slug}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          <Badge tone="neutral">{row.memberLabel}</Badge>
          <Badge tone="info">{row.projectLabel}</Badge>
        </div>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.timestamp}>
        {row.relativeTime}
      </time>
    </li>
  );
}

export interface OrganizationDomainOverviewPanelProps {
  /** Optional organization scope; omitted describes the whole workspace. */
  readonly orgId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative organization-domain overview (C541/C543/C544 follow-up), backed
 * by the `useOrganizationDomainOverview` query hook so the same view works in
 * mock and live mode. Combines whole-scope membership counts and zero-filled
 * role/per-organization breakdowns with a bounded newest-first recent-org page.
 * Renders explicit loading, error, missing-data, empty and populated states;
 * every display value is derived in `organizationDomainOverviewHelpers` (which
 * reuses the canonical stats/feed view models so the overview cannot drift from
 * those panels). Rows stay read-only because there is no organization-detail
 * route; no new route was added.
 */
export function OrganizationDomainOverviewPanel({
  orgId,
  title = "Organization overview",
  description = "Authoritative membership metrics, breakdowns and the newest organizations.",
}: OrganizationDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const { data, isPending, isError, error, refetch } = useOrganizationDomainOverview(
    buildOrganizationDomainOverviewOptions(orgId, recentLimit),
  );
  const organizations = useOrganizations().data ?? [];
  const orgNames: Record<string, string> = {};
  for (const org of organizations) orgNames[org.id] = org.name;

  const rows = organizationDomainOverviewStatRows(data);
  const roles = organizationDomainOverviewRoleRows(data);
  const members = organizationDomainOverviewMemberRows(data, orgNames);
  const recent = organizationDomainOverviewRecentRows(data);
  const summary = organizationDomainOverviewSummary(data);
  const average = organizationDomainOverviewAverageLabel(data);
  const newest = organizationDomainOverviewNewestLabel(data);
  const generatedAt = organizationDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Recent organizations shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {organizationDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading organization overview">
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
            title="Could not load the organization overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Organization overview unavailable"
            description="The authoritative organization snapshot is not available right now."
          />
        ) : !hasOrganizationDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No organizations in this scope"
              description={organizationDomainOverviewEmptyDescription(Boolean(orgId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">{`Avg members / org: ${average}`}</Badge>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Members by role" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Members by role</h3>
                <RoleRows rows={roles} />
              </section>
              <section aria-label="Members by organization" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Members by organization</h3>
                <MemberRows rows={members} />
              </section>
            </div>

            <section aria-label="Newest organizations" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest organizations
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No recent organizations in this page.
                </p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow key={row.id} row={row} />
                  ))}
                </ol>
              )}
            </section>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newest ? <span>Newest organization {newest}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

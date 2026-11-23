import { useState } from "react";
import { useOrganizations, useUserDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { UserFeedRow } from "./userFeedHelpers";
import {
  buildUserDomainOverviewOptions,
  DEFAULT_USER_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasUserDomainOverviewData,
  USER_DOMAIN_OVERVIEW_RECENT_LIMITS,
  userDomainOverviewAverageLabel,
  userDomainOverviewEmptyDescription,
  userDomainOverviewGeneratedAtLabel,
  userDomainOverviewLimitChipLabel,
  userDomainOverviewNewestLabel,
  userDomainOverviewOrganizationRows,
  userDomainOverviewRecentRows,
  userDomainOverviewRoleRows,
  userDomainOverviewStatRows,
  userDomainOverviewSummary,
} from "./userDomainOverviewHelpers";
import type {
  UserOrganizationRow,
  UserRoleRow,
  UserStatsStat,
} from "./userStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly UserStatsStat[] }) {
  return (
    <section aria-label="User overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-5">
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

function RoleRows({ rows }: { readonly rows: readonly UserRoleRow[] }) {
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

function OrganizationRows({ rows }: { readonly rows: readonly UserOrganizationRow[] }) {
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

function AccountRow({ row }: { readonly row: UserFeedRow }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-overlay text-xs font-semibold text-content-muted"
      >
        {row.avatarInitial}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.email}>
          {row.displayName}
        </p>
        <p className="truncate text-2xs text-content-muted" title={row.email}>
          {row.email || row.userId}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        {row.hasAvatar ? <Badge tone="info">avatar</Badge> : null}
        <Badge tone="neutral">{row.membershipLabel}</Badge>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.createdAt}>
        {row.relativeTime}
      </time>
    </li>
  );
}

export interface UserDomainOverviewPanelProps {
  /** Optional organization scope; narrows membership breakdowns, not identity totals. */
  readonly orgId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative user-domain overview (C549/C550/C551 follow-up), backed by the
 * `useUserDomainOverview` query hook so the same view works in mock and live mode.
 * Combines whole-scope community counts and zero-filled role/per-organization
 * breakdowns with a bounded newest-first account page. Renders explicit loading,
 * error, missing-data, empty and populated states; every display value is derived
 * in `userDomainOverviewHelpers` (which reuses the canonical stats/feed view models
 * so the overview cannot drift from those panels). Rows stay read-only because
 * there is no user-detail route; no new route was added.
 */
export function UserDomainOverviewPanel({
  orgId,
  title = "User overview",
  description = "Authoritative community metrics, breakdowns and the newest accounts.",
}: UserDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_USER_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const { data, isPending, isError, error, refetch } = useUserDomainOverview(
    buildUserDomainOverviewOptions(orgId, recentLimit),
  );
  const organizations = useOrganizations().data ?? [];
  const orgNames: Record<string, string> = {};
  for (const org of organizations) orgNames[org.id] = org.name;

  const rows = userDomainOverviewStatRows(data);
  const roles = userDomainOverviewRoleRows(data);
  const organizationsRows = userDomainOverviewOrganizationRows(data, orgNames);
  const recent = userDomainOverviewRecentRows(data);
  const summary = userDomainOverviewSummary(data);
  const average = userDomainOverviewAverageLabel(data);
  const newest = userDomainOverviewNewestLabel(data);
  const generatedAt = userDomainOverviewGeneratedAtLabel(data);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader
            title={title}
            description={!hasUserDomainOverviewData(data) ? description : summary}
          />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Recent accounts shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {USER_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {userDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading user overview">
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
            title="Could not load the user overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="User overview unavailable"
            description="The authoritative user snapshot is not available right now."
          />
        ) : !hasUserDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No users in this scope"
              description={userDomainOverviewEmptyDescription(Boolean(orgId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">{`Avg memberships / user: ${average}`}</Badge>
              {orgId ? (
                <Badge tone="neutral">Membership breakdowns scoped to one organization</Badge>
              ) : null}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Memberships by role" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Memberships by role</h3>
                <RoleRows rows={roles} />
              </section>
              <section aria-label="Memberships by organization" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Memberships by organization</h3>
                <OrganizationRows rows={organizationsRows} />
              </section>
            </div>

            <section aria-label="Newest accounts" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest accounts
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">No recent accounts in this page.</p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <AccountRow key={row.key} row={row} />
                  ))}
                </ol>
              )}
            </section>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newest ? <span>Newest account {newest}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

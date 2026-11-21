import { useMembershipStats, useOrganizations } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { MemberRole, MembershipStats } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  hasMembershipStatsData,
  membershipAverageLabel,
  membershipOrganizationRows,
  membershipRoleRows,
  membershipStatsCards,
  membershipStatsGeneratedAtLabel,
  type MembershipOrganizationRow,
  type MembershipRoleRow,
} from "./membershipStatsHelpers";

function StatGrid({ stats }: { readonly stats: MembershipStats }) {
  const cards = membershipStatsCards(stats);
  return (
    <section
      aria-label="Membership totals"
      className="grid grid-cols-2 gap-3 md:grid-cols-4"
    >
      {cards.map((card) => (
        <div key={card.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">
            {card.label}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-content">{card.value}</p>
          <p className="mt-0.5 text-2xs text-content-muted">{card.hint}</p>
        </div>
      ))}
    </section>
  );
}

function RoleRows({ rows }: { readonly rows: readonly MembershipRoleRow[] }) {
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

function OrganizationRows({ rows }: { readonly rows: readonly MembershipOrganizationRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.orgId} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-xs text-content-muted" title={row.orgId}>
            {row.label}
          </span>
          <ProgressBar
            value={row.fraction}
            label={`${row.label} member share`}
            className="flex-1"
          />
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

function MembershipStatsContent({
  stats,
  orgNames,
  scoped,
}: {
  readonly stats: MembershipStats;
  readonly orgNames: Readonly<Record<string, string>>;
  readonly scoped: boolean;
}) {
  const generatedAt = membershipStatsGeneratedAtLabel(stats);
  const roles = membershipRoleRows(stats);
  const organizations = membershipOrganizationRows(stats, orgNames);

  return (
    <div className="space-y-6">
      <StatGrid stats={stats} />
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="info">{`Avg memberships / user: ${membershipAverageLabel(stats)}`}</Badge>
        {scoped ? (
          <Badge tone="neutral">Metrics scoped to one organization</Badge>
        ) : null}
      </div>
      {!hasMembershipStatsData(stats) ? (
        <EmptyState
          title="No memberships in this scope"
          description="Memberships will populate these metrics as organizations and users join."
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <section aria-label="Memberships by role" className="rounded-md border border-line p-4">
              <h3 className="mb-3 text-sm font-medium text-content">Memberships by role</h3>
              <RoleRows rows={roles} />
            </section>
            <section
              aria-label="Memberships by organization"
              className="rounded-md border border-line p-4"
            >
              <h3 className="mb-3 text-sm font-medium text-content">Memberships by organization</h3>
              {organizations.length === 0 ? (
                <p className="text-xs text-content-muted">No organizations in this scope.</p>
              ) : (
                <OrganizationRows rows={organizations} />
              )}
            </section>
          </div>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Metrics generated {generatedAt}.</p>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface MembershipStatsPanelProps {
  /** Optional organization scope; omitted renders the workspace-wide snapshot. */
  readonly orgId?: string;
  /** Optional canonical membership-role scope for the snapshot. */
  readonly role?: MemberRole;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace membership metrics (C361/C363/C364 follow-up), backed
 * by the `useMembershipStats` query hook so the same view works in mock and live
 * mode. The optional `orgId`/`role` narrow the snapshot via the canonical
 * `/memberships/stats` query. Renders explicit loading, error, missing-data,
 * empty and populated states; every display value comes from
 * `membershipStatsHelpers` so JSX stays free of inline derivation. No new route
 * is added.
 */
export function MembershipStatsPanel({
  orgId,
  role,
  title = "Membership stats",
  description = "Authoritative membership metrics derived from the organization and member stores.",
}: MembershipStatsPanelProps) {
  const { data, isPending, isError, error, refetch } = useMembershipStats(
    orgId || role ? { orgId, role } : undefined,
  );
  const organizations = useOrganizations().data ?? [];
  const orgNames: Record<string, string> = {};
  for (const org of organizations) orgNames[org.id] = org.name;

  return (
    <Card>
      <div className="p-4">
        <SectionHeader title={title} description={description} />
      </div>
      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading membership statistics">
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
            title="Could not load membership statistics"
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
            description="Membership metrics are not available right now."
          />
        ) : (
          <MembershipStatsContent
            stats={data}
            orgNames={orgNames}
            scoped={Boolean(orgId || role)}
          />
        )}
      </div>
    </Card>
  );
}

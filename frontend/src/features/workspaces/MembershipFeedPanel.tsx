import { useState } from "react";
import { useMembershipFeed } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { MemberRole } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildMembershipFeedOptions,
  membershipFeedEmptyDescription,
  membershipFeedGeneratedAtLabel,
  membershipFeedRoleFilterLabel,
  membershipFeedRows,
  membershipFeedSummary,
  MEMBERSHIP_FEED_LIMITS,
  MEMBERSHIP_FEED_ROLES,
  type MembershipFeedRow,
} from "./membershipFeedHelpers";

function MembershipRow({ row }: { readonly row: MembershipFeedRow }) {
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
        <p className="mt-1 truncate text-2xs text-content-subtle" title={row.orgName}>
          {row.orgName}
          {row.orgHandle ? <span className="ml-1">· {row.orgHandle}</span> : null}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        {row.hasAvatar ? <Badge tone="info">avatar</Badge> : null}
        <Badge tone={row.roleTone}>{row.roleLabel}</Badge>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.joinedAt}>
        {row.relativeTime}
      </time>
    </li>
  );
}

export interface MembershipFeedPanelProps {
  /** Optional organization scope; narrows the feed to one organization. */
  readonly orgId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative membership feed (C358/C359/C360 follow-up), backed by the
 * `useMembershipFeed` query hook so the same view works in mock and live mode.
 * Organization and role filter chips plus a bounded page-size select narrow the
 * newest-first rows. Renders explicit loading, error, missing-data, empty and
 * populated states; every display value comes from `membershipFeedHelpers` so
 * the JSX stays free of inline derivation. Rows stay read-only because there is
 * no membership-detail route; no new route was added.
 */
export function MembershipFeedPanel({
  orgId,
  title = "Membership feed",
  description = "Newest-first organization memberships derived from the authoritative member store.",
}: MembershipFeedPanelProps) {
  const [role, setRole] = useState<MemberRole | undefined>(undefined);
  const [limit, setLimit] = useState(25);
  const { data, isPending, isError, error, refetch } = useMembershipFeed(
    buildMembershipFeedOptions(orgId, role, limit),
  );
  const rows = membershipFeedRows(data);
  const summary = membershipFeedSummary(rows, data?.total);
  const generatedAt = membershipFeedGeneratedAtLabel(data);
  const scoped = Boolean(orgId || role);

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
          aria-label="Filter memberships by role"
        >
          <span className="text-2xs text-content-subtle">Role</span>
          {MEMBERSHIP_FEED_ROLES.map((value) => (
            <Button
              key={value ?? "all"}
              variant={role === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
            >
              {membershipFeedRoleFilterLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Memberships to show"
        >
          <span className="text-2xs text-content-subtle">Show</span>
          {MEMBERSHIP_FEED_LIMITS.map((value) => (
            <Button
              key={value}
              variant={limit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={limit === value}
              onClick={() => setLimit(value)}
            >
              {value}
            </Button>
          ))}
          {orgId ? <Badge tone="neutral">Scoped to one organization</Badge> : null}
        </div>
      </div>

      <div className="border-t border-line">
        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading memberships">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load memberships"
              description={errorMessage(error)}
              action={
                <Button variant="primary" size="sm" onClick={() => void refetch()}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : !data ? (
          <div className="p-4">
            <EmptyState
              title="Membership feed unavailable"
              description="No authoritative membership feed could be resolved right now."
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No memberships in this scope" description={membershipFeedEmptyDescription(scoped)} />
          </div>
        ) : (
          <>
            <ol className="divide-y divide-line">
              {rows.map((row) => (
                <MembershipRow key={row.key} row={row} />
              ))}
            </ol>
            {generatedAt ? (
              <p className="border-t border-line px-4 py-2 text-2xs text-content-subtle">
                Feed generated {generatedAt}.
              </p>
            ) : null}
          </>
        )}
      </div>
    </Card>
  );
}

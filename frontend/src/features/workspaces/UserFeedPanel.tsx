import { useState } from "react";
import { useUserFeed } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildUserFeedOptions,
  userFeedEmptyDescription,
  userFeedGeneratedAtLabel,
  userFeedRows,
  userFeedSummary,
  USER_FEED_LIMITS,
  type UserFeedRow,
} from "./userFeedHelpers";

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

export interface UserFeedPanelProps {
  /** Optional organization scope; narrows membership counts, not the account list. */
  readonly orgId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative user/account feed (C341/C343/C344 follow-up), backed by the
 * `useUserFeed` query hook so the same view works in mock and live mode. The
 * optional `orgId` narrows only each account's membership activity — the account
 * list and total stay global, matching the `/users/feed?org_id=` contract.
 * Renders explicit loading, error, missing-data, empty and populated states;
 * every display value comes from `userFeedHelpers` so JSX stays free of inline
 * derivation. Rows stay read-only because there is no user-detail route; no new
 * route was added.
 */
export function UserFeedPanel({
  orgId,
  title = "User feed",
  description = "Newest-first registered accounts derived from the authoritative user store.",
}: UserFeedPanelProps) {
  const [limit, setLimit] = useState(25);
  const { data, isPending, isError, error, refetch } = useUserFeed(
    buildUserFeedOptions(orgId, limit),
  );
  const rows = userFeedRows(data);
  const summary = userFeedSummary(rows, data?.total);
  const generatedAt = userFeedGeneratedAtLabel(data);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={rows.length === 0 ? description : summary} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Accounts to show">
          <span className="text-2xs text-content-subtle">Show</span>
          {USER_FEED_LIMITS.map((value) => (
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
          {orgId ? (
            <Badge tone="neutral">Membership counts scoped to one organization</Badge>
          ) : null}
        </div>
      </div>

      <div className="border-t border-line">
        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading accounts">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load accounts"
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
              title="User feed unavailable"
              description="No authoritative account feed could be resolved right now."
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No accounts in this scope" description={userFeedEmptyDescription(Boolean(orgId))} />
          </div>
        ) : (
          <>
            <ol className="divide-y divide-line">
              {rows.map((row) => (
                <AccountRow key={row.key} row={row} />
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

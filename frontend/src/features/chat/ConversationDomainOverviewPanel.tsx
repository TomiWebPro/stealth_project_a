import { useState } from "react";
import { useConversationDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { ConversationFeedRow } from "./conversationFeedHelpers";
import {
  buildConversationDomainOverviewOptions,
  CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMITS,
  conversationDomainOverviewEmptyDescription,
  conversationDomainOverviewGeneratedAtLabel,
  conversationDomainOverviewLimitChipLabel,
  conversationDomainOverviewRecentRows,
  conversationDomainOverviewRoleRows,
  conversationDomainOverviewStatRows,
  conversationDomainOverviewStatusRows,
  conversationDomainOverviewSummary,
  DEFAULT_CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasConversationDomainOverviewData,
} from "./conversationDomainOverviewHelpers";
import type { ConversationRoleRow, ConversationStatsStat, ConversationStatusRow } from "./conversationStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly ConversationStatsStat[] }) {
  return (
    <section aria-label="Conversation overview totals" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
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

function DistributionRows({
  rows,
  kind,
}: {
  readonly rows: readonly (ConversationRoleRow | ConversationStatusRow)[];
  readonly kind: "role" | "status";
}) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => {
        const key = kind === "role" ? (row as ConversationRoleRow).role : (row as ConversationStatusRow).status;
        return (
          <li key={key} className="flex items-center gap-3">
            <span className="w-20 shrink-0">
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
        );
      })}
    </ul>
  );
}

function RecentRow({
  row,
  onOpen,
}: {
  readonly row: ConversationFeedRow;
  readonly onOpen: (row: ConversationFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.roleTone}>{row.roleLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.title}>
          {row.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="tabular-nums">{row.messageLabel}</span>
        </p>
        <p className={`mt-1 truncate text-xs ${row.hasPreview ? "text-content-muted" : "text-content-subtle italic"}`}>
          {row.excerpt}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <div className="mt-1 flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => onOpen(row)}>
            Open
          </Button>
        </div>
      </div>
    </li>
  );
}

export interface ConversationDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative conversation-domain overview (C488/C490/C491 follow-up), backed
 * by the `useConversationDomainOverview` query hook so the same view works in
 * mock and live mode. Combines whole-scope conversation/message totals and
 * zero-filled role/status breakdowns with a bounded newest-first recent
 * conversation page. Renders explicit loading, error, missing-data, empty and
 * populated states; every display value is derived in
 * `conversationDomainOverviewHelpers` (which reuses the canonical stats/feed
 * view models so the overview cannot drift from those panels). Recent rows
 * deep-link to the existing chat route with the selected conversation.
 */
export function ConversationDomainOverviewPanel({
  projectId,
  title = "Conversation overview",
  description = "Authoritative conversation metrics and breakdowns with the newest threads across the workspace.",
}: ConversationDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = useConversationDomainOverview(
    buildConversationDomainOverviewOptions(projectId, recentLimit),
  );

  const rows = conversationDomainOverviewStatRows(data);
  const roles = conversationDomainOverviewRoleRows(data);
  const statuses = conversationDomainOverviewStatusRows(data);
  const recent = conversationDomainOverviewRecentRows(data);
  const summary = conversationDomainOverviewSummary(data);
  const generatedAt = conversationDomainOverviewGeneratedAtLabel(data);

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
          aria-label="Recent conversations shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {CONVERSATION_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {conversationDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading conversation overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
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
            title="Could not load the conversation overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Conversation overview unavailable"
            description="The authoritative conversation snapshot is not available right now."
          />
        ) : !hasConversationDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No conversations yet"
              description={conversationDomainOverviewEmptyDescription(Boolean(projectId))}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <StatGrid rows={rows} />

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-label="Messages by role" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Messages by role</h3>
                <DistributionRows rows={roles} kind="role" />
              </section>
              <section aria-label="Messages by status" className="rounded-md border border-line p-4">
                <h3 className="mb-3 text-sm font-medium text-content">Messages by status</h3>
                <DistributionRows rows={statuses} kind="status" />
              </section>
            </div>

            <section aria-label="Newest conversations" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest conversations
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">
                  No conversations in this page.
                </p>
              ) : (
                <ol className="divide-y divide-line">
                  {recent.map((row) => (
                    <RecentRow
                      key={row.id}
                      row={row}
                      onOpen={(target) => navigate("chat", { conversationId: target.conversationId })}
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

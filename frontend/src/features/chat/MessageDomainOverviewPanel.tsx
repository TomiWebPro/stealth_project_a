import { useState } from "react";
import { useMessageDomainOverview } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { MessageRole } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import type { MessageFeedRow } from "./messageFeedHelpers";
import {
  buildMessageDomainOverviewOptions,
  DEFAULT_MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasMessageDomainOverviewData,
  MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMITS,
  MESSAGE_DOMAIN_OVERVIEW_ROLE_FILTERS,
  messageDomainOverviewConversationRows,
  messageDomainOverviewEmptyDescription,
  messageDomainOverviewGeneratedAtLabel,
  messageDomainOverviewLimitChipLabel,
  messageDomainOverviewNewestLabel,
  messageDomainOverviewRecentRows,
  messageDomainOverviewRoleChipLabel,
  messageDomainOverviewRoleRows,
  messageDomainOverviewStatRows,
  messageDomainOverviewStatusRows,
  messageDomainOverviewSummary,
} from "./messageDomainOverviewHelpers";
import type {
  MessageStatsConversationRow,
  MessageStatsRoleRow,
  MessageStatsStat,
  MessageStatsStatusRow,
} from "./messageStatsHelpers";

function StatGrid({ rows }: { readonly rows: readonly MessageStatsStat[] }) {
  return (
    <section
      aria-label="Message overview totals"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6"
    >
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
  readonly rows: readonly (MessageStatsRoleRow | MessageStatsStatusRow)[];
  readonly kind: "role" | "status";
}) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => {
        const token = kind === "role"
          ? (row as MessageStatsRoleRow).role
          : (row as MessageStatsStatusRow).status;
        return (
          <li key={token} className="flex items-center gap-3">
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

function ConversationRows({ rows }: { readonly rows: readonly MessageStatsConversationRow[] }) {
  if (rows.length === 0) {
    return <p className="px-4 py-3 text-xs text-content-muted">No conversation activity in scope.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {rows.map((row) => (
        <li key={row.id} className="flex items-center gap-3 px-4 py-2">
          <span className="min-w-0 flex-1 truncate text-sm text-content" title={row.title}>
            {row.title}
          </span>
          <ProgressBar value={row.fraction} label={`${row.title} share`} className="w-24" />
          <span className="w-20 shrink-0 text-right text-2xs tabular-nums text-content-muted">
            {row.countLabel}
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
  readonly row: MessageFeedRow;
  readonly onOpen: (row: MessageFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.roleTone}>{row.roleLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.conversationTitle}>
          {row.conversationTitle}
        </p>
        <p className="mt-0.5 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName} · <span className="tabular-nums">{row.attachmentLabel}</span>
        </p>
        <p className={`mt-1 truncate text-xs ${row.hasPreview ? "text-content-muted" : "text-content-subtle italic"}`}>
          {row.preview}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
        <time className="mt-1 block text-2xs text-content-subtle" dateTime={row.timestamp}>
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

export interface MessageDomainOverviewPanelProps {
  /** Optional project scope; omitted renders the workspace-wide overview. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative message-domain overview (C560/C562/C563 follow-up), backed by
 * the `useMessageDomainOverview` query hook so the same view works in mock and
 * live mode. Combines whole-scope message/conversation/project/attachment totals,
 * zero-filled role/status and per-conversation breakdowns and an average-length
 * signal with a bounded newest-first recent-message page. Renders explicit
 * loading, error, missing-data, empty and populated states; every display value
 * is derived in `messageDomainOverviewHelpers` (which reuses the canonical
 * stats/feed view models so the overview cannot drift from those panels). Recent
 * rows deep-link to the existing chat route with the selected conversation. No
 * new route was added.
 */
export function MessageDomainOverviewPanel({
  projectId,
  title = "Message overview",
  description = "Authoritative message metrics, breakdowns and the newest messages across the workspace.",
}: MessageDomainOverviewPanelProps) {
  const [recentLimit, setRecentLimit] = useState(DEFAULT_MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMIT);
  const [role, setRole] = useState<MessageRole | undefined>(undefined);
  const navigate = useUiStore((state) => state.navigate);

  const { data, isPending, isError, error, refetch } = useMessageDomainOverview(
    buildMessageDomainOverviewOptions(projectId, role, recentLimit),
  );

  const rows = messageDomainOverviewStatRows(data);
  const roles = messageDomainOverviewRoleRows(data);
  const statuses = messageDomainOverviewStatusRows(data);
  const conversations = messageDomainOverviewConversationRows(data);
  const recent = messageDomainOverviewRecentRows(data);
  const summary = messageDomainOverviewSummary(data);
  const newest = messageDomainOverviewNewestLabel(data);
  const generatedAt = messageDomainOverviewGeneratedAtLabel(data);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader
            title={title}
            description={!hasMessageDomainOverviewData(data) ? description : summary}
          />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Message role filter">
          <span className="text-2xs text-content-subtle">Role</span>
          {MESSAGE_DOMAIN_OVERVIEW_ROLE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={role === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
            >
              {messageDomainOverviewRoleChipLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Recent messages shown"
        >
          <span className="text-2xs text-content-subtle">Recent</span>
          {MESSAGE_DOMAIN_OVERVIEW_RECENT_LIMITS.map((value) => (
            <Button
              key={value}
              variant={recentLimit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={recentLimit === value}
              onClick={() => setRecentLimit(value)}
            >
              {messageDomainOverviewLimitChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading message overview">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }, (_, index) => (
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
            title="Could not load the message overview"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Message overview unavailable"
            description="The authoritative message snapshot is not available right now."
          />
        ) : !hasMessageDomainOverviewData(data) ? (
          <div className="space-y-6">
            <StatGrid rows={rows} />
            <EmptyState
              title="No messages yet"
              description={messageDomainOverviewEmptyDescription(Boolean(projectId), Boolean(role))}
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

            <section aria-label="Conversation activity" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Conversation activity
              </h3>
              <ConversationRows rows={conversations} />
            </section>

            <section aria-label="Newest messages" className="overflow-hidden rounded-md border border-line">
              <h3 className="border-b border-line px-4 py-3 text-sm font-medium text-content">
                Newest messages
              </h3>
              {recent.length === 0 ? (
                <p className="px-4 py-3 text-xs text-content-muted">No messages in this page.</p>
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

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-content-subtle">
              {newest ? <span>Newest message {newest}.</span> : null}
              {generatedAt ? <span>Snapshot generated {generatedAt}.</span> : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
